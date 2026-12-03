package interview_platform.controller;

import interview_platform.entity.Resume;
import interview_platform.entity.User;
import interview_platform.service.PdfTextExtractorService;
import interview_platform.service.ResumeService;
import interview_platform.service.UserService;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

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

    // Upload genuine PDF resume
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadResume(
            Authentication authentication,
            @RequestParam("file") MultipartFile file) {

        User user = getAuthenticatedUser(authentication);
        if (user == null) {
            if (authentication == null
                    || !authentication.isAuthenticated()
                    || authentication.getName() == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Authentication required."));
            }
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "User not found."));
        }

        try {
            Resume savedResume = resumeService.uploadAndSavePdfResume(user, file);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new ResumeResponse(
                            savedResume.getResumeId(),
                            savedResume.getFileName(),
                            savedResume.getUploadedAt()));
        } catch (ResumeService.ResumeHttpException e) {
            return ResponseEntity.status(e.getStatus())
                    .body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to upload resume."));
        }
    }

    // Get resumes belonging to the logged-in student (newest first)
    @GetMapping
    public ResponseEntity<?> getMyResumes(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required."));
        }

        User user = userService.getUserByEmail(authentication.getName()).orElse(null);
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
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required."));
        }

        if (resumeId == null || resumeId <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Resume ID must be a positive integer."));
        }

        User user = userService.getUserByEmail(authentication.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "User not found."));
        }

        return resumeService.getResumeByIdAndUserId(resumeId, user.getUserId())
                .map(resume -> {
                    if (resume.getFileName() == null
                            || !resume.getFileName().toLowerCase(Locale.ROOT).endsWith(".pdf")) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message",
                                        "Text extraction currently supports PDF files only."));
                    }

                    Path pdfPath = resumeService.resolveReadablePdfPath(resume).orElse(null);
                    if (pdfPath == null) {
                        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of("message",
                                        "Resume PDF is missing. Please upload it again."));
                    }

                    try {
                        String extractedText = pdfTextExtractorService.extractText(pdfPath);
                        return ResponseEntity.ok(Map.of(
                                "resumeId", resume.getResumeId(),
                                "fileName", resume.getFileName(),
                                "extractedText", extractedText));
                    } catch (IOException e) {
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                                .body(Map.of("message",
                                        "Could not extract text from the PDF."));
                    }
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message",
                                "Resume not found for the logged-in student.")));
    }

    // Download the physical PDF belonging to the logged-in student
    @GetMapping("/{resumeId}/download")
    public ResponseEntity<?> downloadResume(
            @PathVariable Integer resumeId,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required."));
        }

        if (resumeId == null || resumeId <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Resume ID must be a positive integer."));
        }

        User user = userService.getUserByEmail(authentication.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "User not found."));
        }

        Resume resume = resumeService.getResumeByIdAndUserId(resumeId, user.getUserId())
                .orElse(null);
        if (resume == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Resume not found for this student."));
        }

        if (resume.getFileName() == null
                || !resume.getFileName().toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Only PDF resume downloads are supported."));
        }

        Path pdfPath = resumeService.resolveReadablePdfPath(resume).orElse(null);
        if (pdfPath == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Resume PDF is missing. Please upload it again."));
        }

        try {
            long contentLength = Files.size(pdfPath);
            String downloadName = ResumeService.sanitizeDownloadFileName(resume.getFileName());
            ContentDisposition contentDisposition = ContentDisposition.attachment()
                    .filename(downloadName, StandardCharsets.UTF_8)
                    .build();

            Resource resource = new PathResource(pdfPath);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .contentLength(contentLength)
                    .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString())
                    .header("X-Content-Type-Options", "nosniff")
                    .body(resource);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to read resume file."));
        }
    }

    // Delete a student's resume, its analysis history, and its physical PDF
    @DeleteMapping("/{resumeId}")
    public ResponseEntity<?> deleteResume(
            @PathVariable Integer resumeId,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required."));
        }

        if (resumeId == null || resumeId <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Resume ID must be a positive integer."));
        }

        User user = userService.getUserByEmail(authentication.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "User not found."));
        }

        try {
            resumeService.deleteResume(resumeId, user.getUserId());
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("message", "Resume deleted successfully.");
            body.put("resumeId", resumeId);
            return ResponseEntity.ok(body);
        } catch (ResumeService.ResumeHttpException e) {
            return ResponseEntity.status(e.getStatus())
                    .body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to delete resume."));
        }
    }

    private User getAuthenticatedUser(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {
            return null;
        }
        return userService.getUserByEmail(authentication.getName()).orElse(null);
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
