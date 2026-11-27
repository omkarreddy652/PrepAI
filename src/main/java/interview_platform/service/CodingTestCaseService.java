package interview_platform.service;

import interview_platform.entity.CodingQuestion;
import interview_platform.entity.CodingTestCase;
import interview_platform.repository.CodingQuestionRepository;
import interview_platform.repository.CodingTestCaseRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CodingTestCaseService {

    private final CodingTestCaseRepository testCaseRepository;
    private final CodingQuestionRepository questionRepository;

    public CodingTestCaseService(
            CodingTestCaseRepository testCaseRepository,
            CodingQuestionRepository questionRepository) {

        this.testCaseRepository = testCaseRepository;
        this.questionRepository = questionRepository;
    }

    // Retrieve only visible test cases for students
    public List<CodingTestCase> getVisibleTestCases(
            Integer questionId) {

        if (!questionRepository.existsById(questionId)) {
            throw new IllegalArgumentException(
                    "Coding question not found.");
        }

        return testCaseRepository
                .findByCodingQuestionQuestionId(questionId)
                .stream()
                .filter(testCase -> !Boolean.TRUE.equals(testCase.getHidden()))
                .toList();
    }

    // Retrieve all test cases internally for code evaluation
    public List<CodingTestCase> getAllTestCases(
            Integer questionId) {

        if (!questionRepository.existsById(questionId)) {
            throw new IllegalArgumentException(
                    "Coding question not found.");
        }

        return testCaseRepository
                .findByCodingQuestionQuestionId(questionId);
    }

    // Save a test case for a coding question
    @Transactional
    public CodingTestCase saveTestCase(
            Integer questionId,
            CodingTestCase testCase) {

        CodingQuestion question = questionRepository
                .findById(questionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Coding question not found."));

        validateTestCase(testCase);

        testCase.setCodingQuestion(question);

        return testCaseRepository.save(testCase);
    }

    // Delete a test case
    @Transactional
    public void deleteTestCase(Integer testCaseId) {

        CodingTestCase testCase = testCaseRepository
                .findById(testCaseId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Test case not found."));

        testCaseRepository.delete(testCase);
    }

    private void validateTestCase(CodingTestCase testCase) {

        if (testCase == null) {
            throw new IllegalArgumentException(
                    "Test case is required.");
        }

        if (testCase.getInput() == null) {
            throw new IllegalArgumentException(
                    "Test case input is required.");
        }

        if (testCase.getExpectedOutput() == null) {
            throw new IllegalArgumentException(
                    "Expected output is required.");
        }
    }
}