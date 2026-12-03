package interview_platform.service;

import interview_platform.dto.CodingRunRequest;
import interview_platform.dto.CodingRunResponse;
import interview_platform.dto.CodingRunResponse.VisibleTestCaseResult;
import interview_platform.entity.CodingQuestion;
import interview_platform.entity.CodingSubmission;
import interview_platform.entity.CodingTestCase;
import interview_platform.entity.User;
import interview_platform.exception.Judge0Exception;
import interview_platform.repository.CodingQuestionRepository;
import interview_platform.repository.CodingSubmissionRepository;
import interview_platform.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class CodingSubmissionService {

    private static final int MAX_SOURCE_CODE_LENGTH = 50_000;
    private static final int MAX_CUSTOM_INPUT_LENGTH = 10_000;
    private static final int MAX_DIAGNOSTIC_LENGTH = 2_000;

    private final CodingSubmissionRepository submissionRepository;
    private final CodingQuestionRepository questionRepository;
    private final UserRepository userRepository;
    private final CodingTestCaseService testCaseService;
    private final Judge0Service judge0Service;
    private final TransactionTemplate transactionTemplate;

    public CodingSubmissionService(
            CodingSubmissionRepository submissionRepository,
            CodingQuestionRepository questionRepository,
            UserRepository userRepository,
            CodingTestCaseService testCaseService,
            Judge0Service judge0Service,
            PlatformTransactionManager transactionManager) {

        this.submissionRepository = submissionRepository;
        this.questionRepository = questionRepository;
        this.userRepository = userRepository;
        this.testCaseService = testCaseService;
        this.judge0Service = judge0Service;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public CodingSubmission saveSubmission(
            Integer questionId,
            String email,
            String programmingLanguage,
            String sourceCode) {

        String normalizedLanguage = normalizeLanguage(programmingLanguage);
        validateSourceCode(sourceCode);
        Integer languageId = judge0Service.getLanguageId(normalizedLanguage);

        // Short Transaction 1: validate entities, load test cases, persist Pending submission.
        PendingSubmissionContext context = transactionTemplate.execute(status -> {
            CodingQuestion question = questionRepository
                    .findById(questionId)
                    .orElseThrow(() -> new IllegalArgumentException("Coding question not found."));

            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found."));

            List<TestCaseSnapshot> allTestCases = testCaseService.getAllTestCases(questionId)
                    .stream()
                    .map(tc -> new TestCaseSnapshot(tc.getTestCaseId(), tc.getInput(), tc.getExpectedOutput()))
                    .toList();

            CodingSubmission submission = new CodingSubmission();
            submission.setCodingQuestion(question);
            submission.setUser(user);
            submission.setProgrammingLanguage(normalizedLanguage);
            submission.setSourceCode(sourceCode);
            submission.setExecutionStatus("Pending");
            submission.setPassedTestCases(0);
            submission.setTotalTestCases(allTestCases.size());
            submission.setExecutionTime(0.0);

            CodingSubmission saved = submissionRepository.save(submission);
            return new PendingSubmissionContext(saved.getSubmissionId(), allTestCases);
        });

        if (context == null) {
            throw new IllegalStateException("Failed to initialize coding submission.");
        }

        ExecutionOutcome outcome;
        try {
            // Execute Judge0 outside any DB transaction so connections are never pinned during polling.
            outcome = executeBatch(sourceCode, languageId, context.testCases(), false);
        } catch (Judge0Exception judge0Ex) {
            finalizeSubmission(
                    context.submissionId(),
                    "Execution Error",
                    0,
                    context.testCases().size(),
                    0.0,
                    truncateText(judge0Ex.getMessage(), MAX_DIAGNOSTIC_LENGTH)
            );
            throw judge0Ex;
        } catch (RuntimeException unexpectedEx) {
            finalizeSubmission(
                    context.submissionId(),
                    "Execution Error",
                    0,
                    context.testCases().size(),
                    0.0,
                    "Unexpected code execution failure."
            );
            throw unexpectedEx;
        }

        // Short Transaction 2: persist final execution result and safe diagnostics.
        return finalizeSubmission(
                context.submissionId(),
                outcome.executionStatus(),
                outcome.passedTestCases(),
                outcome.totalTestCases(),
                outcome.executionTime(),
                outcome.diagnostics()
        );
    }

    public CodingRunResponse runCode(
            Integer questionId,
            String email,
            CodingRunRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Run request body is required.");
        }

        String normalizedLanguage = normalizeLanguage(request.getProgrammingLanguage());
        validateSourceCode(request.getSourceCode());
        if (request.getCustomInput() != null && request.getCustomInput().length() > MAX_CUSTOM_INPUT_LENGTH) {
            throw new IllegalArgumentException("Custom input cannot exceed 10000 characters.");
        }
        Integer languageId = judge0Service.getLanguageId(normalizedLanguage);

        // Short read-only transaction: authenticate user, verify question, load ONLY visible test cases.
        VisibleRunContext runContext = transactionTemplate.execute(status -> {
            userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found."));

            CodingQuestion question = questionRepository
                    .findById(questionId)
                    .orElseThrow(() -> new IllegalArgumentException("Coding question not found."));

            List<TestCaseSnapshot> visibleCases = testCaseService.getVisibleTestCases(questionId)
                    .stream()
                    .map(tc -> new TestCaseSnapshot(tc.getTestCaseId(), tc.getInput(), tc.getExpectedOutput()))
                    .toList();

            return new VisibleRunContext(
                    question.getQuestionId(),
                    visibleCases,
                    question.getSampleInput(),
                    question.getSampleOutput()
            );
        });

        if (runContext == null) {
            throw new IllegalStateException("Failed to prepare run context.");
        }

        CodingRunResponse response = new CodingRunResponse();
        response.setQuestionId(runContext.questionId());
        response.setProgrammingLanguage(normalizedLanguage);

        String customInput = request.getCustomInput();
        if (customInput != null && !customInput.isEmpty()) {
            JsonNode result = judge0Service.executeCode(request.getSourceCode(), languageId, customInput);
            SingleExecutionResult parsed = parseJudge0Result(result);

            response.setCustomInputUsed(true);
            response.setExecutionStatus(parsed.statusLabel());
            response.setPassedTestCases(null);
            response.setTotalTestCases(null);
            response.setExecutionTime(roundExecutionTime(parsed.timeSeconds()));
            response.setStdout(parsed.stdout());
            response.setStderr(parsed.stderr());
            response.setCompileOutput(parsed.compileOutput());
            response.setDiagnostics(parsed.diagnosticSummary());
            response.setTestCaseResults(List.of());
            return response;
        }

        List<TestCaseSnapshot> targetCases = runContext.visibleCases();
        if (targetCases.isEmpty() && runContext.sampleInput() != null) {
            targetCases = List.of(new TestCaseSnapshot(
                    null,
                    runContext.sampleInput(),
                    runContext.sampleOutput() != null ? runContext.sampleOutput() : ""
            ));
        }

        ExecutionOutcome outcome = executeBatch(request.getSourceCode(), languageId, targetCases, true);

        response.setCustomInputUsed(false);
        response.setExecutionStatus(outcome.executionStatus());
        response.setPassedTestCases(outcome.passedTestCases());
        response.setTotalTestCases(outcome.totalTestCases());
        response.setExecutionTime(outcome.executionTime());
        response.setStdout(outcome.lastStdout());
        response.setStderr(outcome.lastStderr());
        response.setCompileOutput(outcome.lastCompileOutput());
        response.setDiagnostics(outcome.diagnostics());
        response.setTestCaseResults(outcome.visibleResults());
        return response;
    }

    public List<CodingSubmission> getStudentSubmissions(Integer userId) {
        return submissionRepository.findByUserUserIdOrderBySubmittedAtDesc(userId);
    }

    public List<CodingSubmission> getQuestionSubmissions(Integer questionId) {
        if (!questionRepository.existsById(questionId)) {
            throw new IllegalArgumentException("Coding question not found.");
        }
        return submissionRepository.findByCodingQuestionQuestionIdOrderBySubmittedAtDesc(questionId);
    }

    private CodingSubmission finalizeSubmission(
            Integer submissionId,
            String executionStatus,
            int passedTestCases,
            int totalTestCases,
            double executionTime,
            String diagnostics) {

        return transactionTemplate.execute(status -> {
            CodingSubmission submission = submissionRepository.findById(submissionId)
                    .orElseThrow(() -> new IllegalStateException("Submission record not found during finalization."));
            submission.setExecutionStatus(executionStatus);
            submission.setPassedTestCases(passedTestCases);
            submission.setTotalTestCases(totalTestCases);
            submission.setExecutionTime(roundExecutionTime(executionTime));
            submission.setDiagnostics(diagnostics);
            return submissionRepository.save(submission);
        });
    }

    private ExecutionOutcome executeBatch(
            String sourceCode,
            Integer languageId,
            List<TestCaseSnapshot> testCases,
            boolean collectVisibleDetails) {

        int totalTestCases = testCases.size();
        if (totalTestCases == 0) {
            return new ExecutionOutcome(
                    "No Test Cases",
                    0,
                    0,
                    0.0,
                    "",
                    "",
                    "",
                    "No test cases are configured for this question.",
                    List.of()
            );
        }

        int passedTestCases = 0;
        double totalExecutionTime = 0.0;
        boolean hasWrongAnswer = false;
        String terminalStatus = null;
        String diagnostics = null;
        String lastStdout = "";
        String lastStderr = "";
        String lastCompileOutput = "";
        List<VisibleTestCaseResult> visibleResults = new ArrayList<>();

        for (TestCaseSnapshot testCase : testCases) {
            JsonNode result = judge0Service.executeCode(sourceCode, languageId, testCase.input());
            SingleExecutionResult parsed = parseJudge0Result(result);

            totalExecutionTime += parsed.timeSeconds();
            if (!parsed.stdout().isEmpty()) {
                lastStdout = parsed.stdout();
            }
            if (!parsed.stderr().isEmpty()) {
                lastStderr = parsed.stderr();
            }
            if (!parsed.compileOutput().isEmpty()) {
                lastCompileOutput = parsed.compileOutput();
            }

            if (parsed.statusId() != 3) {
                terminalStatus = parsed.statusLabel();
                diagnostics = parsed.diagnosticSummary();

                if (collectVisibleDetails) {
                    VisibleTestCaseResult item = new VisibleTestCaseResult();
                    item.setTestCaseId(testCase.testCaseId());
                    item.setInput(testCase.input());
                    item.setExpectedOutput(testCase.expectedOutput());
                    item.setActualOutput(parsed.stdout());
                    item.setPassed(false);
                    item.setStatus(parsed.statusLabel());
                    item.setExecutionTime(roundExecutionTime(parsed.timeSeconds()));
                    item.setStderr(parsed.stderr().isEmpty() ? parsed.compileOutput() : parsed.stderr());
                    visibleResults.add(item);
                }
                // Stop unnecessary remaining executions after compilation, timeout, runtime, or execution failure.
                break;
            }

            boolean passed = normalizeOutput(parsed.stdout())
                    .equals(normalizeOutput(testCase.expectedOutput()));

            if (passed) {
                passedTestCases++;
            } else {
                hasWrongAnswer = true;
            }

            if (collectVisibleDetails) {
                VisibleTestCaseResult item = new VisibleTestCaseResult();
                item.setTestCaseId(testCase.testCaseId());
                item.setInput(testCase.input());
                item.setExpectedOutput(testCase.expectedOutput());
                item.setActualOutput(parsed.stdout());
                item.setPassed(passed);
                item.setStatus(passed ? "Accepted" : "Wrong Answer");
                item.setExecutionTime(roundExecutionTime(parsed.timeSeconds()));
                item.setStderr(parsed.stderr());
                visibleResults.add(item);
            }
        }

        String finalStatus;
        if (terminalStatus != null) {
            finalStatus = terminalStatus;
        } else if (hasWrongAnswer) {
            finalStatus = "Wrong Answer";
            diagnostics = String.format(
                    "%d of %d test cases passed. Output did not match expected output on one or more test cases.",
                    passedTestCases,
                    totalTestCases
            );
        } else {
            finalStatus = "Accepted";
            diagnostics = String.format("All %d test cases passed.", totalTestCases);
        }

        return new ExecutionOutcome(
                finalStatus,
                passedTestCases,
                totalTestCases,
                roundExecutionTime(totalExecutionTime),
                lastStdout,
                lastStderr,
                lastCompileOutput,
                truncateText(diagnostics, MAX_DIAGNOSTIC_LENGTH),
                visibleResults
        );
    }

    private SingleExecutionResult parseJudge0Result(JsonNode result) {
        if (result == null || !result.hasNonNull("status") || !result.get("status").hasNonNull("id")) {
            return new SingleExecutionResult(
                    0,
                    "Execution Error",
                    0.0,
                    "",
                    "",
                    "",
                    "Execution service returned an incomplete status payload."
            );
        }

        JsonNode statusNode = result.get("status");
        int statusId = statusNode.get("id").intValue();
        String statusDescription = readTextNode(statusNode.get("description"));

        double timeSeconds = 0.0;
        JsonNode timeNode = result.get("time");
        if (timeNode != null && !timeNode.isNull()) {
            try {
                timeSeconds = Double.parseDouble(timeNode.asString());
            } catch (NumberFormatException ignored) {
                timeSeconds = 0.0;
            }
        }

        String stdout = readTextNode(result.get("stdout"));
        String stderr = truncateText(readTextNode(result.get("stderr")), MAX_DIAGNOSTIC_LENGTH);
        String compileOutput = truncateText(readTextNode(result.get("compile_output")), MAX_DIAGNOSTIC_LENGTH);
        String message = truncateText(readTextNode(result.get("message")), MAX_DIAGNOSTIC_LENGTH);

        String statusLabel;
        String diagnosticSummary;

        if (statusId == 3) {
            statusLabel = "Accepted";
            diagnosticSummary = statusDescription.isBlank() ? "Execution completed." : statusDescription;
        } else if (statusId == 6) {
            statusLabel = "Compilation Error";
            diagnosticSummary = firstNonBlank(compileOutput, message, statusDescription, "Compilation failed.");
        } else if (statusId == 5) {
            statusLabel = "Time Limit Exceeded";
            diagnosticSummary = firstNonBlank(statusDescription, message, "Execution exceeded the time limit.");
        } else if (statusId >= 7 && statusId <= 12) {
            statusLabel = "Runtime Error";
            diagnosticSummary = firstNonBlank(stderr, message, statusDescription, "Runtime error occurred.");
        } else {
            statusLabel = "Execution Error";
            diagnosticSummary = firstNonBlank(stderr, compileOutput, message, statusDescription, "Execution failed.");
        }

        return new SingleExecutionResult(
                statusId,
                statusLabel,
                timeSeconds,
                stdout,
                stderr,
                compileOutput,
                truncateText(diagnosticSummary, MAX_DIAGNOSTIC_LENGTH)
        );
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

    private String normalizeLanguage(String programmingLanguage) {
        if (programmingLanguage == null || programmingLanguage.isBlank()) {
            throw new IllegalArgumentException("Supported languages are Java, Python, C, and C++.");
        }
        String trimmed = programmingLanguage.trim().toLowerCase(Locale.ROOT);
        return switch (trimmed) {
            case "java", "python", "c", "c++" -> trimmed;
            default -> throw new IllegalArgumentException("Supported languages are Java, Python, C, and C++.");
        };
    }

    private void validateSourceCode(String sourceCode) {
        if (sourceCode == null || sourceCode.isBlank()) {
            throw new IllegalArgumentException("Source code cannot be empty.");
        }
        if (sourceCode.length() > MAX_SOURCE_CODE_LENGTH) {
            throw new IllegalArgumentException("Source code cannot exceed 50000 characters.");
        }
    }

    private double roundExecutionTime(double rawSeconds) {
        if (Double.isNaN(rawSeconds) || Double.isInfinite(rawSeconds) || rawSeconds < 0) {
            return 0.0;
        }
        return BigDecimal.valueOf(rawSeconds)
                .setScale(4, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private String readTextNode(JsonNode node) {
        if (node == null || node.isNull()) {
            return "";
        }
        return node.asString("");
    }

    private String firstNonBlank(String... candidates) {
        for (String candidate : candidates) {
            if (candidate != null && !candidate.isBlank()) {
                return candidate.trim();
            }
        }
        return "";
    }

    private String truncateText(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.length() <= maxLength) {
            return trimmed;
        }
        return trimmed.substring(0, maxLength - 3) + "...";
    }

    private record TestCaseSnapshot(Integer testCaseId, String input, String expectedOutput) {
    }

    private record PendingSubmissionContext(Integer submissionId, List<TestCaseSnapshot> testCases) {
    }

    private record VisibleRunContext(
            Integer questionId,
            List<TestCaseSnapshot> visibleCases,
            String sampleInput,
            String sampleOutput) {
    }

    private record SingleExecutionResult(
            int statusId,
            String statusLabel,
            double timeSeconds,
            String stdout,
            String stderr,
            String compileOutput,
            String diagnosticSummary) {
    }

    private record ExecutionOutcome(
            String executionStatus,
            int passedTestCases,
            int totalTestCases,
            double executionTime,
            String lastStdout,
            String lastStderr,
            String lastCompileOutput,
            String diagnostics,
            List<VisibleTestCaseResult> visibleResults) {
    }
}
