package interview_platform.service;

import interview_platform.entity.Resume;
import interview_platform.entity.User;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class ResumeService {

    private static final Logger log = LoggerFactory.getLogger(ResumeService.class);

    public static final long MAX_FILE_SIZE_BYTES = 10L * 1024L * 1024L;
    private static final int MAX_DISPLAY_FILE_NAME_LENGTH = 180;
    private static final String STAGING_DIR_NAME = ".staging";

    private final ResumeRepository resumeRepository;
    private final ResumeAnalysisRepository analysisRepository;
    private final PdfTextExtractorService pdfTextExtractorService;
    private final TransactionTemplate transactionTemplate;
    private final Path uploadDirectory;

    @Autowired
    public ResumeService(
            ResumeRepository resumeRepository,
            ResumeAnalysisRepository analysisRepository,
            PdfTextExtractorService pdfTextExtractorService,
            PlatformTransactionManager transactionManager,
            @Value("${app.resume.upload-dir:uploads/resumes}") String uploadDir) {
        this.resumeRepository = resumeRepository;
        this.analysisRepository = analysisRepository;
        this.pdfTextExtractorService = pdfTextExtractorService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.uploadDirectory = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public Resume saveResume(Resume resume) {
        return resumeRepository.save(resume);
    }

    public List<Resume> getResumesByUserId(Integer userId) {
        return resumeRepository.findByUserUserIdOrderByUploadedAtDescResumeIdDesc(userId);
    }

    public Optional<Resume> getResumeByIdAndUserId(Integer resumeId, Integer userId) {
        return resumeRepository.findByResumeIdAndUserUserId(resumeId, userId);
    }

    /**
     * Validates a PDF resume upload, writes a UUID-named file under uploadDirectory,
     * persists the entity with a short relative storage name, and cleans up the physical
     * file if database persistence fails.
     */
    public Resume uploadAndSavePdfResume(User user, MultipartFile file) {
        if (user == null || user.getUserId() == null) {
            throw new ResumeHttpException(HttpStatus.NOT_FOUND, "User not found.");
        }

        if (file == null || file.isEmpty()) {
            throw new ResumeHttpException(HttpStatus.BAD_REQUEST, "Please select a resume file.");
        }

        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ResumeHttpException(
                    HttpStatus.CONTENT_TOO_LARGE,
                    "File size must not exceed 10 MB.");
        }

        String displayFileName = sanitizeDisplayFileName(file.getOriginalFilename());
        if (!displayFileName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new ResumeHttpException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF files are supported.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResumeHttpException(
                    HttpStatus.BAD_REQUEST,
                    "Could not read uploaded file.");
        }

        if (bytes.length > MAX_FILE_SIZE_BYTES) {
            throw new ResumeHttpException(
                    HttpStatus.CONTENT_TOO_LARGE,
                    "File size must not exceed 10 MB.");
        }

        try {
            pdfTextExtractorService.validateReadablePdf(bytes);
        } catch (IllegalArgumentException e) {
            throw new ResumeHttpException(HttpStatus.BAD_REQUEST, e.getMessage());
        }

        String storedFileName = UUID.randomUUID() + ".pdf";
        Path targetPath = uploadDirectory.resolve(storedFileName).normalize();
        if (!targetPath.startsWith(uploadDirectory)) {
            throw new ResumeHttpException(HttpStatus.BAD_REQUEST, "Invalid storage path.");
        }

        try {
            Files.createDirectories(uploadDirectory);
            Files.write(targetPath, bytes);
        } catch (IOException e) {
            cleanupFileQuietly(targetPath);
            throw new ResumeHttpException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to store uploaded resume.");
        }

        try {
            Resume resume = new Resume();
            resume.setUser(user);
            resume.setFileName(displayFileName);
            resume.setFilePath(storedFileName);
            resume.setUploadedAt(LocalDateTime.now());
            return resumeRepository.save(resume);
        } catch (RuntimeException e) {
            cleanupFileQuietly(targetPath);
            throw e;
        }
    }

    /**
     * Resolves both short relative storage names and legacy stored paths inside uploadDirectory,
     * rejecting symlinks and paths that escape uploadDirectory.
     */
    public Optional<Path> resolveReadablePdfPath(Resume resume) {
        if (resume == null || resume.getFilePath() == null || resume.getFilePath().isBlank()) {
            return Optional.empty();
        }

        if (!Files.exists(uploadDirectory)) {
            return Optional.empty();
        }

        try {
            Path stored = Paths.get(resume.getFilePath().trim());
            Path lexicalResolved = stored.isAbsolute()
                    ? stored.normalize()
                    : uploadDirectory.resolve(stored).normalize();

            if (!lexicalResolved.startsWith(uploadDirectory)) {
                return Optional.empty();
            }

            if (Files.isSymbolicLink(lexicalResolved)) {
                return Optional.empty();
            }

            if (!Files.exists(lexicalResolved, LinkOption.NOFOLLOW_LINKS)) {
                return Optional.empty();
            }

            Path realUploadDir = uploadDirectory.toRealPath();
            Path realTarget = lexicalResolved.toRealPath();
            if (!realTarget.startsWith(realUploadDir)
                    || realTarget.startsWith(realUploadDir.resolve(STAGING_DIR_NAME))
                    || !Files.isRegularFile(realTarget)) {
                return Optional.empty();
            }

            return Optional.of(realTarget);
        } catch (IOException | RuntimeException e) {
            return Optional.empty();
        }
    }

    /**
     * Deletes a student's resume, its analysis history, and its physical PDF using
     * staging + committed DB transaction + post-commit cleanup so DB and disk stay consistent.
     */
    public void deleteResume(Integer resumeId, Integer userId) {
        if (resumeId == null || resumeId <= 0) {
            throw new ResumeHttpException(
                    HttpStatus.BAD_REQUEST,
                    "Resume ID must be a positive integer.");
        }

        if (userId == null) {
            throw new ResumeHttpException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required.");
        }

        Resume resume = resumeRepository.findByResumeIdAndUserUserId(resumeId, userId)
                .orElseThrow(() -> new ResumeHttpException(
                        HttpStatus.NOT_FOUND,
                        "Resume not found for this student."));

        Optional<Path> existingFile = resolveControlledDeleteTarget(resume);

        Path originalPath = existingFile.orElse(null);
        Path stagedPath = null;

        if (originalPath != null) {
            Path stagingDirectory = uploadDirectory.resolve(STAGING_DIR_NAME).normalize();
            stagedPath = stagingDirectory.resolve(UUID.randomUUID() + ".staged").normalize();

            try {
                Files.createDirectories(stagingDirectory);
                moveFile(originalPath, stagedPath);
            } catch (IOException e) {
                throw new ResumeHttpException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Failed to prepare resume file for deletion.");
            }
        }

        try {
            transactionTemplate.executeWithoutResult(status -> {
                analysisRepository.deleteByResumeId(resumeId);
                resumeRepository.deleteById(resumeId);
                resumeRepository.flush();
            });
        } catch (RuntimeException e) {
            if (stagedPath != null && originalPath != null) {
                try {
                    moveFile(stagedPath, originalPath);
                } catch (IOException restoreError) {
                    log.warn("Failed to restore staged resume file after DB rollback for resumeId={}",
                            resumeId);
                }
            }
            throw new ResumeHttpException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to delete resume.");
        }

        if (stagedPath != null) {
            cleanupFileQuietly(stagedPath);
        }
    }

    /**
     * Validates a file reference for safe deletion:
     * - Rejects traversal paths, symlinks, and escaping targets so external files are never touched.
     * - Returns Optional.empty() when the controlled path is missing on disk so orphaned DB rows can still be removed.
     */
    private Optional<Path> resolveControlledDeleteTarget(Resume resume) {
        if (resume.getFilePath() == null || resume.getFilePath().isBlank()) {
            return Optional.empty();
        }

        Path stored;
        try {
            stored = Paths.get(resume.getFilePath().trim());
        } catch (RuntimeException e) {
            throw new ResumeHttpException(
                    HttpStatus.NOT_FOUND,
                    "Resume file path is invalid or inaccessible.");
        }

        Path lexicalResolved = stored.isAbsolute()
                ? stored.normalize()
                : uploadDirectory.resolve(stored).normalize();

        if (!lexicalResolved.startsWith(uploadDirectory)) {
            throw new ResumeHttpException(
                    HttpStatus.NOT_FOUND,
                    "Resume file path is invalid or inaccessible.");
        }

        if (Files.isSymbolicLink(lexicalResolved)) {
            throw new ResumeHttpException(
                    HttpStatus.NOT_FOUND,
                    "Resume file path is invalid or inaccessible.");
        }

        if (!Files.exists(lexicalResolved, LinkOption.NOFOLLOW_LINKS)) {
            return Optional.empty();
        }

        try {
            Path realUploadDir = uploadDirectory.toRealPath();
            Path realTarget = lexicalResolved.toRealPath();
            if (!realTarget.startsWith(realUploadDir)
                    || realTarget.startsWith(realUploadDir.resolve(STAGING_DIR_NAME))
                    || !Files.isRegularFile(realTarget)) {
                throw new ResumeHttpException(
                        HttpStatus.NOT_FOUND,
                        "Resume file path is invalid or inaccessible.");
            }
            return Optional.of(realTarget);
        } catch (IOException e) {
            throw new ResumeHttpException(
                    HttpStatus.NOT_FOUND,
                    "Resume file path is invalid or inaccessible.");
        }
    }

    protected void moveFile(Path source, Path target) throws IOException {
        Files.move(source, target, StandardCopyOption.REPLACE_EXISTING);
    }

    public Path getUploadDirectory() {
        return uploadDirectory;
    }

    public static String sanitizeDisplayFileName(String originalFileName) {
        if (originalFileName == null || originalFileName.isBlank()) {
            throw new ResumeHttpException(HttpStatus.BAD_REQUEST, "Invalid file name.");
        }

        if (originalFileName.contains("..")) {
            throw new ResumeHttpException(HttpStatus.BAD_REQUEST, "Invalid file name.");
        }

        // Normalize Windows and POSIX separators before extracting base name
        String replacedSeparators = originalFileName.replace('\\', '/');
        int lastSlash = replacedSeparators.lastIndexOf('/');
        String baseName = lastSlash >= 0
                ? replacedSeparators.substring(lastSlash + 1)
                : replacedSeparators;

        // Strip control characters and disallowed path tokens
        String cleaned = baseName
                .replaceAll("[\\p{Cntrl}\"]", "")
                .trim();

        if (cleaned.isEmpty() || ".".equals(cleaned) || "..".equals(cleaned)) {
            throw new ResumeHttpException(HttpStatus.BAD_REQUEST, "Invalid file name.");
        }

        if (cleaned.length() > MAX_DISPLAY_FILE_NAME_LENGTH) {
            if (cleaned.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
                int stemLimit = MAX_DISPLAY_FILE_NAME_LENGTH - 4;
                cleaned = cleaned.substring(0, stemLimit) + ".pdf";
            } else {
                cleaned = cleaned.substring(0, MAX_DISPLAY_FILE_NAME_LENGTH);
            }
        }

        return cleaned;
    }

    public static String sanitizeDownloadFileName(String displayFileName) {
        if (displayFileName == null || displayFileName.isBlank()) {
            return "resume.pdf";
        }

        String normalized = displayFileName.replace('\\', '/');
        int lastSlash = normalized.lastIndexOf('/');
        String baseName = lastSlash >= 0 ? normalized.substring(lastSlash + 1) : normalized;

        String cleaned = baseName
                .replace("..", "_")
                .replaceAll("[\\r\\n\\p{Cntrl}\";/\\\\]", "_")
                .trim();

        if (cleaned.isEmpty()) {
            return "resume.pdf";
        }

        if (!cleaned.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            cleaned = cleaned + ".pdf";
        }

        return cleaned;
    }

    private void cleanupFileQuietly(Path path) {
        if (path == null) {
            return;
        }
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // Preserve the original outcome.
        }
    }

    public static class ResumeHttpException extends RuntimeException {
        private final HttpStatus status;

        public ResumeHttpException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }

        public HttpStatus getStatus() {
            return status;
        }
    }
}
