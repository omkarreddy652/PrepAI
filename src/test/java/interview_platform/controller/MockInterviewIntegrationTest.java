package interview_platform.controller;

import interview_platform.dto.MockInterviewQuestionResponse;
import interview_platform.dto.MockInterviewSessionResponse;
import interview_platform.entity.InterviewResponse;
import interview_platform.entity.InterviewSession;
import interview_platform.entity.User;
import interview_platform.repository.InterviewResponseRepository;
import interview_platform.repository.InterviewSessionRepository;
import interview_platform.repository.UserRepository;
import interview_platform.service.GeminiInterviewService;
import interview_platform.service.InterviewSessionService;
import interview_platform.service.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class MockInterviewIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private InterviewSessionRepository sessionRepository;

    @Autowired
    private InterviewResponseRepository responseRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private InterviewSessionService interviewSessionService;

    @MockitoBean
    private GeminiInterviewService geminiInterviewService;

    private MockMvc mockMvc;

    private User studentOne;
    private User studentTwo;
    private String tokenOne;
    private String tokenTwo;

    private final List<Integer> createdSessionIds = new ArrayList<>();
    private final List<Integer> createdUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        studentOne = createStudent("Mock Student One", "mock_s1_" + suffix + "@test.local");
        studentTwo = createStudent("Mock Student Two", "mock_s2_" + suffix + "@test.local");

        tokenOne = jwtService.generateToken(studentOne.getEmail());
        tokenTwo = jwtService.generateToken(studentTwo.getEmail());
    }

    @AfterEach
    void tearDown() {
        for (Integer sessionId : createdSessionIds) {
            List<InterviewResponse> responses = responseRepository
                    .findByInterviewSessionSessionIdOrderByQuestionOrderAscResponseIdAsc(sessionId);
            responseRepository.deleteAll(responses);
            sessionRepository.deleteById(sessionId);
        }
        createdSessionIds.clear();

        for (Integer userId : createdUserIds) {
            userRepository.deleteById(userId);
        }
        createdUserIds.clear();
    }

    private User createStudent(String name, String email) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("TestPass123!"));
        user.setRole("student");
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getUserId());
        return saved;
    }

    private void mockGeneratedQuestions(int count) {
        List<GeminiInterviewService.GeneratedQuestion> list = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            list.add(new GeminiInterviewService.GeneratedQuestion(
                    "Question " + i + ": Explain Java concept #" + i + "?",
                    "Technical",
                    "Secret ideal answer for question " + i
            ));
        }
        when(geminiInterviewService.generateQuestions(anyString(), anyString(), anyString(), anyInt()))
                .thenReturn(list);
    }

    private MockInterviewSessionResponse startTestSession(String token, int questionCount) throws Exception {
        mockGeneratedQuestions(questionCount);

        MvcResult result = mockMvc.perform(post("/api/mock-interviews/sessions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "interviewCategory", "Technical",
                                "jobRole", "Java Developer",
                                "difficulty", "Medium",
                                "durationMinutes", 15,
                                "questionCount", questionCount
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        MockInterviewSessionResponse dto = objectMapper.readValue(
                result.getResponse().getContentAsString(),
                MockInterviewSessionResponse.class);
        createdSessionIds.add(dto.getSessionId());
        return dto;
    }

    @Test
    void sessionCreationAndIdealAnswerHiddenBeforeSubmission() throws Exception {
        mockGeneratedQuestions(3);

        MvcResult result = mockMvc.perform(post("/api/mock-interviews/sessions")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "interviewCategory", "Technical",
                                "jobRole", "Java Developer",
                                "difficulty", "Medium",
                                "durationMinutes", 20,
                                "questionCount", 3
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.totalQuestions").value(3))
                .andExpect(jsonPath("$.completedQuestions").value(0))
                .andExpect(jsonPath("$.questions", hasSize(3)))
                .andExpect(jsonPath("$.questions[0].answered").value(false))
                .andExpect(jsonPath("$.questions[0].idealAnswer").value(nullValue()))
                .andExpect(jsonPath("$.questions[0].score").value(nullValue()))
                .andExpect(jsonPath("$.questions[0].feedback").value(nullValue()))
                .andReturn();

        MockInterviewSessionResponse created = objectMapper.readValue(
                result.getResponse().getContentAsString(),
                MockInterviewSessionResponse.class);
        createdSessionIds.add(created.getSessionId());

        Integer firstResponseId = created.getQuestions().get(0).getResponseId();

        // Session details and direct response lookup also hide ideal answer before submission.
        mockMvc.perform(get("/api/mock-interviews/sessions/" + created.getSessionId())
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0].idealAnswer").value(nullValue()))
                .andExpect(jsonPath("$.questions[1].idealAnswer").value(nullValue()));

        mockMvc.perform(get("/api/mock-interviews/responses/" + firstResponseId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idealAnswer").value(nullValue()))
                .andExpect(jsonPath("$.score").value(nullValue()));
    }

    @Test
    void ownershipAndCrossUserAccessRejectedWith403() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 2);
        Integer sid = session.getSessionId();
        Integer rid = session.getQuestions().get(0).getResponseId();

        mockMvc.perform(get("/api/mock-interviews/sessions/" + sid)
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/1/answer")
                        .header("Authorization", "Bearer " + tokenTwo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Unauthorized attempt\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/mock-interviews/sessions/" + sid + "/questions/1/feedback")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/mock-interviews/responses/" + rid)
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/complete")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isForbidden());

        // History only returns sessions belonging to the authenticated user.
        mockMvc.perform(get("/api/mock-interviews/sessions")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void successfulAnswerSubmissionAndDuplicateRejectedWith409() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 2);
        Integer sid = session.getSessionId();

        when(geminiInterviewService.evaluateAnswer(
                anyString(), anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("86.50"),
                        "Clear and accurate explanation.",
                        "Covered core concepts well.",
                        "Add a concrete example.",
                        "Model ideal answer"
                ));

        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/1/answer")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Detailed valid Java answer.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answered").value(true))
                .andExpect(jsonPath("$.score").value(86.50))
                .andExpect(jsonPath("$.feedback").value("Clear and accurate explanation."))
                .andExpect(jsonPath("$.idealAnswer").value("Model ideal answer"));

        // Duplicate submission for the same question must return 409 Conflict.
        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/1/answer")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Second attempt\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void concurrentDuplicateAnswerSubmissionsAllowExactlyOneAndRejectOtherWith409() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 2);
        Integer sid = session.getSessionId();

        when(geminiInterviewService.evaluateAnswer(
                anyString(), anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenAnswer(inv -> {
                    Thread.sleep(150);
                    return new GeminiInterviewService.EvaluationResult(
                            new BigDecimal("80.00"),
                            "Good answer.",
                            "Accurate.",
                            "More detail.",
                            "Ideal answer"
                    );
                });

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Integer> task = () -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/1/answer")
                            .header("Authorization", "Bearer " + tokenOne)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"answer\":\"Concurrent submission\"}"))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };

        try {
            Future<Integer> f1 = pool.submit(task);
            Future<Integer> f2 = pool.submit(task);
            ready.await();
            start.countDown();

            int s1 = f1.get();
            int s2 = f2.get();
            List<Integer> statuses = List.of(s1, s2).stream().sorted().toList();
            assertEquals(List.of(200, 409), statuses);

            InterviewSession persisted = sessionRepository.findById(sid).orElseThrow();
            assertEquals(1, persisted.getCompletedQuestions());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void completionWithZeroAnswersRejectedWith400() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 2);
        Integer sid = session.getSessionId();

        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/complete")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest());

        InterviewSession persisted = sessionRepository.findById(sid).orElseThrow();
        assertEquals("IN_PROGRESS", persisted.getStatus());
        assertNull(persisted.getCompletedAt());
    }

    @Test
    void partialCompletionScoringAndAnswerAfterCompletionRejected() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 3);
        Integer sid = session.getSessionId();

        when(geminiInterviewService.evaluateAnswer(
                anyString(), anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("80.00"), "Good", "Clear", "More depth", "Ideal 1"))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("70.00"), "Fair", "Relevant", "Add examples", "Ideal 2"));

        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/1/answer")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Answer 1\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/2/answer")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Answer 2\"}"))
                .andExpect(status().isOk());

        // (80.00 + 70.00 + 0) / 3 = 50.00
        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/complete")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.completedQuestions").value(2))
                .andExpect(jsonPath("$.totalQuestions").value(3))
                .andExpect(jsonPath("$.overallScore").value(50.00));

        // Submitting an answer to the unanswered 3rd question after completion must return 409 Conflict.
        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/3/answer")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Too late\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void fullCompletionScoringWithHalfUpRounding() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 3);
        Integer sid = session.getSessionId();

        when(geminiInterviewService.evaluateAnswer(
                anyString(), anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("80.00"), "F1", "S1", "I1", "Ideal 1"))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("85.00"), "F2", "S2", "I2", "Ideal 2"))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("86.00"), "F3", "S3", "I3", "Ideal 3"));

        for (int q = 1; q <= 3; q++) {
            mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/" + q + "/answer")
                            .header("Authorization", "Bearer " + tokenOne)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"answer\":\"Answer " + q + "\"}"))
                    .andExpect(status().isOk());
        }

        // (80 + 85 + 86) / 3 = 83.6666... -> 83.67 (HALF_UP)
        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/complete")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.completedQuestions").value(3))
                .andExpect(jsonPath("$.overallScore").value(83.67));

        // Re-completing must return 409 Conflict.
        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/complete")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isConflict());
    }

    @Test
    void concurrentCompletionAndAnswerSubmissionMaintainConsistentState() throws Exception {
        MockInterviewSessionResponse session = startTestSession(tokenOne, 2);
        Integer sid = session.getSessionId();

        when(geminiInterviewService.evaluateAnswer(
                anyString(), anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn(new GeminiInterviewService.EvaluationResult(
                        new BigDecimal("80.00"), "F1", "S1", "I1", "Ideal 1"))
                .thenAnswer(inv -> {
                    Thread.sleep(50);
                    return new GeminiInterviewService.EvaluationResult(
                            new BigDecimal("60.00"), "F2", "S2", "I2", "Ideal 2");
                });

        // Answer Q1 first so completion is allowed.
        mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/1/answer")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Answer 1\"}"))
                .andExpect(status().isOk());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Integer> completeCall = () -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/complete")
                            .header("Authorization", "Bearer " + tokenOne))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };

        Callable<Integer> answerQ2Call = () -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/mock-interviews/sessions/" + sid + "/questions/2/answer")
                            .header("Authorization", "Bearer " + tokenOne)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"answer\":\"Answer 2\"}"))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };

        try {
            Future<Integer> completeFuture = pool.submit(completeCall);
            Future<Integer> answerFuture = pool.submit(answerQ2Call);
            ready.await();
            start.countDown();

            int completeStatus = completeFuture.get();
            int answerStatus = answerFuture.get();

            assertEquals(200, completeStatus);
            assertTrue(answerStatus == 200 || answerStatus == 409,
                    "Expected Q2 answer to either commit before completion (200) or be rejected after completion (409), got " + answerStatus);

            InterviewSession persisted = sessionRepository.findById(sid).orElseThrow();
            assertEquals("COMPLETED", persisted.getStatus());

            if (answerStatus == 409) {
                assertEquals(1, persisted.getCompletedQuestions());
                assertEquals(new BigDecimal("40.00"), persisted.getOverallScore());
            } else {
                assertEquals(2, persisted.getCompletedQuestions());
                assertEquals(new BigDecimal("70.00"), persisted.getOverallScore());
            }
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void legacySessionAndResponseRemainReadableWithoutMutation() {
        Optional<InterviewSession> legacyOpt = sessionRepository.findWithUserBySessionId(1);
        if (legacyOpt.isEmpty()) {
            return;
        }
        InterviewSession legacy = legacyOpt.get();
        String ownerEmail = legacy.getUser().getEmail();

        List<MockInterviewSessionResponse> history = interviewSessionService.getSessionHistory(ownerEmail);
        assertTrue(history.stream().anyMatch(s -> s.getSessionId().equals(1)));

        MockInterviewSessionResponse details = interviewSessionService.getSessionDetails(ownerEmail, 1);
        assertEquals("COMPLETED", details.getStatus());
        assertEquals(new BigDecimal("82.00"), details.getOverallScore());
        assertNotNull(details.getQuestions());
        assertFalse(details.getQuestions().isEmpty());
        MockInterviewQuestionResponse firstQ = details.getQuestions().get(0);
        assertEquals(1, firstQ.getQuestionOrder());
        assertTrue(firstQ.isAnswered());
    }
}
