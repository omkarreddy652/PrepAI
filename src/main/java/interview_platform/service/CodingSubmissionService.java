
package interview_platform.service;

import interview_platform.entity.CodingQuestion;
import interview_platform.entity.CodingSubmission;
import interview_platform.entity.CodingTestCase;
import interview_platform.entity.User;

import interview_platform.repository.CodingQuestionRepository;
import interview_platform.repository.CodingSubmissionRepository;
import interview_platform.repository.UserRepository;

import tools.jackson.databind.JsonNode;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CodingSubmissionService {

        private final CodingSubmissionRepository submissionRepository;
        private final CodingQuestionRepository questionRepository;
        private final UserRepository userRepository;
        private final CodingTestCaseService testCaseService;
        private final Judge0Service judge0Service;

        public CodingSubmissionService(
                        CodingSubmissionRepository submissionRepository,
                        CodingQuestionRepository questionRepository,
                        UserRepository userRepository,
                        CodingTestCaseService testCaseService,
                        Judge0Service judge0Service) {

                this.submissionRepository = submissionRepository;
                this.questionRepository = questionRepository;
                this.userRepository = userRepository;
                this.testCaseService = testCaseService;
                this.judge0Service = judge0Service;
        }

        @Transactional
        public CodingSubmission saveSubmission(
                        Integer questionId,
                        String email,
                        String programmingLanguage,
                        String sourceCode) {

                CodingQuestion question = questionRepository
                                .findById(questionId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Coding question not found."));

                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "User not found."));

                validateProgrammingLanguage(programmingLanguage);

                if (sourceCode == null || sourceCode.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Source code cannot be empty.");
                }

                Integer languageId = judge0Service.getLanguageId(programmingLanguage);

                CodingSubmission submission = new CodingSubmission();

                submission.setCodingQuestion(question);
                submission.setUser(user);
                submission.setProgrammingLanguage(
                                programmingLanguage.toLowerCase());
                submission.setSourceCode(sourceCode);
                submission.setExecutionStatus("Pending");
                submission.setPassedTestCases(0);
                submission.setTotalTestCases(0);

                submission = submissionRepository.save(submission);

                try {
                        List<CodingTestCase> testCases = testCaseService.getAllTestCases(questionId);

                        int totalTestCases = testCases.size();
                        int passedTestCases = 0;
                        double totalExecutionTime = 0.0;

                        boolean hasWrongAnswer = false;
                        boolean hasRuntimeError = false;
                        boolean hasTimeLimitExceeded = false;
                        boolean hasExecutionError = false;

                        submission.setTotalTestCases(totalTestCases);

                        if (totalTestCases == 0) {
                                submission.setExecutionStatus("No Test Cases");
                                return submissionRepository.save(submission);
                        }

                        for (CodingTestCase testCase : testCases) {

                                JsonNode result = judge0Service.executeCode(
                                                sourceCode,
                                                languageId,
                                                testCase.getInput());

                                JsonNode statusNode = result.get("status");

                                if (statusNode == null || !statusNode.has("id")) {
                                        hasExecutionError = true;
                                        continue;
                                }

                                int statusId = statusNode.get("id").intValue();

                                // Compilation Error: source code cannot run.
                                if (statusId == 6) {
                                        submission.setExecutionStatus(
                                                        "Compilation Error");
                                        break;
                                }

                                // Time Limit Exceeded.
                                if (statusId == 5) {
                                        hasTimeLimitExceeded = true;
                                        continue;
                                }

                                // Runtime Errors.
                                if (statusId >= 7 && statusId <= 12) {
                                        hasRuntimeError = true;
                                        continue;
                                }

                                // Any other non-accepted status.
                                if (statusId != 3) {
                                        hasExecutionError = true;
                                        continue;
                                }

                                // Collect execution time.
                                JsonNode timeNode = result.get("time");

                                if (timeNode != null && !timeNode.isNull()) {
                                        try {
                                                totalExecutionTime += Double.parseDouble(
                                                                timeNode.asString());
                                        } catch (NumberFormatException ignored) {
                                                // Ignore unavailable execution-time values.
                                        }
                                }

                                // Read actual output.
                                JsonNode outputNode = result.get("stdout");

                                String actualOutput = "";

                                if (outputNode != null && !outputNode.isNull()) {
                                        actualOutput = outputNode.asString();
                                }

                                // Compare actual and expected output.
                                String expectedOutput = testCase.getExpectedOutput();

                                if (normalizeOutput(actualOutput).equals(
                                                normalizeOutput(expectedOutput))) {

                                        passedTestCases++;

                                } else {
                                        hasWrongAnswer = true;
                                }
                        }

                        // Determine final submission status.
                        String finalStatus;

                        if ("Compilation Error".equals(
                                        submission.getExecutionStatus())) {

                                finalStatus = "Compilation Error";

                        } else if (hasTimeLimitExceeded) {

                                finalStatus = "Time Limit Exceeded";

                        } else if (hasRuntimeError) {

                                finalStatus = "Runtime Error";

                        } else if (hasExecutionError) {

                                finalStatus = "Execution Error";

                        } else if (hasWrongAnswer) {

                                finalStatus = "Wrong Answer";

                        } else {

                                finalStatus = "Accepted";
                        }

                        submission.setPassedTestCases(passedTestCases);
                        submission.setExecutionStatus(finalStatus);
                        submission.setExecutionTime(totalExecutionTime);

                } catch (Exception exception) {

                        submission.setExecutionStatus("Execution Error");
                }

                return submissionRepository.save(submission);
        }

        public List<CodingSubmission> getStudentSubmissions(
                        Integer userId) {

                return submissionRepository
                                .findByUserUserIdOrderBySubmittedAtDesc(userId);
        }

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

        private String normalizeOutput(String output) {

                if (output == null) {
                        return "";
                }

                return output
                                .replace("\r\n", "\n")
                                .replace("\r", "\n")
                                .trim();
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
