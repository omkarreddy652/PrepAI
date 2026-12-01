
package interview_platform.controller;

import interview_platform.entity.ResumeAnalysis;
import interview_platform.entity.User;
import interview_platform.service.ResumeAnalysisService;
import interview_platform.service.ResumeService;
import interview_platform.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resume-analysis")
public class ResumeAnalysisController {

        private final ResumeAnalysisService analysisService;
        private final ResumeService resumeService;
        private final UserService userService;

        public ResumeAnalysisController(
                        ResumeAnalysisService analysisService,
                        ResumeService resumeService,
                        UserService userService) {

                this.analysisService = analysisService;
                this.resumeService = resumeService;
                this.userService = userService;
        }

        @PostMapping("/{resumeId}/analyze")
        public ResponseEntity<?> analyzeResume(
                        @PathVariable Integer resumeId,
                        @RequestParam(required = false) String role,
                        @RequestParam(required = false) String jobDescription,
                        Authentication authentication) {

                try {
                        User user = getAuthenticatedUser(authentication);

                        if (user == null) {
                                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                                .body(Map.of("message",
                                                                "Authenticated user was not found."));
                        }

                        Map<String, Object> result = analysisService.analyzeResume(
                                        resumeId,
                                        user.getUserId(),
                                        role,
                                        jobDescription);

                        return ResponseEntity.ok(result);

                } catch (IllegalArgumentException e) {
                        return ResponseEntity.badRequest()
                                        .body(Map.of("message", e.getMessage()));

                } catch (ResumeAnalysisService.ResumeNotFoundException e) {
                        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                                        .body(Map.of("message", e.getMessage()));

                } catch (IOException e) {
                        return ResponseEntity.status(
                                        HttpStatus.INTERNAL_SERVER_ERROR)
                                        .body(Map.of("message",
                                                        "Could not read the resume PDF. "
                                                                        + "Please check the uploaded file."));
                }
        }

        // Returns the latest analysis for a resume.
        @GetMapping("/{resumeId}")
        public ResponseEntity<?> getAnalysis(
                        @PathVariable Integer resumeId,
                        Authentication authentication) {

                User user = getAuthenticatedUser(authentication);

                if (user == null) {
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                        .body(Map.of("message",
                                                        "Authenticated user was not found."));
                }

                return resumeService
                                .getResumeByIdAndUserId(resumeId, user.getUserId())
                                .flatMap(resume -> analysisService
                                                .getAnalysisByResumeId(resumeId))
                                .<ResponseEntity<?>>map(analysis -> ResponseEntity.ok(toResponse(analysis)))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        // Returns all analyses for a resume, newest first.
        @GetMapping("/{resumeId}/history")
        public ResponseEntity<?> getAnalysisHistory(
                        @PathVariable Integer resumeId,
                        Authentication authentication) {

                User user = getAuthenticatedUser(authentication);

                if (user == null) {
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                        .body(Map.of("message",
                                                        "Authenticated user was not found."));
                }

                return resumeService
                                .getResumeByIdAndUserId(resumeId, user.getUserId())
                                .<ResponseEntity<?>>map(resume -> {
                                        List<Map<String, Object>> history = analysisService
                                                        .getAnalysisHistoryByResumeId(resumeId)
                                                        .stream()
                                                        .map(this::toResponse)
                                                        .toList();

                                        return ResponseEntity.ok(history);
                                })
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        private Map<String, Object> toResponse(
                        ResumeAnalysis analysis) {

                Map<String, Object> response = new LinkedHashMap<>();

                response.put("analysisId", analysis.getAnalysisId());
                response.put("resumeId",
                                analysis.getResume().getResumeId());
                response.put("fileName",
                                analysis.getResume().getFileName());
                response.put("selectedRole",
                                analysis.getSelectedRole());
                response.put("jobDescription",
                                analysis.getJobDescription());
                response.put("atsScore",
                                analysis.getAtsScore());
                response.put("skillsFound",
                                analysis.getSkillsFound());
                response.put("missingSkills",
                                analysis.getMissingSkills());
                response.put("strengths",
                                analysis.getStrengths());
                response.put("weaknesses",
                                analysis.getWeaknesses());
                response.put("suggestions",
                                analysis.getSuggestions());
                response.put("analyzedAt",
                                analysis.getAnalyzedAt());

                return response;
        }

        private User getAuthenticatedUser(
                        Authentication authentication) {

                if (authentication == null
                                || !authentication.isAuthenticated()
                                || authentication.getName() == null) {
                        return null;
                }

                return userService
                                .getUserByEmail(authentication.getName())
                                .orElse(null);
        }
}
