package interview_platform.service;

import interview_platform.dto.MockInterviewQuestionResponse;
import interview_platform.dto.MockInterviewSessionResponse;
import interview_platform.dto.StartMockInterviewRequest;
import interview_platform.entity.InterviewResponse;
import interview_platform.entity.InterviewSession;
import interview_platform.entity.User;
import interview_platform.exception.ResourceConflictException;
import interview_platform.exception.ResourceForbiddenException;
import interview_platform.repository.InterviewResponseRepository;
import interview_platform.repository.InterviewSessionRepository;
import interview_platform.repository.UserRepository;
import jakarta.persistence.OptimisticLockException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class InterviewSessionService {

    private final InterviewSessionRepository sessionRepository;
    private final InterviewResponseRepository responseRepository;
    private final UserRepository userRepository;
    private final GeminiInterviewService geminiInterviewService;
    private final TransactionTemplate transactionTemplate;
    private final Set<String> inFlightQuestionKeys = ConcurrentHashMap.newKeySet();

    public InterviewSessionService(
            InterviewSessionRepository sessionRepository,
            InterviewResponseRepository responseRepository,
            UserRepository userRepository,
            GeminiInterviewService geminiInterviewService,
            PlatformTransactionManager transactionManager) {

        this.sessionRepository = sessionRepository;
        this.responseRepository = responseRepository;
        this.userRepository = userRepository;
        this.geminiInterviewService = geminiInterviewService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public MockInterviewSessionResponse startSession(
            String email,
            StartMockInterviewRequest request) {

        User user = findUserByEmail(email);

        String category = normalizeCategory(request.getInterviewCategory());
        String difficulty = normalizeDifficulty(request.getDifficulty());
        String jobRole = request.getJobRole().trim();
        int durationMinutes = request.getDurationMinutes() != null
                ? request.getDurationMinutes()
                : 15;
        int questionCount = request.getQuestionCount() != null
                ? request.getQuestionCount()
                : 5;

        // Call Gemini outside any DB transaction to avoid holding connections during API latency.
        List<GeminiInterviewService.GeneratedQuestion> generatedQuestions =
                geminiInterviewService.generateQuestions(
                        jobRole, category, difficulty, questionCount);

        return transactionTemplate.execute(status -> {
            InterviewSession session = new InterviewSession();
            session.setUser(user);
            session.setInterviewCategory(category);
            session.setJobRole(jobRole);
            session.setDifficulty(difficulty);
            session.setDurationMinutes(durationMinutes);
            session.setTotalQuestions(generatedQuestions.size());
            session.setCompletedQuestions(0);
            session.setStatus("IN_PROGRESS");
            session.setStartedAt(LocalDateTime.now());

            InterviewSession savedSession = sessionRepository.save(session);

            List<InterviewResponse> responseEntities = new ArrayList<>();
            int order = 1;
            for (GeminiInterviewService.GeneratedQuestion q : generatedQuestions) {
                InterviewResponse r = new InterviewResponse();
                r.setInterviewSession(savedSession);
                r.setQuestionOrder(order++);
                r.setQuestionType(q.questionType());
                r.setQuestion(q.questionText());
                r.setIdealAnswer(q.idealAnswer());
                r.setRespondedAt(null);
                responseEntities.add(r);
            }

            List<InterviewResponse> savedResponses = responseRepository.saveAll(responseEntities);
            return toSessionResponse(savedSession, savedResponses);
        });
    }

    @Transactional(readOnly = true)
    public List<MockInterviewSessionResponse> getSessionHistory(String email) {
        User user = findUserByEmail(email);
        return sessionRepository.findByUserUserIdOrderByStartedAtDesc(user.getUserId())
                .stream()
                .map(session -> toSessionResponse(session, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public MockInterviewSessionResponse getSessionDetails(
            String email,
            Integer sessionId) {

        User user = findUserByEmail(email);
        InterviewSession session = getOwnedSession(sessionId, user.getUserId());
        List<InterviewResponse> responses = responseRepository
                .findByInterviewSessionSessionIdOrderByQuestionOrderAscResponseIdAsc(sessionId);

        return toSessionResponse(session, responses);
    }

    public MockInterviewQuestionResponse submitAnswer(
            String email,
            Integer sessionId,
            Integer questionOrder,
            String rawAnswer) {

        User user = findUserByEmail(email);

        if (questionOrder == null || questionOrder < 1) {
            throw new IllegalArgumentException("Invalid question index.");
        }
        if (rawAnswer == null || rawAnswer.isBlank()) {
            throw new IllegalArgumentException("Answer text is required.");
        }

        String trimmedAnswer = rawAnswer.trim();
        String inFlightKey = sessionId + ":" + questionOrder;

        if (!inFlightQuestionKeys.add(inFlightKey)) {
            throw new ResourceConflictException(
                    "An answer submission is already in progress for this question.");
        }

        try {
            // Short read-only transaction to verify ownership, session state, and unanswered status.
            InterviewResponse existingResponse = transactionTemplate.execute(status -> {
                InterviewSession session = getOwnedSession(sessionId, user.getUserId());
                ensureSessionInProgress(session);

                if (session.getTotalQuestions() != null && questionOrder > session.getTotalQuestions()) {
                    throw new IllegalArgumentException("Invalid question index for this session.");
                }

                InterviewResponse response = responseRepository
                        .findByInterviewSessionSessionIdAndQuestionOrder(sessionId, questionOrder)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Interview question not found for this session."));

                if (response.getAnswer() != null && !response.getAnswer().isBlank()) {
                    throw new ResourceConflictException(
                            "An answer has already been submitted for this question.");
                }

                // Initialize session metadata before transaction closes.
                session.getJobRole();
                session.getInterviewCategory();
                session.getDifficulty();
                return response;
            });

            InterviewSession sessionSnapshot = existingResponse.getInterviewSession();
            String role = sessionSnapshot.getJobRole() != null
                    ? sessionSnapshot.getJobRole()
                    : "Software Developer";
            String category = sessionSnapshot.getInterviewCategory() != null
                    ? sessionSnapshot.getInterviewCategory()
                    : "Technical";
            String difficulty = sessionSnapshot.getDifficulty() != null
                    ? sessionSnapshot.getDifficulty()
                    : "Medium";

            // Evaluate answer with Gemini outside DB write transactions.
            GeminiInterviewService.EvaluationResult evaluation =
                    geminiInterviewService.evaluateAnswer(
                            role,
                            category,
                            difficulty,
                            existingResponse.getQuestion(),
                            existingResponse.getIdealAnswer(),
                            trimmedAnswer);

            // Short write transaction with consistent lock ordering: Session first, then Response.
            try {
                return transactionTemplate.execute(status -> {
                    InterviewSession session = getOwnedSessionForUpdate(sessionId, user.getUserId());
                    ensureSessionInProgress(session);

                    InterviewResponse response = responseRepository
                            .findForUpdateBySessionIdAndQuestionOrder(sessionId, questionOrder)
                            .orElseThrow(() -> new IllegalArgumentException(
                                    "Interview question not found for this session."));

                    if (response.getAnswer() != null && !response.getAnswer().isBlank()) {
                        throw new ResourceConflictException(
                                "An answer has already been submitted for this question.");
                    }

                    response.setAnswer(trimmedAnswer);
                    response.setScore(evaluation.score());
                    response.setFeedback(evaluation.feedback());
                    response.setStrengths(evaluation.strengths());
                    response.setImprovements(evaluation.improvements());
                    response.setIdealAnswer(evaluation.idealAnswer());
                    response.setRespondedAt(LocalDateTime.now());

                    InterviewResponse saved = responseRepository.save(response);

                    List<InterviewResponse> allResponses = responseRepository
                            .findByInterviewSessionSessionIdOrderByQuestionOrderAscResponseIdAsc(sessionId);
                    int answeredCount = (int) allResponses.stream()
                            .filter(r -> r.getAnswer() != null && !r.getAnswer().isBlank())
                            .count();
                    session.setCompletedQuestions(answeredCount);
                    sessionRepository.save(session);

                    return toQuestionResponse(saved, false);
                });
            } catch (ObjectOptimisticLockingFailureException | OptimisticLockException
                     | DataIntegrityViolationException ex) {
                throw new ResourceConflictException(
                        "Concurrent modification detected while saving answer. Please refresh the session.");
            }
        } finally {
            inFlightQuestionKeys.remove(inFlightKey);
        }
    }

    @Transactional(readOnly = true)
    public MockInterviewQuestionResponse getQuestionFeedback(
            String email,
            Integer sessionId,
            Integer questionOrder) {

        User user = findUserByEmail(email);
        InterviewSession session = getOwnedSession(sessionId, user.getUserId());

        if (questionOrder == null || questionOrder < 1) {
            throw new IllegalArgumentException("Invalid question index.");
        }

        InterviewResponse response = responseRepository
                .findByInterviewSessionSessionIdAndQuestionOrder(sessionId, questionOrder)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Interview question not found for this session."));

        if (response.getAnswer() == null || response.getAnswer().isBlank()) {
            throw new IllegalStateException(
                    "Feedback is not available until an answer is submitted.");
        }

        boolean completed = isSessionCompleted(session);
        return toQuestionResponse(response, completed);
    }

    @Transactional(readOnly = true)
    public MockInterviewQuestionResponse getResponseById(
            String email,
            Integer responseId) {

        User user = findUserByEmail(email);
        InterviewResponse response = responseRepository.findWithSessionByResponseId(responseId)
                .orElseThrow(() -> new IllegalArgumentException("Interview response not found."));

        InterviewSession session = response.getInterviewSession();
        if (!session.getUser().getUserId().equals(user.getUserId())) {
            throw new ResourceForbiddenException(
                    "You do not have permission to access this interview response.");
        }

        boolean completed = isSessionCompleted(session);
        return toQuestionResponse(response, completed);
    }

    public MockInterviewSessionResponse completeSession(
            String email,
            Integer sessionId) {

        User user = findUserByEmail(email);

        try {
            return transactionTemplate.execute(status -> {
                InterviewSession session = getOwnedSessionForUpdate(sessionId, user.getUserId());

                if (isSessionCompleted(session)) {
                    throw new ResourceConflictException("Interview session is already completed.");
                }

                List<InterviewResponse> responses = responseRepository
                        .findByInterviewSessionSessionIdOrderByQuestionOrderAscResponseIdAsc(sessionId);

                int totalQuestions = session.getTotalQuestions() != null && session.getTotalQuestions() > 0
                        ? session.getTotalQuestions()
                        : responses.size();

                int answeredCount = 0;
                BigDecimal totalScore = BigDecimal.ZERO;

                for (InterviewResponse r : responses) {
                    if (r.getAnswer() != null && !r.getAnswer().isBlank() && r.getScore() != null) {
                        answeredCount++;
                        totalScore = totalScore.add(r.getScore());
                    }
                }

                if (answeredCount == 0) {
                    throw new IllegalStateException(
                            "Cannot complete an interview session before answering at least one question.");
                }

                BigDecimal overallScore = totalQuestions > 0
                        ? totalScore.divide(BigDecimal.valueOf(totalQuestions), 2, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

                session.setCompletedQuestions(answeredCount);
                session.setOverallScore(overallScore);
                session.setStatus("COMPLETED");
                session.setCompletedAt(LocalDateTime.now());
                session.setOverallFeedback(buildSessionSummary(answeredCount, totalQuestions, overallScore, responses));

                InterviewSession savedSession = sessionRepository.save(session);
                return toSessionResponse(savedSession, responses);
            });
        } catch (ObjectOptimisticLockingFailureException | OptimisticLockException ex) {
            throw new ResourceConflictException(
                    "Concurrent completion detected for this interview session.");
        }
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
    }

    private InterviewSession getOwnedSession(Integer sessionId, Integer userId) {
        InterviewSession session = sessionRepository.findWithUserBySessionId(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Interview session not found."));

        if (!session.getUser().getUserId().equals(userId)) {
            throw new ResourceForbiddenException(
                    "You do not have permission to access this interview session.");
        }
        return session;
    }

    private InterviewSession getOwnedSessionForUpdate(Integer sessionId, Integer userId) {
        InterviewSession session = sessionRepository.findForUpdateBySessionId(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Interview session not found."));

        if (!session.getUser().getUserId().equals(userId)) {
            throw new ResourceForbiddenException(
                    "You do not have permission to access this interview session.");
        }
        return session;
    }

    private void ensureSessionInProgress(InterviewSession session) {
        if (isSessionCompleted(session)) {
            throw new ResourceConflictException(
                    "Cannot submit answers to a completed interview session.");
        }
    }

    private boolean isSessionCompleted(InterviewSession session) {
        if ("COMPLETED".equalsIgnoreCase(session.getStatus()) || session.getCompletedAt() != null) {
            return true;
        }
        // Protect legacy completed rows whose status defaulted to IN_PROGRESS and completed_at is null.
        return session.getOverallScore() != null
                && session.getTotalQuestions() != null
                && session.getTotalQuestions() > 0
                && session.getCompletedQuestions() != null
                && session.getCompletedQuestions() >= session.getTotalQuestions();
    }

    private String normalizeCategory(String category) {
        String lower = category.trim().toLowerCase(Locale.ROOT);
        if (lower.equals("technical") || lower.equals("technical interview")) {
            return "Technical";
        }
        if (lower.equals("hr") || lower.equals("hr interview")) {
            return "HR";
        }
        if (lower.equals("behavioral") || lower.equals("behavioral interview")) {
            return "Behavioral";
        }
        if (lower.equals("mixed") || lower.equals("mixed interview")) {
            return "Mixed";
        }
        throw new IllegalArgumentException(
                "Interview category must be Technical, HR, Behavioral, or Mixed.");
    }

    private String normalizeDifficulty(String difficulty) {
        String lower = difficulty.trim().toLowerCase(Locale.ROOT);
        return switch (lower) {
            case "easy" -> "Easy";
            case "medium" -> "Medium";
            case "hard" -> "Hard";
            default -> throw new IllegalArgumentException(
                    "Difficulty must be Easy, Medium, or Hard.");
        };
    }

    private String buildSessionSummary(
            int answeredCount,
            int totalQuestions,
            BigDecimal overallScore,
            List<InterviewResponse> responses) {

        List<String> strengthHighlights = responses.stream()
                .filter(r -> r.getStrengths() != null && !r.getStrengths().isBlank())
                .map(InterviewResponse::getStrengths)
                .limit(2)
                .toList();

        List<String> improvementHighlights = responses.stream()
                .filter(r -> r.getImprovements() != null && !r.getImprovements().isBlank())
                .map(InterviewResponse::getImprovements)
                .limit(2)
                .toList();

        StringBuilder summary = new StringBuilder();
        summary.append("Answered ")
                .append(answeredCount)
                .append(" of ")
                .append(totalQuestions)
                .append(" questions with an overall score of ")
                .append(overallScore)
                .append("/100.");

        if (!strengthHighlights.isEmpty()) {
            summary.append(" Key strengths: ").append(String.join(" ", strengthHighlights));
        }
        if (!improvementHighlights.isEmpty()) {
            summary.append(" Focus areas: ").append(String.join(" ", improvementHighlights));
        }

        return summary.toString();
    }

    private MockInterviewSessionResponse toSessionResponse(
            InterviewSession session,
            List<InterviewResponse> responses) {

        boolean completed = isSessionCompleted(session);

        MockInterviewSessionResponse dto = new MockInterviewSessionResponse();
        dto.setSessionId(session.getSessionId());
        dto.setInterviewCategory(session.getInterviewCategory());
        dto.setJobRole(session.getJobRole());
        dto.setDifficulty(session.getDifficulty());
        dto.setDurationMinutes(session.getDurationMinutes());
        dto.setTotalQuestions(session.getTotalQuestions());
        dto.setCompletedQuestions(session.getCompletedQuestions());
        dto.setOverallScore(session.getOverallScore());
        dto.setStatus(completed ? "COMPLETED" : session.getStatus());
        dto.setOverallFeedback(session.getOverallFeedback());
        dto.setStartedAt(session.getStartedAt());
        dto.setCompletedAt(session.getCompletedAt());

        if (responses != null) {
            List<MockInterviewQuestionResponse> questionDtos = new ArrayList<>();
            for (int i = 0; i < responses.size(); i++) {
                MockInterviewQuestionResponse qDto = toQuestionResponse(responses.get(i), completed);
                if (qDto.getQuestionOrder() == null) {
                    qDto.setQuestionOrder(i + 1);
                }
                questionDtos.add(qDto);
            }
            dto.setQuestions(questionDtos);
        }

        return dto;
    }

    private MockInterviewQuestionResponse toQuestionResponse(
            InterviewResponse response,
            boolean sessionCompleted) {

        boolean answered = response.getAnswer() != null && !response.getAnswer().isBlank();

        MockInterviewQuestionResponse dto = new MockInterviewQuestionResponse();
        dto.setResponseId(response.getResponseId());
        dto.setSessionId(response.getInterviewSession().getSessionId());
        dto.setQuestionOrder(response.getQuestionOrder());
        dto.setQuestionType(response.getQuestionType());
        dto.setQuestion(response.getQuestion());
        dto.setAnswered(answered);

        // Only reveal evaluation details and ideal answer after the student submits or completes the session.
        if (answered || sessionCompleted) {
            dto.setAnswer(response.getAnswer());
            dto.setScore(response.getScore());
            dto.setFeedback(response.getFeedback());
            dto.setStrengths(response.getStrengths());
            dto.setImprovements(response.getImprovements());
            dto.setIdealAnswer(response.getIdealAnswer());
            dto.setRespondedAt(response.getRespondedAt());
        }

        return dto;
    }
}
