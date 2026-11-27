
package interview_platform.controller;

import interview_platform.entity.AptitudeTest;
import interview_platform.entity.AptitudeQuestion;

import interview_platform.service.AptitudeTestService;
import interview_platform.service.AptitudeQuestionService;
import interview_platform.service.AptitudeTestResultService;

import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<?> getTestById(
            @PathVariable Integer testId) {

        return testService.getTestById(testId)
                .<ResponseEntity<?>>map(
                        test -> ResponseEntity.ok(
                                toSafeTestResponse(test)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Get tests by category
    @GetMapping("/tests/category/{category}")
    public ResponseEntity<List<Map<String, Object>>> getTestsByCategory(
            @PathVariable String category) {

        List<Map<String, Object>> tests = testService.getTestsByCategory(category)
                .stream()
                .map(this::toSafeTestResponse)
                .toList();

        return ResponseEntity.ok(tests);
    }

    // Get questions for a test
    @GetMapping("/tests/{testId}/questions")
    public ResponseEntity<?> getQuestions(
            @PathVariable Integer testId,
            @RequestParam(required = false) String difficulty) {

        try {
            List<AptitudeQuestion> questions;

            if (difficulty == null || difficulty.isBlank()) {
                questions = questionService.getQuestionsByTestId(testId);
            } else {
                questions = questionService.getQuestionsByDifficulty(
                        testId, difficulty);
            }

            List<Map<String, Object>> safeQuestions = questions.stream()
                    .map(this::toSafeQuestionResponse)
                    .toList();

            return ResponseEntity.ok(safeQuestions);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", exception.getMessage()));
        }
    }

    // Submit aptitude test and calculate score
    @PostMapping("/tests/{testId}/submit")
    public ResponseEntity<?> submitTest(
            @PathVariable Integer testId,
            @RequestBody Map<Integer, String> answers,
            Authentication authentication) {

        try {
            if (authentication == null
                    || !authentication.isAuthenticated()) {
                return ResponseEntity.status(401).body(
                        Map.of("error",
                                "Please log in to submit the test."));
            }

            String email = authentication.getName();

            var result = resultService.submitTest(
                    testId, email, answers);

            Map<String, Object> response = new LinkedHashMap<>();

            response.put("message", "Test submitted successfully.");
            response.put("resultId", result.getResultId());
            response.put("testId", testId);
            response.put("totalQuestions", result.getTotalQuestions());
            response.put("correctAnswers", result.getCorrectAnswers());
            response.put("score", result.getScore());
            response.put("completedAt", result.getCompletedAt());

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", exception.getMessage()));
        }
    }

    // Get aptitude test result history for logged-in student
    @GetMapping("/results")
    public ResponseEntity<?> getStudentResults(
            Authentication authentication) {

        try {
            if (authentication == null
                    || !authentication.isAuthenticated()) {
                return ResponseEntity.status(401).body(
                        Map.of("error", "Please log in to view results."));
            }

            String email = authentication.getName();

            List<Map<String, Object>> results = resultService.getStudentResultsByEmail(email);

            return ResponseEntity.ok(results);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", exception.getMessage()));
        }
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

    // Safe question response without revealing correct answers
    private Map<String, Object> toSafeQuestionResponse(
            AptitudeQuestion question) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("questionId", question.getQuestionId());
        response.put("questionText", question.getQuestionText());
        response.put("optionA", question.getOptionA());
        response.put("optionB", question.getOptionB());
        response.put("optionC", question.getOptionC());
        response.put("optionD", question.getOptionD());
        response.put("difficulty", question.getDifficulty());

        return response;
    }
}
