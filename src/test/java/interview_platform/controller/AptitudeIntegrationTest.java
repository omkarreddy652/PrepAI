package interview_platform.controller;

import interview_platform.entity.AptitudeAttempt;
import interview_platform.entity.AptitudeQuestion;
import interview_platform.entity.AptitudeTest;
import interview_platform.entity.AptitudeTestResult;
import interview_platform.entity.User;
import interview_platform.repository.AptitudeAttemptRepository;
import interview_platform.repository.AptitudeQuestionRepository;
import interview_platform.repository.AptitudeTestRepository;
import interview_platform.repository.AptitudeTestResultRepository;
import interview_platform.repository.UserRepository;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class AptitudeIntegrationTest {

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
    private AptitudeTestRepository testRepository;

    @Autowired
    private AptitudeQuestionRepository questionRepository;

    @Autowired
    private AptitudeAttemptRepository attemptRepository;

    @Autowired
    private AptitudeTestResultRepository resultRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;

    private User studentOne;
    private User studentTwo;
    private User adminUser;
    private String tokenOne;
    private String tokenTwo;
    private String adminToken;

    private AptitudeTest primaryTest;
    private List<AptitudeQuestion> primaryQuestions;
    private AptitudeTest secondaryTest;
    private List<AptitudeQuestion> secondaryQuestions;

    private final List<Integer> createdResultIds = new ArrayList<>();
    private final List<String> createdAttemptIds = new ArrayList<>();
    private final List<Integer> createdQuestionIds = new ArrayList<>();
    private final List<Integer> createdTestIds = new ArrayList<>();
    private final List<Integer> createdUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        studentOne = createUser("Aptitude Student One", "apt_s1_" + suffix + "@test.local", "student");
        studentTwo = createUser("Aptitude Student Two", "apt_s2_" + suffix + "@test.local", "student");
        adminUser = createUser("Aptitude Admin", "apt_admin_" + suffix + "@test.local", "admin");

        tokenOne = jwtService.generateToken(studentOne.getEmail());
        tokenTwo = jwtService.generateToken(studentTwo.getEmail());
        adminToken = jwtService.generateToken(adminUser.getEmail());

        primaryTest = createTest("Audit Test Alpha " + suffix, "Logical Reasoning", 20, 3);
        primaryQuestions = List.of(
                createQuestion(primaryTest, "What is 2 + 2?", "3", "4", "5", "6", "B", "2 plus 2 equals 4.", "Easy"),
                createQuestion(primaryTest, "Next in 1, 4, 9, ?", "12", "15", "16", "18", "C", "Squares of integers: 4^2 = 16.", "Medium"),
                createQuestion(primaryTest, "Odd one out: Dog, Cat, Car, Cow", "Dog", "Cat", "Car", "Cow", "C", "Car is a vehicle, others are animals.", "Easy")
        );

        secondaryTest = createTest("Audit Test Beta " + suffix, "Verbal Ability", 15, 1);
        secondaryQuestions = List.of(
                createQuestion(secondaryTest, "Synonym of Concise?", "Brief", "Long", "Vague", "Loud", "A", "Concise means brief.", "Easy")
        );
    }

    @AfterEach
    void tearDown() {
        for (String attemptId : createdAttemptIds) {
            resultRepository.findByAttemptAttemptId(attemptId).ifPresent(r -> {
                if (!createdResultIds.contains(r.getResultId())) {
                    createdResultIds.add(r.getResultId());
                }
            });
        }

        if (!createdResultIds.isEmpty()) {
            resultRepository.deleteAllById(createdResultIds);
            createdResultIds.clear();
        }
        if (!createdAttemptIds.isEmpty()) {
            attemptRepository.deleteAllById(createdAttemptIds);
            createdAttemptIds.clear();
        }
        if (!createdQuestionIds.isEmpty()) {
            questionRepository.deleteAllById(createdQuestionIds);
            createdQuestionIds.clear();
        }
        if (!createdTestIds.isEmpty()) {
            testRepository.deleteAllById(createdTestIds);
            createdTestIds.clear();
        }
        if (!createdUserIds.isEmpty()) {
            userRepository.deleteAllById(createdUserIds);
            createdUserIds.clear();
        }
    }

    @Test
    void startAttemptRecordsServerTimestampsAndEnforcesOwnership() throws Exception {
        mockMvc.perform(post("/api/aptitude/tests/" + primaryTest.getTestId() + "/attempts"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/aptitude/tests/9999999/attempts")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value(containsString("not found")));

        MvcResult startRes = mockMvc.perform(post("/api/aptitude/tests/" + primaryTest.getTestId() + "/attempts")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.attemptId", not(emptyOrNullString())))
                .andExpect(jsonPath("$.testId").value(primaryTest.getTestId()))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.durationMinutes").value(20))
                .andExpect(jsonPath("$.startedAt", notNullValue()))
                .andExpect(jsonPath("$.expiresAt", notNullValue()))
                .andExpect(jsonPath("$.remainingSeconds", greaterThan(1100)))
                .andExpect(jsonPath("$.questions", hasSize(3)))
                .andReturn();

        JsonNode startJson = objectMapper.readTree(startRes.getResponse().getContentAsString());
        String attemptId = startJson.get("attemptId").asText();
        createdAttemptIds.add(attemptId);

        mockMvc.perform(get("/api/aptitude/attempts/" + attemptId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptId").value(attemptId))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mockMvc.perform(get("/api/aptitude/attempts/" + attemptId)
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/aptitude/attempts/nonexistent-attempt-id")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void preSubmissionEndpointsNeverExposeCorrectAnswersOrExplanations() throws Exception {
        MvcResult questionsRes = mockMvc.perform(get("/api/aptitude/tests/" + primaryTest.getTestId() + "/questions")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andReturn();

        String questionsBody = questionsRes.getResponse().getContentAsString();
        assertFalse(questionsBody.contains("correctAnswer"));
        assertFalse(questionsBody.contains("explanation"));
        assertFalse(questionsBody.contains("2 plus 2 equals 4"));

        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());
        MvcResult getAttemptRes = mockMvc.perform(get("/api/aptitude/attempts/" + attemptId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andReturn();

        String attemptBody = getAttemptRes.getResponse().getContentAsString();
        assertFalse(attemptBody.contains("correctAnswer"));
        assertFalse(attemptBody.contains("explanation"));
        assertFalse(attemptBody.contains("2 plus 2 equals 4"));
    }

    @Test
    void partialSubmissionGradesUnansweredAsIncorrectAndReturnsFullReview() throws Exception {
        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());

        // Answer 2 of 3 correctly (using lowercase 'b' and 'c'), leave Q3 unanswered.
        Map<String, Object> payload = Map.of(
                "answers", Map.of(
                        primaryQuestions.get(0).getQuestionId().toString(), "b",
                        primaryQuestions.get(1).getQuestionId().toString(), "c"
                ),
                "timedOut", false
        );

        MvcResult submitRes = mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptId").value(attemptId))
                .andExpect(jsonPath("$.testId").value(primaryTest.getTestId()))
                .andExpect(jsonPath("$.testTitle").value(primaryTest.getTitle()))
                .andExpect(jsonPath("$.category").value("Logical Reasoning"))
                .andExpect(jsonPath("$.totalQuestions").value(3))
                .andExpect(jsonPath("$.answeredQuestions").value(2))
                .andExpect(jsonPath("$.correctAnswers").value(2))
                .andExpect(jsonPath("$.score").value(66.67))
                .andExpect(jsonPath("$.timedOut").value(false))
                .andExpect(jsonPath("$.questionBreakdown", hasSize(3)))
                .andExpect(jsonPath("$.questionBreakdown[0].questionId").value(primaryQuestions.get(0).getQuestionId()))
                .andExpect(jsonPath("$.questionBreakdown[0].selectedAnswer").value("B"))
                .andExpect(jsonPath("$.questionBreakdown[0].correctAnswer").value("B"))
                .andExpect(jsonPath("$.questionBreakdown[0].isCorrect").value(true))
                .andExpect(jsonPath("$.questionBreakdown[0].explanation").value("2 plus 2 equals 4."))
                .andExpect(jsonPath("$.questionBreakdown[2].selectedAnswer").value(nullValue()))
                .andExpect(jsonPath("$.questionBreakdown[2].correctAnswer").value("C"))
                .andExpect(jsonPath("$.questionBreakdown[2].isCorrect").value(false))
                .andExpect(jsonPath("$.questionBreakdown[2].explanation").value("Car is a vehicle, others are animals."))
                .andReturn();

        JsonNode submitJson = objectMapper.readTree(submitRes.getResponse().getContentAsString());
        createdResultIds.add(submitJson.get("resultId").asInt());

        AptitudeAttempt persistedAttempt = attemptRepository.findById(attemptId).orElseThrow();
        assertEquals(AptitudeAttempt.STATUS_COMPLETED, persistedAttempt.getStatus());
        assertFalse(persistedAttempt.getTimedOut());
    }

    @Test
    void testScopedSubmitSupportsAttemptLifecycleAndRejectsMismatchedTest() throws Exception {
        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());

        Map<String, Object> wrongTestPayload = Map.of(
                "attemptId", attemptId,
                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "B")
        );

        mockMvc.perform(post("/api/aptitude/tests/" + secondaryTest.getTestId() + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongTestPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("does not belong")));

        Map<String, Object> validPayload = Map.of(
                "attemptId", attemptId,
                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "B")
        );

        MvcResult res = mockMvc.perform(post("/api/aptitude/tests/" + primaryTest.getTestId() + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correctAnswers").value(1))
                .andExpect(jsonPath("$.score").value(33.33))
                .andReturn();

        createdResultIds.add(objectMapper.readTree(res.getResponse().getContentAsString()).get("resultId").asInt());
    }

    @Test
    void prematureTimeoutSubmissionBeforeExpiryIsRejectedWith400WithoutCompletingAttempt() throws Exception {
        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());

        // 1. Empty answer map with timedOut: true before expiresAt must be rejected with 400
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{},\"timedOut\":true}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("not expired")));

        // 2. Non-empty answer map with timedOut: true before expiresAt must also be rejected with 400
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "B"),
                                "timedOut", true
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("not expired")));

        // Attempt must remain IN_PROGRESS with zero result records
        assertTrue(resultRepository.findByAttemptAttemptId(attemptId).isEmpty());
        AptitudeAttempt stillActive = attemptRepository.findById(attemptId).orElseThrow();
        assertEquals(AptitudeAttempt.STATUS_IN_PROGRESS, stillActive.getStatus());
        assertFalse(stillActive.getTimedOut());

        // 3. Normal manual submission (timedOut: false) on the same attempt before expiry still succeeds
        MvcResult manualRes = mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "B"),
                                "timedOut", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timedOut").value(false))
                .andExpect(jsonPath("$.correctAnswers").value(1))
                .andReturn();

        createdResultIds.add(objectMapper.readTree(manualRes.getResponse().getContentAsString()).get("resultId").asInt());
    }

    @Test
    void zeroAnswerTimeoutSubmissionSucceedsWithinGraceWindow() throws Exception {
        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());

        // Simulate client auto-submit arriving 4 seconds after expiresAt (safely within 10s grace).
        AptitudeAttempt attempt = attemptRepository.findById(attemptId).orElseThrow();
        attempt.setExpiresAt(LocalDateTime.now().minusSeconds(4));
        attemptRepository.save(attempt);

        Map<String, Object> payload = Map.of(
                "answers", Map.of(),
                "timedOut", true
        );

        MvcResult res = mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timedOut").value(true))
                .andExpect(jsonPath("$.answeredQuestions").value(0))
                .andExpect(jsonPath("$.correctAnswers").value(0))
                .andExpect(jsonPath("$.score").value(0))
                .andExpect(jsonPath("$.questionBreakdown", hasSize(3)))
                .andExpect(jsonPath("$.questionBreakdown[0].selectedAnswer").value(nullValue()))
                .andExpect(jsonPath("$.questionBreakdown[0].isCorrect").value(false))
                .andReturn();

        createdResultIds.add(objectMapper.readTree(res.getResponse().getContentAsString()).get("resultId").asInt());
    }

    @Test
    void emptyManualSubmissionAndInvalidAnswersAndCrossTestQuestionInjectionAreRejected() throws Exception {
        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());

        // 1. Empty manual submission rejected with 400; attempt stays IN_PROGRESS.
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{},\"timedOut\":false}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 2. Invalid option 'E' rejected with 400.
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "E")
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 3. Explicit null answer rejected with 400.
        Map<String, Object> nullValAnswers = new LinkedHashMap<>();
        nullValAnswers.put(primaryQuestions.get(0).getQuestionId().toString(), null);
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("answers", nullValAnswers))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 4. Cross-test question ID injection rejected with 400.
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(secondaryQuestions.get(0).getQuestionId().toString(), "A")
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("does not belong to this test")));

        assertTrue(resultRepository.findByAttemptAttemptId(attemptId).isEmpty());
        assertEquals(AptitudeAttempt.STATUS_IN_PROGRESS,
                attemptRepository.findById(attemptId).orElseThrow().getStatus());
    }

    @Test
    void duplicateSubmissionRejectedWith409AndExpiredAttemptRejectedWith410() throws Exception {
        // Duplicate check
        String completedAttemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());
        Map<String, Object> validPayload = Map.of(
                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "B")
        );

        MvcResult first = mockMvc.perform(post("/api/aptitude/attempts/" + completedAttemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validPayload)))
                .andExpect(status().isOk())
                .andReturn();
        createdResultIds.add(objectMapper.readTree(first.getResponse().getContentAsString()).get("resultId").asInt());

        mockMvc.perform(post("/api/aptitude/attempts/" + completedAttemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validPayload)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        // Expired manual submission (> expiresAt)
        String expiredManualAttemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());
        AptitudeAttempt expiredManual = attemptRepository.findById(expiredManualAttemptId).orElseThrow();
        expiredManual.setExpiresAt(LocalDateTime.now().minusSeconds(5));
        attemptRepository.save(expiredManual);

        mockMvc.perform(post("/api/aptitude/attempts/" + expiredManualAttemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validPayload)))
                .andExpect(status().isGone())
                .andExpect(jsonPath("$.status").value(410));

        assertEquals(AptitudeAttempt.STATUS_EXPIRED,
                attemptRepository.findById(expiredManualAttemptId).orElseThrow().getStatus());
        assertTrue(resultRepository.findByAttemptAttemptId(expiredManualAttemptId).isEmpty());

        // Expired timeout submission past grace window (> expiresAt + 10s)
        String expiredTimeoutAttemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());
        AptitudeAttempt expiredTimeout = attemptRepository.findById(expiredTimeoutAttemptId).orElseThrow();
        expiredTimeout.setExpiresAt(LocalDateTime.now().minusMinutes(2));
        attemptRepository.save(expiredTimeout);

        mockMvc.perform(post("/api/aptitude/attempts/" + expiredTimeoutAttemptId + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{},\"timedOut\":true}"))
                .andExpect(status().isGone())
                .andExpect(jsonPath("$.status").value(410));

        assertEquals(AptitudeAttempt.STATUS_EXPIRED,
                attemptRepository.findById(expiredTimeoutAttemptId).orElseThrow().getStatus());
    }

    @Test
    void crossStudentResultIsolationAndAttemptOwnershipAndStudentRoleAuthorization() throws Exception {
        String attemptOne = startAttemptAndTrack(tokenOne, primaryTest.getTestId());

        // Student two cannot submit student one's attempt
        mockMvc.perform(post("/api/aptitude/attempts/" + attemptOne + "/submit")
                        .header("Authorization", "Bearer " + tokenTwo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(primaryQuestions.get(0).getQuestionId().toString(), "B")
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        // Admin cannot start or submit student attempts, though admin can read GET endpoints
        mockMvc.perform(post("/api/aptitude/tests/" + primaryTest.getTestId() + "/attempts")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/aptitude/attempts/" + attemptOne + "/submit")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{},\"timedOut\":true}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/aptitude/tests")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // Student one submits attemptOne; Student two submits attemptTwo
        MvcResult r1 = mockMvc.perform(post("/api/aptitude/attempts/" + attemptOne + "/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(
                                        primaryQuestions.get(0).getQuestionId().toString(), "B",
                                        primaryQuestions.get(1).getQuestionId().toString(), "C",
                                        primaryQuestions.get(2).getQuestionId().toString(), "C"
                                )
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        createdResultIds.add(objectMapper.readTree(r1.getResponse().getContentAsString()).get("resultId").asInt());

        String attemptTwo = startAttemptAndTrack(tokenTwo, secondaryTest.getTestId());
        MvcResult r2 = mockMvc.perform(post("/api/aptitude/attempts/" + attemptTwo + "/submit")
                        .header("Authorization", "Bearer " + tokenTwo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "answers", Map.of(secondaryQuestions.get(0).getQuestionId().toString(), "A")
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        createdResultIds.add(objectMapper.readTree(r2.getResponse().getContentAsString()).get("resultId").asInt());

        // Student one sees only primaryTest result with category populated
        mockMvc.perform(get("/api/aptitude/results")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].attemptId").value(attemptOne))
                .andExpect(jsonPath("$[0].testId").value(primaryTest.getTestId()))
                .andExpect(jsonPath("$[0].testTitle").value(primaryTest.getTitle()))
                .andExpect(jsonPath("$[0].category").value("Logical Reasoning"))
                .andExpect(jsonPath("$[0].totalQuestions").value(3))
                .andExpect(jsonPath("$[0].correctAnswers").value(3))
                .andExpect(jsonPath("$[0].score").value(100.0));

        // Student two sees only secondaryTest result
        mockMvc.perform(get("/api/aptitude/results")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].attemptId").value(attemptTwo))
                .andExpect(jsonPath("$[0].category").value("Verbal Ability"));
    }

    @Test
    void simultaneousSubmissionsAllowExactlyOne200AndRejectOtherWith409() throws Exception {
        String attemptId = startAttemptAndTrack(tokenOne, primaryTest.getTestId());
        String payload = objectMapper.writeValueAsString(Map.of(
                "answers", Map.of(
                        primaryQuestions.get(0).getQuestionId().toString(), "B",
                        primaryQuestions.get(1).getQuestionId().toString(), "C",
                        primaryQuestions.get(2).getQuestionId().toString(), "C"
                )
        ));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Integer> submitTask = () -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                            .header("Authorization", "Bearer " + tokenOne)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };

        try {
            Future<Integer> f1 = pool.submit(submitTask);
            Future<Integer> f2 = pool.submit(submitTask);
            ready.await();
            start.countDown();

            int status1 = f1.get();
            int status2 = f2.get();
            List<Integer> sorted = List.of(status1, status2).stream().sorted().toList();
            assertEquals(List.of(200, 409), sorted);

            AptitudeTestResult result = resultRepository.findByAttemptAttemptId(attemptId).orElseThrow();
            createdResultIds.add(result.getResultId());
            assertEquals(1, resultRepository.findByUserOrderByCompletedAtDesc(studentOne).size());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void seededExpandedBankTestsAreOrderedAndPlayableEndToEnd() throws Exception {
        MvcResult testsRes = mockMvc.perform(get("/api/aptitude/tests")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode testsArray = objectMapper.readTree(testsRes.getResponse().getContentAsString());
        assertTrue(testsArray.isArray());

        Map<String, Integer> idByTitle = new LinkedHashMap<>();
        int prevId = 0;
        for (JsonNode item : testsArray) {
            int testId = item.get("testId").asInt();
            assertTrue(testId > prevId, "Tests should be ordered by testId ascending");
            prevId = testId;
            idByTitle.put(item.get("title").asText(), testId);
        }

        List<String> expectedNewTests = List.of(
                "Quantitative Aptitude — Intermediate & Advanced",
                "Logical Reasoning Practice Test",
                "Logical Reasoning — Analytical & Puzzles",
                "Verbal Ability Practice Test",
                "Verbal Ability — Comprehension & Para-Jumbles"
        );
        assertTrue(idByTitle.containsKey("Quantitative Aptitude Practice Test"));

        for (String title : expectedNewTests) {
            Integer seededTestId = idByTitle.get(title);
            assertNotNull(seededTestId, "Missing seeded test: " + title);

            // Difficulty-filtered preview returns a subset without leaking answers; attempt still loads all 20 questions
            mockMvc.perform(get("/api/aptitude/tests/" + seededTestId + "/questions")
                            .param("difficulty", "Hard")
                            .header("Authorization", "Bearer " + tokenOne))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(greaterThan(0))));

            MvcResult startRes = mockMvc.perform(post("/api/aptitude/tests/" + seededTestId + "/attempts")
                            .header("Authorization", "Bearer " + tokenOne))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.totalQuestions").value(20))
                    .andExpect(jsonPath("$.questions", hasSize(20)))
                    .andReturn();

            String startBody = startRes.getResponse().getContentAsString();
            JsonNode startJson = objectMapper.readTree(startBody);
            String attemptId = startJson.get("attemptId").asText();
            createdAttemptIds.add(attemptId);
            for (JsonNode qNode : startJson.get("questions")) {
                assertFalse(qNode.has("correctAnswer"));
                assertFalse(qNode.has("explanation"));
            }
            int firstQuestionId = startJson.get("questions").get(0).get("questionId").asInt();

            MvcResult submitRes = mockMvc.perform(post("/api/aptitude/attempts/" + attemptId + "/submit")
                            .header("Authorization", "Bearer " + tokenOne)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "answers", Map.of(Integer.toString(firstQuestionId), "A"),
                                    "timedOut", false
                            ))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalQuestions").value(20))
                    .andExpect(jsonPath("$.answeredQuestions").value(1))
                    .andExpect(jsonPath("$.questionBreakdown", hasSize(20)))
                    .andExpect(jsonPath("$.questionBreakdown[0].correctAnswer", anyOf(is("A"), is("B"), is("C"), is("D"))))
                    .andExpect(jsonPath("$.questionBreakdown[0].explanation", not(emptyOrNullString())))
                    .andReturn();

            createdResultIds.add(objectMapper.readTree(submitRes.getResponse().getContentAsString()).get("resultId").asInt());
        }
    }

    @Test
    void correctedQuestionsAndNonCyclicAnswerDistributionsPreservedInLiveDatabase() {
        AptitudeQuestion q147 = questionRepository.findById(147).orElseThrow();
        assertEquals(
                "Every candidate shortlisted for Round 2 solved at least two coding problems. Arjun solved fewer than two coding problems. What must be true?",
                q147.getQuestionText());
        assertEquals("A", q147.getCorrectAnswer());
        assertFalse(q147.getExplanation().isBlank());

        AptitudeQuestion q162 = questionRepository.findById(162).orElseThrow();
        assertEquals(
                "Improve the quoted phrase (\"did not went\") in the sentence: \"He did not went to the office yesterday due to heavy rain.\"",
                q162.getQuestionText());
        assertEquals("A", q162.getCorrectAnswer());
        assertFalse(q162.getExplanation().isBlank());

        AptitudeQuestion q174 = questionRepository.findById(174).orElseThrow();
        assertEquals(
                "Improve the quoted portion (\"to collaborate effectively\") for parallelism: \"The internship requires strong analytical thinking, clear communication, and to collaborate effectively.\"",
                q174.getQuestionText());
        assertEquals("B", q174.getCorrectAnswer());
        assertEquals("effective collaboration", q174.getOptionB());
        assertFalse(q174.getExplanation().isBlank());

        List<String> newTitles = List.of(
                "Quantitative Aptitude — Intermediate & Advanced",
                "Logical Reasoning Practice Test",
                "Logical Reasoning — Analytical & Puzzles",
                "Verbal Ability Practice Test",
                "Verbal Ability — Comprehension & Para-Jumbles"
        );
        Map<String, AptitudeTest> byTitle = new LinkedHashMap<>();
        for (AptitudeTest test : testRepository.findAllByOrderByTestIdAsc()) {
            byTitle.put(test.getTitle(), test);
        }

        for (String title : newTitles) {
            AptitudeTest test = byTitle.get(title);
            assertNotNull(test, "Missing seeded test: " + title);
            List<AptitudeQuestion> questions =
                    questionRepository.findByAptitudeTestTestIdOrderByQuestionIdAsc(test.getTestId());
            assertEquals(20, questions.size());

            StringBuilder seq = new StringBuilder();
            Map<String, Integer> counts = new LinkedHashMap<>();
            for (AptitudeQuestion q : questions) {
                assertFalse(q.getQuestionText().contains("<u>"));
                assertEquals(4, java.util.Set.of(
                        q.getOptionA().trim(),
                        q.getOptionB().trim(),
                        q.getOptionC().trim(),
                        q.getOptionD().trim()
                ).size());
                String ans = q.getCorrectAnswer();
                seq.append(ans);
                counts.merge(ans, 1, Integer::sum);
            }

            for (String letter : List.of("A", "B", "C", "D")) {
                assertEquals(5, counts.getOrDefault(letter, 0),
                        title + " expected 5 answers for " + letter);
            }
            for (int i = 0; i < seq.length() - 1; i++) {
                assertNotEquals(seq.charAt(i), seq.charAt(i + 1),
                        title + " has adjacent identical answers in " + seq);
            }
            java.util.Set<String> fourGrams = new java.util.HashSet<>();
            for (int i = 0; i <= seq.length() - 4; i++) {
                String gram = seq.substring(i, i + 4);
                assertTrue(fourGrams.add(gram),
                        title + " repeats 4-answer cycle '" + gram + "' in " + seq);
            }
        }
    }

    private String startAttemptAndTrack(String token, Integer testId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/aptitude/tests/" + testId + "/attempts")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andReturn();
        String attemptId = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("attemptId").asText();
        createdAttemptIds.add(attemptId);
        return attemptId;
    }

    private User createUser(String name, String email, String role) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("TestPass123!"));
        user.setRole(role);
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getUserId());
        return saved;
    }

    private AptitudeTest createTest(String title, String category, int durationMinutes, int totalQuestions) {
        AptitudeTest test = new AptitudeTest();
        test.setTitle(title);
        test.setDescription("Integration audit test");
        test.setCategory(category);
        test.setDurationMinutes(durationMinutes);
        test.setTotalQuestions(totalQuestions);
        AptitudeTest saved = testRepository.save(test);
        createdTestIds.add(saved.getTestId());
        return saved;
    }

    private AptitudeQuestion createQuestion(
            AptitudeTest test,
            String text,
            String a,
            String b,
            String c,
            String d,
            String correct,
            String explanation,
            String difficulty) {
        AptitudeQuestion q = new AptitudeQuestion();
        q.setAptitudeTest(test);
        q.setQuestionText(text);
        q.setOptionA(a);
        q.setOptionB(b);
        q.setOptionC(c);
        q.setOptionD(d);
        q.setCorrectAnswer(correct);
        q.setExplanation(explanation);
        q.setDifficulty(difficulty);
        AptitudeQuestion saved = questionRepository.save(q);
        createdQuestionIds.add(saved.getQuestionId());
        return saved;
    }
}
