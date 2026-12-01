
package interview_platform.controller;

import interview_platform.entity.Resume;
import interview_platform.entity.User;
import interview_platform.service.PdfTextExtractorService;
import interview_platform.service.ResumeService;
import interview_platform.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

        private static final Path UPLOAD_DIRECTORY = Paths.get("uploads", "resumes")
                        .toAbsolutePath()
                        .normalize();

        private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

        private final ResumeService resumeService;
        private final UserService userService;
        private final PdfTextExtractorService pdfTextExtractorService;

        public ResumeController(
                        ResumeService resumeService,
                        UserService userService,
                        PdfTextExtractorService pdfTextExtractorService) {

                this.resumeService = resumeService;
                this.userService = userService;
                this.pdfTextExtractorService = pdfTextExtractorService;
        }

        // Upload resume
        @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        public ResponseEntity<?> uploadResume(
                        Authentication authentication,
                        @RequestParam("file") MultipartFile file) {

                if (authentication == null
                                || !authentication.isAuthenticated()
                                || authentication.getName() == null) {

                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                        .body(Map.of("message", "Authentication required."));
                }

                if (file == null || file.isEmpty()) {
                        return ResponseEntity.badRequest()
                                        .body(Map.of("message",
                                                        "Please select a resume file."));
                }

                if (file.getSize() > MAX_FILE_SIZE) {
                        return ResponseEntity.badRequest()
                                        .body(Map.of("message",
                                                        "File size must not exceed 10 MB."));
                }

                String originalFileName = file.getOriginalFilename();

                if (originalFileName == null
                                || originalFileName.isBlank()) {

                        return ResponseEntity.badRequest()
                                        .body(Map.of("message",
                                                        "Invalid file name."));
                }

                String safeFileName = Paths.get(originalFileName)
                                .getFileName()
                                .toString();

                String lowerCaseFileName = safeFileName.toLowerCase();

                if (!lowerCaseFileName.endsWith(".pdf")
                                && !lowerCaseFileName.endsWith(".doc")
                                && !lowerCaseFileName.endsWith(".docx")) {

                        return ResponseEntity.badRequest()
                                        .body(Map.of("message",
                                                        "Only PDF, DOC, and DOCX files are allowed."));
                }

                User user = userService
                                .getUserByEmail(authentication.getName())
                                .orElse(null);

                if (user == null) {
                        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                        .body(Map.of("message", "User not found."));
                }

                Path savedFilePath = null;

                try {
                        Files.createDirectories(UPLOAD_DIRECTORY);

                        String storedFileName = UUID.randomUUID() + "_" + safeFileName;

                        savedFilePath = UPLOAD_DIRECTORY
                                        .resolve(storedFileName)
                                        .normalize();

                        if (!savedFilePath.startsWith(UPLOAD_DIRECTORY)) {
                                return ResponseEntity.badRequest()
                                                .body(Map.of("message",
                                                                "Invalid file path."));
                        }

                        file.transferTo(savedFilePath);

                        Resume resume = new Resume();
                        resume.setUser(user);
                        resume.setFileName(safeFileName);
                        resume.setFilePath(savedFilePath.toString());
                        resume.setUploadedAt(LocalDateTime.now());

                        Resume savedResume = resumeService.saveResume(resume);

                        return ResponseEntity.status(HttpStatus.CREATED)
                                        .body(new ResumeResponse(
                                                        savedResume.getResumeId(),
                                                        savedResume.getFileName(),
                                                        savedResume.getUploadedAt()));

                } catch (Exception e) {

                        // Remove the uploaded file if saving failed.
                        if (savedFilePath != null) {
                                try {
                                        Files.deleteIfExists(savedFilePath);
                                } catch (IOException ignored) {
                                        // Preserve the original failure.
                                }
                        }

                        return ResponseEntity.status(
                                        HttpStatus.INTERNAL_SERVER_ERROR)
                                        .body(Map.of("message",
                                                        "Failed to upload resume."));
                }
        }

        // Get resumes belonging to the logged-in student
        @GetMapping
        public ResponseEntity<?> getMyResumes(
                        Authentication authentication) {

                if (authentication == null
                                || !authentication.isAuthenticated()) {

                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                        .body(Map.of("message",
                                                        "Authentication required."));
                }

                User user = userService
                                .getUserByEmail(authentication.getName())
                                .orElse(null);

                if (user == null) {
                        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                        .body(Map.of("message", "User not found."));
                }

                List<Resume> resumes = resumeService.getResumesByUserId(user.getUserId());

                List<ResumeResponse> response = resumes.stream()
                                .map(resume -> new ResumeResponse(
                                                resume.getResumeId(),
                                                resume.getFileName(),
                                                resume.getUploadedAt()))
                                .collect(Collectors.toList());

                return ResponseEntity.ok(response);
        }

        // Extract text from a PDF belonging to the logged-in student
        @GetMapping("/{resumeId}/text")
        public ResponseEntity<?> extractResumeText(
                        @PathVariable Integer resumeId,
                        Authentication authentication) {

                if (authentication == null
                                || !authentication.isAuthenticated()) {

                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                        .body(Map.of("error",
                                                        "Authentication required."));
                }

                User user = userService
                                .getUserByEmail(authentication.getName())
                                .orElse(null);

                if (user == null) {
                        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                        .body(Map.of("error", "User not found."));
                }

                return resumeService
                                .getResumeByIdAndUserId(
                                                resumeId, user.getUserId())
                                .map(resume -> {

                                        if (resume.getFilePath() == null
                                                        || resume.getFilePath().isBlank()) {

                                                return ResponseEntity.status(
                                                                HttpStatus.NOT_FOUND)
                                                                .body(Map.of("error",
                                                                                "Resume file path was not found."));
                                        }

                                        if (resume.getFileName() == null
                                                        || !resume.getFileName()
                                                                        .toLowerCase()
                                                                        .endsWith(".pdf")) {

                                                return ResponseEntity.badRequest()
                                                                .body(Map.of("error",
                                                                                "Text extraction currently supports PDF files only."));
                                        }

                                        if (!Files.exists(
                                                        Paths.get(resume.getFilePath()))) {

                                                return ResponseEntity.status(
                                                                HttpStatus.NOT_FOUND)
                                                                .body(Map.of("error",
                                                                                "Resume PDF is missing. Please upload it again."));
                                        }

                                        try {
                                                String extractedText = pdfTextExtractorService.extractText(
                                                                resume.getFilePath());

                                                return ResponseEntity.ok(Map.of(
                                                                "resumeId", resume.getResumeId(),
                                                                "fileName", resume.getFileName(),
                                                                "extractedText", extractedText));

                                        } catch (IOException e) {

                                                return ResponseEntity.status(
                                                                HttpStatus.INTERNAL_SERVER_ERROR)
                                                                .body(Map.of("error",
                                                                                "Could not extract text from the PDF."));
                                        }
                                })
                                .orElseGet(() -> ResponseEntity.status(
                                                HttpStatus.NOT_FOUND)
                                                .body(Map.of("error",
                                                                "Resume not found for the logged-in student.")));
        }

        // Safe response object
        public static class ResumeResponse {

                private final Integer resumeId;
                private final String fileName;
                private final LocalDateTime uploadedAt;

                public ResumeResponse(
                                Integer resumeId,
                                String fileName,
                                LocalDateTime uploadedAt) {

                        this.resumeId = resumeId;
                        this.fileName = fileName;
                        this.uploadedAt = uploadedAt;
                }

                public Integer getResumeId() {
                        return resumeId;
                }

                public String getFileName() {
                        return fileName;
                }

                public LocalDateTime getUploadedAt() {
                        return uploadedAt;
                }
        }
}
