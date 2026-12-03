package interview_platform.service;

import interview_platform.entity.Resume;
import interview_platform.entity.User;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ResumeServiceUploadFailureTest {

    @TempDir
    Path tempUploadDir;

    @TempDir
    Path tempExternalDir;

    private final PlatformTransactionManager inMemoryTxManager = new AbstractPlatformTransactionManager() {
        @Override
        protected Object doGetTransaction() {
            return new Object();
        }

        @Override
        protected void doBegin(Object transaction, TransactionDefinition definition) {
        }

        @Override
        protected void doCommit(DefaultTransactionStatus status) {
        }

        @Override
        protected void doRollback(DefaultTransactionStatus status) {
        }
    };

    @Test
    void uploadDeletesPhysicalFileWhenDatabasePersistenceFails() throws IOException {
        ResumeRepository mockRepository = mock(ResumeRepository.class);
        ResumeAnalysisRepository mockAnalysisRepository = mock(ResumeAnalysisRepository.class);
        when(mockRepository.save(any(Resume.class)))
                .thenThrow(new DataIntegrityViolationException("Simulated DB save failure"));

        PdfTextExtractorService extractorService = new PdfTextExtractorService();
        ResumeService resumeService = new ResumeService(
                mockRepository,
                mockAnalysisRepository,
                extractorService,
                inMemoryTxManager,
                tempUploadDir.toString());

        User user = new User();
        user.setUserId(42);
        user.setEmail("student@test.local");

        byte[] validPdf = createSamplePdf("Java Spring Boot SQL REST API");
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "candidate_resume.pdf",
                "application/pdf",
                validPdf);

        assertThrows(
                DataIntegrityViolationException.class,
                () -> resumeService.uploadAndSavePdfResume(user, file));

        try (Stream<Path> files = Files.list(tempUploadDir)) {
            List<Path> remaining = files.toList();
            assertTrue(
                    remaining.isEmpty(),
                    "Physical PDF file must be deleted if DB save fails, found: " + remaining);
        }
    }

    @Test
    void deleteRestoresStagedFileWhenDatabaseDeletionFails() throws IOException {
        ResumeRepository mockRepository = mock(ResumeRepository.class);
        ResumeAnalysisRepository mockAnalysisRepository = mock(ResumeAnalysisRepository.class);

        byte[] pdfBytes = createSamplePdf("Resume Content");
        Path storedFile = tempUploadDir.resolve("staged-restore-test.pdf");
        Files.write(storedFile, pdfBytes);

        Resume resume = new Resume();
        resume.setResumeId(10);
        resume.setFileName("candidate.pdf");
        resume.setFilePath("staged-restore-test.pdf");

        when(mockRepository.findByResumeIdAndUserUserId(10, 42))
                .thenReturn(Optional.of(resume));
        doThrow(new DataIntegrityViolationException("Simulated delete DB failure"))
                .when(mockRepository).deleteById(10);

        ResumeService resumeService = new ResumeService(
                mockRepository,
                mockAnalysisRepository,
                new PdfTextExtractorService(),
                inMemoryTxManager,
                tempUploadDir.toString());

        ResumeService.ResumeHttpException ex = assertThrows(
                ResumeService.ResumeHttpException.class,
                () -> resumeService.deleteResume(10, 42));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, ex.getStatus());
        assertTrue(Files.exists(storedFile), "Staged file must be restored if DB delete fails");
        assertArrayEquals(pdfBytes, Files.readAllBytes(storedFile));

        Path stagingDir = tempUploadDir.resolve(".staging");
        if (Files.exists(stagingDir)) {
            try (Stream<Path> stagedFiles = Files.list(stagingDir)) {
                assertTrue(stagedFiles.findAny().isEmpty(), "No leftover staged files expected");
            }
        }
    }

    @Test
    void deleteAbortsBeforeDatabaseTransactionWhenStagingFails() throws IOException {
        ResumeRepository mockRepository = mock(ResumeRepository.class);
        ResumeAnalysisRepository mockAnalysisRepository = mock(ResumeAnalysisRepository.class);

        byte[] pdfBytes = createSamplePdf("Resume Content");
        Path storedFile = tempUploadDir.resolve("staging-fail-test.pdf");
        Files.write(storedFile, pdfBytes);

        Resume resume = new Resume();
        resume.setResumeId(11);
        resume.setFileName("candidate.pdf");
        resume.setFilePath("staging-fail-test.pdf");

        when(mockRepository.findByResumeIdAndUserUserId(11, 42))
                .thenReturn(Optional.of(resume));

        ResumeService failingMoveService = new ResumeService(
                mockRepository,
                mockAnalysisRepository,
                new PdfTextExtractorService(),
                inMemoryTxManager,
                tempUploadDir.toString()) {
            @Override
            protected void moveFile(Path source, Path target) throws IOException {
                throw new IOException("Simulated disk staging I/O failure");
            }
        };

        ResumeService.ResumeHttpException ex = assertThrows(
                ResumeService.ResumeHttpException.class,
                () -> failingMoveService.deleteResume(11, 42));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, ex.getStatus());
        verify(mockAnalysisRepository, never()).deleteByResumeId(any());
        verify(mockRepository, never()).deleteById(any());
        assertTrue(Files.exists(storedFile), "Original file must remain untouched on staging error");
    }

    @Test
    void pathContainmentSupportsLegacyAbsolutePathsAndBlocksTraversalAndExternalPaths() throws IOException {
        ResumeRepository mockRepository = mock(ResumeRepository.class);
        ResumeAnalysisRepository mockAnalysisRepository = mock(ResumeAnalysisRepository.class);

        ResumeService resumeService = new ResumeService(
                mockRepository,
                mockAnalysisRepository,
                new PdfTextExtractorService(),
                inMemoryTxManager,
                tempUploadDir.toString());

        // 1. Legacy absolute path inside uploadDirectory remains readable and deletable
        byte[] legacyBytes = createSamplePdf("Legacy Resume");
        Path legacyFile = tempUploadDir.resolve("legacy-uuid_my_resume.pdf").toAbsolutePath().normalize();
        Files.write(legacyFile, legacyBytes);

        Resume legacyResume = new Resume();
        legacyResume.setResumeId(20);
        legacyResume.setFileName("my_resume.pdf");
        legacyResume.setFilePath(legacyFile.toString());

        assertTrue(resumeService.resolveReadablePdfPath(legacyResume).isPresent());

        when(mockRepository.findByResumeIdAndUserUserId(20, 42))
                .thenReturn(Optional.of(legacyResume));
        resumeService.deleteResume(20, 42);
        verify(mockAnalysisRepository).deleteByResumeId(20);
        verify(mockRepository).deleteById(20);
        assertFalse(Files.exists(legacyFile));

        // 2. External secret file outside uploadDirectory cannot be read or deleted via traversal or absolute path
        Path externalSecret = tempExternalDir.resolve("outside_secret.pdf");
        Files.write(externalSecret, createSamplePdf("Outside Secret"));

        Resume externalAbsResume = new Resume();
        externalAbsResume.setResumeId(21);
        externalAbsResume.setFileName("secret.pdf");
        externalAbsResume.setFilePath(externalSecret.toAbsolutePath().toString());
        assertTrue(resumeService.resolveReadablePdfPath(externalAbsResume).isEmpty());

        when(mockRepository.findByResumeIdAndUserUserId(21, 42))
                .thenReturn(Optional.of(externalAbsResume));
        assertThrows(ResumeService.ResumeHttpException.class, () -> resumeService.deleteResume(21, 42));
        assertTrue(Files.exists(externalSecret), "External file must never be deleted");

        String relativeEscape = tempUploadDir.toAbsolutePath().relativize(externalSecret).toString();
        Resume traversalResume = new Resume();
        traversalResume.setResumeId(22);
        traversalResume.setFileName("escape.pdf");
        traversalResume.setFilePath(relativeEscape);
        assertTrue(resumeService.resolveReadablePdfPath(traversalResume).isEmpty());

        when(mockRepository.findByResumeIdAndUserUserId(22, 42))
                .thenReturn(Optional.of(traversalResume));
        assertThrows(ResumeService.ResumeHttpException.class, () -> resumeService.deleteResume(22, 42));
        assertTrue(Files.exists(externalSecret), "Relative traversal must never delete external file");

        // 3. Header injection sanitization check
        String dirtyName = "bad\r\nContent-Type: text/html; \"evil\".pdf";
        String safeDownload = ResumeService.sanitizeDownloadFileName(dirtyName);
        assertFalse(safeDownload.contains("\r"));
        assertFalse(safeDownload.contains("\n"));
        assertFalse(safeDownload.contains("\""));
        assertFalse(safeDownload.contains(";"));
        assertTrue(safeDownload.endsWith(".pdf"));
    }

    @Test
    void symlinkOrJunctionEscapeInsideUploadDirectoryIsRejectedOnDownloadAndDelete() throws Exception {
        Path externalSecret = tempExternalDir.resolve("symlink_target_secret.pdf");
        Files.write(externalSecret, "SECRET-OUTSIDE".getBytes(StandardCharsets.UTF_8));

        Path symlinkInsideUpload = tempUploadDir.resolve("evil-link.pdf");
        Path junctionInsideUpload = tempUploadDir.resolve("evil-dir-link");
        String escapeRelativePath = null;

        try {
            Files.createSymbolicLink(symlinkInsideUpload, externalSecret);
            escapeRelativePath = "evil-link.pdf";
        } catch (UnsupportedOperationException | SecurityException | IOException e) {
            if (System.getProperty("os.name", "").toLowerCase().contains("win")) {
                Process process = new ProcessBuilder(
                        "cmd.exe",
                        "/c",
                        "mklink",
                        "/J",
                        junctionInsideUpload.toAbsolutePath().toString(),
                        tempExternalDir.toAbsolutePath().toString())
                        .redirectErrorStream(true)
                        .start();
                int exit = process.waitFor();
                if (exit == 0 && Files.exists(junctionInsideUpload)) {
                    escapeRelativePath = "evil-dir-link/symlink_target_secret.pdf";
                }
            }
        }

        Assumptions.assumeTrue(
                escapeRelativePath != null,
                "OS/user privileges do not permit creating symlinks or NTFS junctions");

        try {
            ResumeRepository mockRepository = mock(ResumeRepository.class);
            ResumeAnalysisRepository mockAnalysisRepository = mock(ResumeAnalysisRepository.class);

            Resume escapeResume = new Resume();
            escapeResume.setResumeId(30);
            escapeResume.setFileName("evil-link.pdf");
            escapeResume.setFilePath(escapeRelativePath);

            when(mockRepository.findByResumeIdAndUserUserId(30, 42))
                    .thenReturn(Optional.of(escapeResume));

            ResumeService resumeService = new ResumeService(
                    mockRepository,
                    mockAnalysisRepository,
                    new PdfTextExtractorService(),
                    inMemoryTxManager,
                    tempUploadDir.toString());

            assertTrue(resumeService.resolveReadablePdfPath(escapeResume).isEmpty());
            assertThrows(ResumeService.ResumeHttpException.class, () -> resumeService.deleteResume(30, 42));
            verify(mockRepository, never()).deleteById(30);
            assertTrue(Files.exists(externalSecret));
        } finally {
            Files.deleteIfExists(symlinkInsideUpload);
            Files.deleteIfExists(junctionInsideUpload);
        }
    }

    private byte[] createSamplePdf(String text) throws IOException {
        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                content.newLineAtOffset(50, 700);
                content.showText(text);
                content.endText();
            }
            document.save(out);
            return out.toByteArray();
        }
    }
}
