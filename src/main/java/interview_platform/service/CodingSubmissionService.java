package interview_platform.service;

import interview_platform.entity.CodingQuestion;
import interview_platform.entity.CodingSubmission;
import interview_platform.entity.User;

import interview_platform.repository.CodingQuestionRepository;
import interview_platform.repository.CodingSubmissionRepository;
import interview_platform.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CodingSubmissionService {

    private final CodingSubmissionRepository submissionRepository;
    private final CodingQuestionRepository questionRepository;
    private final UserRepository userRepository;

    public CodingSubmissionService(
            CodingSubmissionRepository submissionRepository,
            CodingQuestionRepository questionRepository,
            UserRepository userRepository) {

        this.submissionRepository = submissionRepository;
        this.questionRepository = questionRepository;
        this.userRepository = userRepository;
    }

    // Save a student's code submission
    @Transactional
    public CodingSubmission saveSubmission(
            Integer questionId,
            String email,
            String programmingLanguage,
            String sourceCode) {

        // Find coding question
        CodingQuestion question = questionRepository
                .findById(questionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Coding question not found."));

        // Find logged-in student
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        // Validate programming language
        validateProgrammingLanguage(programmingLanguage);

        // Validate source code
        if (sourceCode == null || sourceCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Source code cannot be empty.");
        }

        // Create submission
        CodingSubmission submission = new CodingSubmission();

        submission.setCodingQuestion(question);
        submission.setUser(user);
        submission.setProgrammingLanguage(
                programmingLanguage.toLowerCase());
        submission.setSourceCode(sourceCode);
        submission.setExecutionStatus("Pending");
        submission.setPassedTestCases(0);
        submission.setTotalTestCases(0);

        return submissionRepository.save(submission);
    }

    // Retrieve submission history of a student
    public List<CodingSubmission> getStudentSubmissions(
            Integer userId) {

        return submissionRepository
                .findByUserUserIdOrderBySubmittedAtDesc(userId);
    }

    // Retrieve submissions for a particular question
    public List<CodingSubmission> getQuestionSubmissions(
            Integer questionId) {

        if (!questionRepository.existsById(questionId)) {
            throw new IllegalArgumentException(
                    "Coding question not found.");
        }

        return submissionRepository
                .findByCodingQuestionQuestionIdOrderBySubmittedAtDesc(
                        questionId);
    }

    private void validateProgrammingLanguage(
            String programmingLanguage) {

        if (programmingLanguage == null
                || !(programmingLanguage.equalsIgnoreCase("Java")
                        || programmingLanguage.equalsIgnoreCase("Python")
                        || programmingLanguage.equalsIgnoreCase("C")
                        || programmingLanguage.equalsIgnoreCase("C++"))) {

            throw new IllegalArgumentException(
                    "Supported languages are Java, Python, C, and C++.");
        }
    }
}