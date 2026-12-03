package interview_platform.controller;

import interview_platform.dto.AptitudeAttemptResponse;
import interview_platform.dto.AptitudeAttemptSubmitRequest;
import interview_platform.dto.AptitudeQuestionResponse;
import interview_platform.dto.AptitudeResultResponse;
import interview_platform.dto.AptitudeSubmissionResponse;
import interview_platform.dto.AptitudeTestSubmitRequest;
import interview_platform.entity.AptitudeQuestion;
import interview_platform.entity.AptitudeTest;
import interview_platform.service.AptitudeQuestionService;
import interview_platform.service.AptitudeTestResultService;
import interview_platform.service.AptitudeTestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/aptitude")
public class AptitudeTestController {

    private final AptitudeTestService testService;
    private final AptitudeQuestionService questionService;
    private final AptitudeTestResultService resultService;

    public AptitudeTestController(
            AptitudeTestService testService,
            AptitudeQuestionService questionService,
            AptitudeTestResultService resultService) {

        this.testService = testService;
        this.questionService = questionService;
        this.resultService = resultService;
    }

    // Get all aptitude tests
    @GetMapping("/tests")
    public ResponseEntity<List<Map<String, Object>>> getAllTests() {
        List<Map<String, Object>> tests = testService.getAllTests()
                .stream()
                .map(this::toSafeTestResponse)
                .toList();

        return ResponseEntity.ok(tests);
    }

    // Get aptitude test by ID
    @GetMapping("/tests/{testId}")
    public ResponseEntity<Map<String, Object>> getTestById(
            @PathVariable Integer testId) {

        if (testId == null || testId <= 0) {
            throw new IllegalArgumentException("Test ID must be a positive integer.");
        }

        AptitudeTest test = testService.getTestById(testId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aptitude test not found."));

        return ResponseEntity.ok(toSafeTestResponse(test));
    }

    // Get tests by category
    @GetMapping("/tests/category/{category}")
    public ResponseEntity<List<Map<String, Object>>> getTestsByCategory(
            @PathVariable String category) {

        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException("Category is required.");
        }

        List<Map<String, Object>> tests = testService.getTestsByCategory(category.trim())
                .stream()
                .map(this::toSafeTestResponse)
                .toList();

        return ResponseEntity.ok(tests);
    }

    // Get safe questions for a test without exposing answers or explanations
    @GetMapping("/tests/{testId}/questions")
    public ResponseEntity<List<AptitudeQuestionResponse>> getQuestions(
            @PathVariable Integer testId,
            @RequestParam(required = false) String difficulty) {

        if (testId == null || testId <= 0) {
            throw new IllegalArgumentException("Test ID must be a positive integer.");
        }

        List<AptitudeQuestion> questions;
        if (difficulty == null || difficulty.isBlank()) {
            questions = questionService.getQuestionsByTestId(testId);
        } else {
            questions = questionService.getQuestionsByDifficulty(testId, difficulty.trim());
        }

        List<AptitudeQuestionResponse> safeQuestions = questions.stream()
                .map(AptitudeTestResultService::toSafeQuestionResponse)
                .toList();

        return ResponseEntity.ok(safeQuestions);
    }

    // Start a timed aptitude attempt
    @PostMapping("/tests/{testId}/attempts")
    public ResponseEntity<AptitudeAttemptResponse> startAttempt(
            @PathVariable Integer testId,
            Authentication authentication) {

        String email = requireAuthenticatedEmail(authentication);
        AptitudeAttemptResponse response = resultService.startAttempt(testId, email);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Retrieve an active or past attempt owned by the authenticated user
    @GetMapping("/attempts/{attemptId}")
    public ResponseEntity<AptitudeAttemptResponse> getAttempt(
            @PathVariable String attemptId,
            Authentication authentication) {

        String email = requireAuthenticatedEmail(authentication);
        AptitudeAttemptResponse response = resultService.getAttempt(attemptId, email);
        return ResponseEntity.ok(response);
    }

    // Submit an aptitude attempt by attempt ID
    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<AptitudeSubmissionResponse> submitAttempt(
            @PathVariable String attemptId,
            @Valid @RequestBody AptitudeAttemptSubmitRequest request,
            Authentication authentication) {

        String email = requireAuthenticatedEmail(authentication);
        boolean timedOut = Boolean.TRUE.equals(request.getTimedOut());

        AptitudeSubmissionResponse response = resultService.submitAttempt(
                attemptId,
                null,
                email,
                request.getAnswers(),
                timedOut);

        return ResponseEntity.ok(response);
    }

    // Submit an aptitude attempt under the test-scoped route
    @PostMapping("/tests/{testId}/submit")
    public ResponseEntity<AptitudeSubmissionResponse> submitTest(
            @PathVariable Integer testId,
            @Valid @RequestBody AptitudeTestSubmitRequest request,
            Authentication authentication) {

        String email = requireAuthenticatedEmail(authentication);
        boolean timedOut = Boolean.TRUE.equals(request.getTimedOut());

        AptitudeSubmissionResponse response = resultService.submitAttempt(
                request.getAttemptId(),
                testId,
                email,
                request.getAnswers(),
                timedOut);

        return ResponseEntity.ok(response);
    }

    // Get aptitude test result history for logged-in student
    @GetMapping("/results")
    public ResponseEntity<List<AptitudeResultResponse>> getStudentResults(
            Authentication authentication) {

        String email = requireAuthenticatedEmail(authentication);
        List<AptitudeResultResponse> results = resultService.getStudentResultsByEmail(email);
        return ResponseEntity.ok(results);
    }

    private String requireAuthenticatedEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new InsufficientAuthenticationException("Authentication is required.");
        }
        return authentication.getName();
    }

    // Safe test response without exposing unnecessary information
    private Map<String, Object> toSafeTestResponse(AptitudeTest test) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("testId", test.getTestId());
        response.put("title", test.getTitle());
        response.put("description", test.getDescription());
        response.put("category", test.getCategory());
        response.put("totalQuestions", test.getTotalQuestions());
        response.put("durationMinutes", test.getDurationMinutes());
        response.put("createdAt", test.getCreatedAt());
        return response;
    }
}
