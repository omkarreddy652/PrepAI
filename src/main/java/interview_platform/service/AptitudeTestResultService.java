package interview_platform.service;

import interview_platform.dto.AptitudeAttemptResponse;
import interview_platform.dto.AptitudeQuestionResponse;
import interview_platform.dto.AptitudeQuestionReviewResponse;
import interview_platform.dto.AptitudeResultResponse;
import interview_platform.dto.AptitudeSubmissionResponse;
import interview_platform.entity.AptitudeAttempt;
import interview_platform.entity.AptitudeQuestion;
import interview_platform.entity.AptitudeTest;
import interview_platform.entity.AptitudeTestResult;
import interview_platform.entity.User;
import interview_platform.exception.ResourceConflictException;
import interview_platform.exception.ResourceForbiddenException;
import interview_platform.exception.ResourceGoneException;
import interview_platform.repository.AptitudeAttemptRepository;
import interview_platform.repository.AptitudeQuestionRepository;
import interview_platform.repository.AptitudeTestRepository;
import interview_platform.repository.AptitudeTestResultRepository;
import interview_platform.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class AptitudeTestResultService {

    public static final long TIMEOUT_GRACE_SECONDS = 10L;

    private final AptitudeTestRepository testRepository;
    private final AptitudeQuestionRepository questionRepository;
    private final AptitudeTestResultRepository resultRepository;
    private final AptitudeAttemptRepository attemptRepository;
    private final UserRepository userRepository;

    public AptitudeTestResultService(
            AptitudeTestRepository testRepository,
            AptitudeQuestionRepository questionRepository,
            AptitudeTestResultRepository resultRepository,
            AptitudeAttemptRepository attemptRepository,
            UserRepository userRepository) {

        this.testRepository = testRepository;
        this.questionRepository = questionRepository;
        this.resultRepository = resultRepository;
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public AptitudeAttemptResponse startAttempt(Integer testId, String email) {
        if (testId == null || testId <= 0) {
            throw new IllegalArgumentException("Test ID must be a positive integer.");
        }

        AptitudeTest test = testRepository.findById(testId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aptitude test not found."));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        List<AptitudeQuestion> questions =
                questionRepository.findByAptitudeTestTestIdOrderByQuestionIdAsc(testId);

        if (questions.isEmpty()) {
            throw new IllegalArgumentException(
                    "This test has no questions.");
        }

        if (test.getDurationMinutes() == null || test.getDurationMinutes() <= 0) {
            throw new IllegalArgumentException(
                    "Test duration must be greater than zero.");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusMinutes(test.getDurationMinutes());

        AptitudeAttempt attempt = new AptitudeAttempt();
        attempt.setAttemptId(UUID.randomUUID().toString());
        attempt.setAptitudeTest(test);
        attempt.setUser(user);
        attempt.setStatus(AptitudeAttempt.STATUS_IN_PROGRESS);
        attempt.setStartedAt(now);
        attempt.setExpiresAt(expiresAt);
        attempt.setTimedOut(false);

        AptitudeAttempt savedAttempt = attemptRepository.save(attempt);

        return buildAttemptResponse(savedAttempt, test, questions, now);
    }

    @Transactional
    public AptitudeAttemptResponse getAttempt(String attemptId, String email) {
        if (attemptId == null || attemptId.isBlank()) {
            throw new IllegalArgumentException("Attempt ID is required.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        AptitudeAttempt attempt = attemptRepository.findWithDetailsByAttemptId(attemptId.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aptitude attempt not found."));

        if (!attempt.getUser().getUserId().equals(user.getUserId())) {
            throw new ResourceForbiddenException(
                    "You do not have permission to access this aptitude attempt.");
        }

        LocalDateTime now = LocalDateTime.now();
        if (AptitudeAttempt.STATUS_IN_PROGRESS.equals(attempt.getStatus())
                && now.isAfter(attempt.getExpiresAt())) {
            attempt.setStatus(AptitudeAttempt.STATUS_EXPIRED);
            attempt = attemptRepository.save(attempt);
        }

        AptitudeTest test = attempt.getAptitudeTest();
        List<AptitudeQuestion> questions = AptitudeAttempt.STATUS_IN_PROGRESS.equals(attempt.getStatus())
                ? questionRepository.findByAptitudeTestTestIdOrderByQuestionIdAsc(test.getTestId())
                : List.of();

        return buildAttemptResponse(attempt, test, questions, now);
    }

    @Transactional(noRollbackFor = ResourceGoneException.class)
    public AptitudeSubmissionResponse submitAttempt(
            String attemptId,
            Integer expectedTestId,
            String email,
            Map<Integer, String> rawAnswers,
            boolean timedOut) {

        if (attemptId == null || attemptId.isBlank()) {
            throw new IllegalArgumentException("Attempt ID is required.");
        }

        if (expectedTestId != null && expectedTestId <= 0) {
            throw new IllegalArgumentException("Test ID must be a positive integer.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        AptitudeAttempt attempt = attemptRepository.findForUpdateByAttemptId(attemptId.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aptitude attempt not found."));

        if (!attempt.getUser().getUserId().equals(user.getUserId())) {
            throw new ResourceForbiddenException(
                    "You do not have permission to submit this aptitude attempt.");
        }

        AptitudeTest test = attempt.getAptitudeTest();
        if (expectedTestId != null && !test.getTestId().equals(expectedTestId)) {
            throw new IllegalArgumentException(
                    "Attempt does not belong to the specified aptitude test.");
        }

        if (AptitudeAttempt.STATUS_COMPLETED.equals(attempt.getStatus())
                || resultRepository.findByAttemptAttemptId(attempt.getAttemptId()).isPresent()) {
            throw new ResourceConflictException(
                    "This aptitude test attempt has already been completed.");
        }

        if (AptitudeAttempt.STATUS_EXPIRED.equals(attempt.getStatus())) {
            throw new ResourceGoneException(
                    "This aptitude test attempt has expired.");
        }

        LocalDateTime now = LocalDateTime.now();
        if (timedOut && now.isBefore(attempt.getExpiresAt())) {
            throw new IllegalArgumentException(
                    "Attempt has not expired yet; timeout submission is not allowed.");
        }

        LocalDateTime effectiveDeadline = timedOut
                ? attempt.getExpiresAt().plusSeconds(TIMEOUT_GRACE_SECONDS)
                : attempt.getExpiresAt();

        if (now.isAfter(effectiveDeadline)) {
            attempt.setStatus(AptitudeAttempt.STATUS_EXPIRED);
            attemptRepository.save(attempt);
            throw new ResourceGoneException(
                    "This aptitude test attempt has expired.");
        }

        List<AptitudeQuestion> questions =
                questionRepository.findByAptitudeTestTestIdOrderByQuestionIdAsc(test.getTestId());

        if (questions.isEmpty()) {
            throw new IllegalArgumentException(
                    "This test has no questions.");
        }

        boolean hasAnyAnswers = rawAnswers != null && !rawAnswers.isEmpty();
        if (!timedOut && !hasAnyAnswers) {
            throw new IllegalArgumentException(
                    "Please answer at least one question before submitting.");
        }

        Map<Integer, AptitudeQuestion> questionById = new LinkedHashMap<>();
        for (AptitudeQuestion question : questions) {
            questionById.put(question.getQuestionId(), question);
        }

        Map<Integer, String> normalizedAnswers = new LinkedHashMap<>();
        if (rawAnswers != null) {
            for (Map.Entry<Integer, String> entry : rawAnswers.entrySet()) {
                Integer questionId = entry.getKey();
                if (questionId == null || !questionById.containsKey(questionId)) {
                    throw new IllegalArgumentException(
                            "Question ID " + questionId + " does not belong to this test.");
                }

                String rawValue = entry.getValue();
                String normalized = rawValue != null
                        ? rawValue.trim().toUpperCase(Locale.ROOT)
                        : null;

                if (normalized == null || !normalized.matches("[ABCD]")) {
                    throw new IllegalArgumentException(
                            "Answer for question " + questionId + " must be A, B, C, or D.");
                }

                normalizedAnswers.put(questionId, normalized);
            }
        }

        int correctAnswers = 0;
        List<AptitudeQuestionReviewResponse> breakdown = new ArrayList<>(questions.size());

        for (AptitudeQuestion question : questions) {
            String selectedAnswer = normalizedAnswers.get(question.getQuestionId());
            String correctAnswer = question.getCorrectAnswer()
                    .trim()
                    .toUpperCase(Locale.ROOT);
            boolean isCorrect = selectedAnswer != null && selectedAnswer.equals(correctAnswer);
            if (isCorrect) {
                correctAnswers++;
            }

            AptitudeQuestionReviewResponse review = new AptitudeQuestionReviewResponse();
            review.setQuestionId(question.getQuestionId());
            review.setQuestionText(question.getQuestionText());
            review.setOptionA(question.getOptionA());
            review.setOptionB(question.getOptionB());
            review.setOptionC(question.getOptionC());
            review.setOptionD(question.getOptionD());
            review.setSelectedAnswer(selectedAnswer);
            review.setCorrectAnswer(correctAnswer);
            review.setIsCorrect(isCorrect);
            review.setExplanation(question.getExplanation());
            breakdown.add(review);
        }

        BigDecimal score = BigDecimal.valueOf(correctAnswers)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(questions.size()),
                        2, RoundingMode.HALF_UP);

        attempt.setStatus(AptitudeAttempt.STATUS_COMPLETED);
        attempt.setSubmittedAt(now);
        attempt.setTimedOut(timedOut);
        attemptRepository.save(attempt);

        AptitudeTestResult result = new AptitudeTestResult();
        result.setAttempt(attempt);
        result.setAptitudeTest(test);
        result.setUser(user);
        result.setTotalQuestions(questions.size());
        result.setCorrectAnswers(correctAnswers);
        result.setScore(score);
        result.setCompletedAt(now);

        AptitudeTestResult savedResult = resultRepository.save(result);

        AptitudeSubmissionResponse response = new AptitudeSubmissionResponse();
        response.setMessage(timedOut
                ? "Test auto-submitted on timeout."
                : "Test submitted successfully.");
        response.setAttemptId(attempt.getAttemptId());
        response.setResultId(savedResult.getResultId());
        response.setTestId(test.getTestId());
        response.setTestTitle(test.getTitle());
        response.setCategory(test.getCategory());
        response.setTotalQuestions(questions.size());
        response.setAnsweredQuestions(normalizedAnswers.size());
        response.setCorrectAnswers(correctAnswers);
        response.setScore(score);
        response.setTimedOut(timedOut);
        response.setStartedAt(attempt.getStartedAt());
        response.setCompletedAt(savedResult.getCompletedAt());
        response.setQuestionBreakdown(breakdown);

        return response;
    }

    @Transactional(readOnly = true)
    public List<AptitudeTestResult> getStudentResults(Integer userId) {
        return resultRepository
                .findByUserUserIdOrderByCompletedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<AptitudeResultResponse> getStudentResultsByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        List<AptitudeTestResult> results =
                resultRepository.findByUserOrderByCompletedAtDesc(user);

        return results.stream().map(result -> {
            AptitudeResultResponse dto = new AptitudeResultResponse();
            dto.setResultId(result.getResultId());
            dto.setAttemptId(result.getAttempt() != null
                    ? result.getAttempt().getAttemptId()
                    : null);
            dto.setTestId(result.getAptitudeTest().getTestId());
            dto.setTestTitle(result.getAptitudeTest().getTitle());
            dto.setCategory(result.getAptitudeTest().getCategory());
            dto.setTotalQuestions(result.getTotalQuestions());
            dto.setCorrectAnswers(result.getCorrectAnswers());
            dto.setScore(result.getScore());
            dto.setCompletedAt(result.getCompletedAt());
            return dto;
        }).toList();
    }

    private AptitudeAttemptResponse buildAttemptResponse(
            AptitudeAttempt attempt,
            AptitudeTest test,
            List<AptitudeQuestion> questions,
            LocalDateTime now) {

        long remainingSeconds = AptitudeAttempt.STATUS_IN_PROGRESS.equals(attempt.getStatus())
                ? Math.max(0L, Duration.between(now, attempt.getExpiresAt()).getSeconds())
                : 0L;

        List<AptitudeQuestionResponse> safeQuestions = questions.stream()
                .map(AptitudeTestResultService::toSafeQuestionResponse)
                .toList();

        AptitudeAttemptResponse response = new AptitudeAttemptResponse();
        response.setAttemptId(attempt.getAttemptId());
        response.setTestId(test.getTestId());
        response.setTitle(test.getTitle());
        response.setDescription(test.getDescription());
        response.setCategory(test.getCategory());
        response.setTotalQuestions(test.getTotalQuestions());
        response.setDurationMinutes(test.getDurationMinutes());
        response.setStatus(attempt.getStatus());
        response.setStartedAt(attempt.getStartedAt());
        response.setExpiresAt(attempt.getExpiresAt());
        response.setServerTime(now);
        response.setRemainingSeconds(remainingSeconds);
        response.setQuestions(safeQuestions);
        return response;
    }

    public static AptitudeQuestionResponse toSafeQuestionResponse(AptitudeQuestion question) {
        AptitudeQuestionResponse response = new AptitudeQuestionResponse();
        response.setQuestionId(question.getQuestionId());
        response.setQuestionText(question.getQuestionText());
        response.setOptionA(question.getOptionA());
        response.setOptionB(question.getOptionB());
        response.setOptionC(question.getOptionC());
        response.setOptionD(question.getOptionD());
        response.setDifficulty(question.getDifficulty());
        return response;
    }
}
