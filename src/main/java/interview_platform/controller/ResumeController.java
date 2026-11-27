package interview_platform.controller;

import interview_platform.entity.Resume;
import interview_platform.entity.User;
import interview_platform.service.PdfTextExtractorService;
import interview_platform.service.ResumeService;
import interview_platform.service.UserService;

import org.springframework.http.HttpStatus;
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
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

    private final ResumeService resumeService;
    private final UserService userService;
    private final PdfTextExtractorService pdfTextExtractorService;

    private final String uploadDirectory = "uploads/resumes/";

    public ResumeController(
            ResumeService resumeService,
            UserService userService,
            PdfTextExtractorService pdfTextExtractorService) {

        this.resumeService = resumeService;
        this.userService = userService;
        this.pdfTextExtractorService = pdfTextExtractorService;
    }

    // Upload resume
    @PostMapping("/upload")
    public ResponseEntity<?> uploadResume(
            Authentication authentication,
            @RequestParam("file") MultipartFile file) {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body("Please select a resume file");
        }

        String fileName = file.getOriginalFilename();

        if (fileName == null || fileName.isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Invalid file name");
        }

        String lowerCaseFileName = fileName.toLowerCase();

        if (!lowerCaseFileName.endsWith(".pdf")
                && !lowerCaseFileName.endsWith(".doc")
                && !lowerCaseFileName.endsWith(".docx")) {

            return ResponseEntity.badRequest()
                    .body("Only PDF, DOC, and DOCX files are allowed");
        }

        User user = userService
                .getUserByEmail(authentication.getName())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        try {
            Path uploadPath = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

            // Generate a unique stored filename
            String storedFileName = java.util.UUID.randomUUID()
                    + "_" + Paths.get(fileName).getFileName();

            Path filePath = uploadPath.resolve(storedFileName)
                    .normalize();

            if (!filePath.startsWith(uploadPath)) {
                return ResponseEntity.badRequest()
                        .body("Invalid file name");
            }

            Files.copy(file.getInputStream(), filePath);

            Resume resume = new Resume();
            resume.setUser(user);
            resume.setFileName(fileName);
            resume.setFilePath(filePath.toString());
            resume.setUploadedAt(LocalDateTime.now());

            Resume savedResume = resumeService.saveResume(resume);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new ResumeResponse(
                            savedResume.getResumeId(),
                            savedResume.getFileName(),
                            savedResume.getUploadedAt()));

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to upload resume");
        }
    }

    // Get all resumes of the logged-in student
    @GetMapping
    public ResponseEntity<?> getMyResumes(
            Authentication authentication) {

        User user = userService
                .getUserByEmail(authentication.getName())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("User not found");
        }

        List<Resume> resumes = resumeService
                .getResumesByUserId(user.getUserId());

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

        User user = userService
                .getUserByEmail(authentication.getName())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "User not found"));
        }

        return resumeService
                .getResumeByIdAndUserId(resumeId, user.getUserId())
                .map(resume -> {

                    if (resume.getFilePath() == null
                            || resume.getFilePath().isBlank()) {

                        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of(
                                        "error",
                                        "Resume file path was not found"));
                    }

                    if (!resume.getFileName()
                            .toLowerCase()
                            .endsWith(".pdf")) {

                        return ResponseEntity.badRequest()
                                .body(Map.of(
                                        "error",
                                        "Text extraction currently supports PDF files only"));
                    }

                    try {
                        String extractedText = pdfTextExtractorService
                                .extractText(resume.getFilePath());

                        return ResponseEntity.ok(Map.of(
                                "resumeId", resume.getResumeId(),
                                "fileName", resume.getFileName(),
                                "extractedText", extractedText));

                    } catch (IOException e) {
                        return ResponseEntity
                                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                                .body(Map.of(
                                        "error",
                                        "Could not extract text from the PDF"));
                    }
                })
                .orElseGet(() -> ResponseEntity
                        .status(HttpStatus.NOT_FOUND)
                        .body(Map.of(
                                "error",
                                "Resume not found for the logged-in student")));
    }

    // Safe response for resume
    public static class ResumeResponse {

        private Integer resumeId;
        private String fileName;
        private LocalDateTime uploadedAt;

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