package interview_platform.controller;

import interview_platform.dto.CodingQuestionResponse;
import interview_platform.dto.CodingTestCaseResponse;

import interview_platform.entity.CodingQuestion;
import interview_platform.entity.CodingTestCase;

import interview_platform.service.CodingQuestionService;
import interview_platform.service.CodingTestCaseService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/coding")
public class CodingQuestionController {

    private final CodingQuestionService questionService;
    private final CodingTestCaseService testCaseService;

    public CodingQuestionController(
            CodingQuestionService questionService,
            CodingTestCaseService testCaseService) {

        this.questionService = questionService;
        this.testCaseService = testCaseService;
    }

    // Get all coding questions
    @GetMapping("/questions")
    public List<CodingQuestionResponse> getAllQuestions() {

        return questionService.getAllQuestions()
                .stream()
                .map(this::mapQuestionToResponse)
                .toList();
    }

    // Get coding question by ID
    @GetMapping("/questions/{questionId}")
    public CodingQuestionResponse getQuestionById(
            @PathVariable Integer questionId) {

        CodingQuestion question = questionService.getQuestionById(questionId);

        return mapQuestionToResponse(question);
    }

    // Get questions by difficulty
    @GetMapping("/questions/difficulty/{difficulty}")
    public List<CodingQuestionResponse> getQuestionsByDifficulty(
            @PathVariable String difficulty) {

        return questionService
                .getQuestionsByDifficulty(difficulty)
                .stream()
                .map(this::mapQuestionToResponse)
                .toList();
    }

    // Get questions by category
    @GetMapping("/questions/category/{category}")
    public List<CodingQuestionResponse> getQuestionsByCategory(
            @PathVariable String category) {

        return questionService
                .getQuestionsByCategory(category)
                .stream()
                .map(this::mapQuestionToResponse)
                .toList();
    }

    // Get visible test cases for a question
    @GetMapping("/questions/{questionId}/test-cases")
    public List<CodingTestCaseResponse> getVisibleTestCases(
            @PathVariable Integer questionId) {

        return testCaseService
                .getVisibleTestCases(questionId)
                .stream()
                .map(this::mapTestCaseToResponse)
                .toList();
    }

    // Convert CodingQuestion entity into response DTO
    private CodingQuestionResponse mapQuestionToResponse(
            CodingQuestion question) {

        CodingQuestionResponse response = new CodingQuestionResponse();

        response.setQuestionId(question.getQuestionId());
        response.setTitle(question.getTitle());
        response.setDescription(question.getDescription());
        response.setDifficulty(question.getDifficulty());

        String effectiveCategory = (question.getCategory() != null && !question.getCategory().isBlank())
                ? question.getCategory().trim()
                : (question.getTopic() != null ? question.getTopic().trim() : "");
        response.setCategory(effectiveCategory);

        response.setInputFormat(question.getInputFormat());
        response.setOutputFormat(question.getOutputFormat());

        String effectiveConstraints = (question.getConstraints() != null && !question.getConstraints().isBlank())
                ? question.getConstraints()
                : question.getConstraintsText();
        response.setConstraints(effectiveConstraints);

        response.setSampleInput(question.getSampleInput());
        response.setSampleOutput(question.getSampleOutput());

        return response;
    }

    // Convert visible CodingTestCase entity into response DTO
    private CodingTestCaseResponse mapTestCaseToResponse(
            CodingTestCase testCase) {

        CodingTestCaseResponse response = new CodingTestCaseResponse();

        response.setTestCaseId(testCase.getTestCaseId());
        response.setInput(testCase.getInput());
        response.setExpectedOutput(testCase.getExpectedOutput());

        return response;
    }
}