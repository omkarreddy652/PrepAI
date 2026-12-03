package interview_platform.controller;

import interview_platform.entity.CodingSubmission;
import interview_platform.entity.CodingTestCase;
import interview_platform.entity.User;
import interview_platform.exception.Judge0Exception;
import interview_platform.repository.CodingSubmissionRepository;
import interview_platform.repository.CodingTestCaseRepository;
import interview_platform.repository.UserRepository;
import interview_platform.service.Judge0Service;
import interview_platform.service.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class CodingSubmissionIntegrationTest {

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
    private CodingSubmissionRepository submissionRepository;

    @Autowired
    private CodingTestCaseRepository testCaseRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private Judge0Service judge0Service;

    private MockMvc mockMvc;

    private User studentOne;
    private User studentTwo;
    private String tokenOne;
    private String tokenTwo;

    private final List<Integer> createdSubmissionIds = new ArrayList<>();
    private final List<Integer> createdUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        studentOne = createTempStudent("Coding Student One", "coding_s1_" + suffix + "@test.local");
        studentTwo = createTempStudent("Coding Student Two", "coding_s2_" + suffix + "@test.local");

        tokenOne = jwtService.generateToken(studentOne.getEmail());
        tokenTwo = jwtService.generateToken(studentTwo.getEmail());

        doCallRealMethod().when(judge0Service).getLanguageId(any());
    }

    @AfterEach
    void tearDown() {
        for (Integer submissionId : createdSubmissionIds) {
            submissionRepository.deleteById(submissionId);
        }
        createdSubmissionIds.clear();

        for (User user : List.of(studentOne, studentTwo)) {
            if (user != null && user.getUserId() != null) {
                List<CodingSubmission> leftover = submissionRepository.findByUserUserIdOrderBySubmittedAtDesc(user.getUserId());
                if (!leftover.isEmpty()) {
                    submissionRepository.deleteAll(leftover);
                }
            }
        }

        for (Integer userId : createdUserIds) {
            userRepository.deleteById(userId);
        }
        createdUserIds.clear();
    }

    private User createTempStudent(String name, String email) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("TempPass123!"));
        user.setRole("student");
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getUserId());
        return saved;
    }

    private JsonNode judge0Result(int statusId, String description, String stdout, String stderr, String compileOutput, String time) {
        return objectMapper.valueToTree(Map.of(
                "status", Map.of("id", statusId, "description", description),
                "stdout", stdout == null ? "" : stdout,
                "stderr", stderr == null ? "" : stderr,
                "compile_output", compileOutput == null ? "" : compileOutput,
                "time", time == null ? "0.010" : time
        ));
    }

    private int extractSubmissionId(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        int id = root.get("submissionId").asInt();
        createdSubmissionIds.add(id);
        return id;
    }

    @Test
    void validPythonSubmissionAcceptedOutsideDbTransactionAndScopedToStudent() throws Exception {
        List<CodingTestCase> allCases = testCaseRepository.findByCodingQuestionQuestionId(1);
        int totalCases = allCases.size();
        assertTrue(totalCases >= 5);

        AtomicBoolean transactionObservedDuringJudge0 = new AtomicBoolean(false);

        when(judge0Service.executeCode(anyString(), eq(100), anyString())).thenAnswer(invocation -> {
            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                transactionObservedDuringJudge0.set(true);
            }
            String stdin = invocation.getArgument(2);
            String[] parts = stdin.trim().split("\\s+");
            long sum = Long.parseLong(parts[0]) + Long.parseLong(parts[1]);
            return judge0Result(3, "Accepted", sum + "\n", null, null, "0.025");
        });

        double expectedTime = Math.round(totalCases * 0.025 * 10000.0) / 10000.0;

        MvcResult result = mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "a,b=map(int,input().split());print(a+b)"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionId").value(1))
                .andExpect(jsonPath("$.programmingLanguage").value("python"))
                .andExpect(jsonPath("$.executionStatus").value("Accepted"))
                .andExpect(jsonPath("$.passedTestCases").value(totalCases))
                .andExpect(jsonPath("$.totalTestCases").value(totalCases))
                .andExpect(jsonPath("$.executionTime").value(expectedTime))
                .andExpect(jsonPath("$.diagnostics").value("All " + totalCases + " test cases passed."))
                .andReturn();

        int subId = extractSubmissionId(result);
        assertFalse(transactionObservedDuringJudge0.get(), "DB transaction must not remain open during Judge0 execution");
        verify(judge0Service, times(totalCases)).executeCode(anyString(), eq(100), anyString());

        CodingSubmission persisted = submissionRepository.findById(subId).orElseThrow();
        assertEquals("Accepted", persisted.getExecutionStatus());
        assertEquals(totalCases, persisted.getPassedTestCases());

        // Student A sees their submission; Student B cannot see Student A's submission
        mockMvc.perform(get("/api/coding/submissions")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].submissionId").value(subId));

        mockMvc.perform(get("/api/coding/submissions")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void validJavaSubmissionUsesLanguageId91AndAccepted() throws Exception {
        int totalCases = testCaseRepository.findByCodingQuestionQuestionId(1).size();

        when(judge0Service.executeCode(anyString(), eq(91), anyString())).thenAnswer(invocation -> {
            String stdin = invocation.getArgument(2);
            String[] parts = stdin.trim().split("\\s+");
            long sum = Long.parseLong(parts[0]) + Long.parseLong(parts[1]);
            return judge0Result(3, "Accepted", String.valueOf(sum), null, null, "0.100");
        });

        MvcResult result = mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Java",
                                "sourceCode", "class Main { public static void main(String[] a){} }"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.programmingLanguage").value("java"))
                .andExpect(jsonPath("$.executionStatus").value("Accepted"))
                .andExpect(jsonPath("$.passedTestCases").value(totalCases))
                .andReturn();

        extractSubmissionId(result);
        verify(judge0Service, times(totalCases)).executeCode(anyString(), eq(91), anyString());
    }

    @Test
    void wrongAnswerCountsPassedTestsWithoutLeakingHiddenOutputs() throws Exception {
        List<CodingTestCase> allCases = testCaseRepository.findByCodingQuestionQuestionId(1);
        int totalCases = allCases.size();
        CodingTestCase firstHidden = allCases.stream()
                .filter(tc -> Boolean.TRUE.equals(tc.getHidden()))
                .findFirst()
                .orElseThrow();

        when(judge0Service.executeCode(anyString(), eq(100), anyString())).thenAnswer(invocation -> {
            String stdin = invocation.getArgument(2);
            if (stdin.equals(firstHidden.getInput())) {
                return judge0Result(3, "Accepted", "999999", null, null, "0.010");
            }
            String[] parts = stdin.trim().split("\\s+");
            long sum = Long.parseLong(parts[0]) + Long.parseLong(parts[1]);
            return judge0Result(3, "Accepted", String.valueOf(sum), null, null, "0.010");
        });

        MvcResult result = mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "print(0)"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.executionStatus").value("Wrong Answer"))
                .andExpect(jsonPath("$.passedTestCases").value(totalCases - 1))
                .andExpect(jsonPath("$.totalTestCases").value(totalCases))
                .andExpect(jsonPath("$.diagnostics").value(
                        (totalCases - 1) + " of " + totalCases
                                + " test cases passed. Output did not match expected output on one or more test cases."))
                .andExpect(jsonPath("$.diagnostics", not(containsString(firstHidden.getInput().trim()))))
                .andReturn();

        extractSubmissionId(result);
    }

    @Test
    void compilationRuntimeAndTimeLimitStopEarlyAndIncludeSafeDiagnostics() throws Exception {
        // Compilation Error stops after 1 call
        when(judge0Service.executeCode(anyString(), eq(91), anyString()))
                .thenReturn(judge0Result(6, "Compilation Error", "", "", "Main.java:1: error: ';' expected", "0"));

        MvcResult compRes = mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Java",
                                "sourceCode", "class Main { invalid }"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.executionStatus").value("Compilation Error"))
                .andExpect(jsonPath("$.diagnostics", containsString("';' expected")))
                .andReturn();
        extractSubmissionId(compRes);
        verify(judge0Service, times(1)).executeCode(anyString(), eq(91), anyString());

        reset(judge0Service);
        doCallRealMethod().when(judge0Service).getLanguageId(any());

        // Runtime Error stops after 1 call
        when(judge0Service.executeCode(anyString(), eq(100), anyString()))
                .thenReturn(judge0Result(11, "Runtime Error (NZEC)", "", "ZeroDivisionError: division by zero", "", "0.01"));

        MvcResult rtRes = mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "print(1/0)"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.executionStatus").value("Runtime Error"))
                .andExpect(jsonPath("$.diagnostics", containsString("ZeroDivisionError")))
                .andReturn();
        extractSubmissionId(rtRes);
        verify(judge0Service, times(1)).executeCode(anyString(), eq(100), anyString());

        reset(judge0Service);
        doCallRealMethod().when(judge0Service).getLanguageId(any());

        // Time Limit Exceeded stops after 1 call
        when(judge0Service.executeCode(anyString(), eq(100), anyString()))
                .thenReturn(judge0Result(5, "Time Limit Exceeded", "", "", "", "5.00"));

        MvcResult tleRes = mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "while True: pass"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.executionStatus").value("Time Limit Exceeded"))
                .andReturn();
        extractSubmissionId(tleRes);
        verify(judge0Service, times(1)).executeCode(anyString(), eq(100), anyString());
    }

    @Test
    void judge0UpstreamFailuresReturnNon200AndDoNotLeaveSubmissionPending() throws Exception {
        when(judge0Service.executeCode(anyString(), eq(100), anyString()))
                .thenThrow(new Judge0Exception(HttpStatus.TOO_MANY_REQUESTS, "Rate limited by Judge0"));

        mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "print(1)"
                        ))))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));

        List<CodingSubmission> subs = submissionRepository.findByUserUserIdOrderBySubmittedAtDesc(studentOne.getUserId());
        assertEquals(1, subs.size());
        assertEquals("Execution Error", subs.get(0).getExecutionStatus());
        assertNotEquals("Pending", subs.get(0).getExecutionStatus());

        when(judge0Service.executeCode(anyString(), eq(100), anyString()))
                .thenThrow(new Judge0Exception(HttpStatus.GATEWAY_TIMEOUT, "Timed out waiting for Judge0"));

        mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "print(2)"
                        ))))
                .andExpect(status().isGatewayTimeout())
                .andExpect(jsonPath("$.status").value(504));
    }

    @Test
    void requestValidationRejectsBlankOversizedAndUnsupportedInputs() throws Exception {
        // Blank source code
        mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "   "
                        ))))
                .andExpect(status().isBadRequest());

        // > 50,000 chars source code
        String oversized = "x".repeat(50001);
        mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", oversized
                        ))))
                .andExpect(status().isBadRequest());

        // Unsupported language
        mockMvc.perform(post("/api/coding/questions/1/submit")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Ruby",
                                "sourceCode", "puts 1"
                        ))))
                .andExpect(status().isBadRequest());

        verify(judge0Service, never()).executeCode(anyString(), anyInt(), anyString());
    }

    @Test
    void runCodeExecutesOnlyVisibleCasesOrCustomInputWithoutPersistingSubmissions() throws Exception {
        List<CodingTestCase> allCases = testCaseRepository.findByCodingQuestionQuestionId(1);
        List<CodingTestCase> hiddenCases = allCases.stream()
                .filter(tc -> Boolean.TRUE.equals(tc.getHidden()))
                .toList();
        List<CodingTestCase> visibleCases = allCases.stream()
                .filter(tc -> !Boolean.TRUE.equals(tc.getHidden()))
                .toList();
        assertEquals(2, visibleCases.size());
        assertTrue(hiddenCases.size() >= 5);

        when(judge0Service.executeCode(anyString(), eq(100), anyString())).thenAnswer(invocation -> {
            String stdin = invocation.getArgument(2);
            String[] parts = stdin.trim().split("\\s+");
            long sum = Long.parseLong(parts[0]) + Long.parseLong(parts[1]);
            return judge0Result(3, "Accepted", String.valueOf(sum), null, null, "0.015");
        });

        // Visible run
        mockMvc.perform(post("/api/coding/questions/1/run")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "print(sum(map(int,input().split())))"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionId").value(1))
                .andExpect(jsonPath("$.customInputUsed").value(false))
                .andExpect(jsonPath("$.executionStatus").value("Accepted"))
                .andExpect(jsonPath("$.passedTestCases").value(2))
                .andExpect(jsonPath("$.totalTestCases").value(2))
                .andExpect(jsonPath("$.testCaseResults", hasSize(2)));

        verify(judge0Service, times(2)).executeCode(anyString(), eq(100), anyString());
        for (CodingTestCase hidden : hiddenCases) {
            verify(judge0Service, never()).executeCode(anyString(), anyInt(), eq(hidden.getInput()));
        }

        // Custom input run
        mockMvc.perform(post("/api/coding/questions/1/run")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "programmingLanguage", "Python",
                                "sourceCode", "print(sum(map(int,input().split())))",
                                "customInput", "100 250"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customInputUsed").value(true))
                .andExpect(jsonPath("$.executionStatus").value("Accepted"))
                .andExpect(jsonPath("$.stdout").value("350"))
                .andExpect(jsonPath("$.testCaseResults", hasSize(0)));

        // Zero submissions created for Student One
        assertTrue(submissionRepository.findByUserUserIdOrderBySubmittedAtDesc(studentOne.getUserId()).isEmpty());
    }

    @Test
    void existingCodingEndpointsLegacyQuestionAndLegacySubmissionRowWorkSafely() throws Exception {
        // Legacy question #1 maps topic -> category and constraints_text -> constraints
        mockMvc.perform(get("/api/coding/questions/1")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Sum of Two Numbers"))
                .andExpect(jsonPath("$.category").value("Basic Programming"))
                .andExpect(jsonPath("$.constraints", not(emptyOrNullString())));

        mockMvc.perform(get("/api/coding/questions/category/Basic Programming")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$[0].questionId").value(1));

        // Only 2 visible test cases exposed
        mockMvc.perform(get("/api/coding/questions/1/test-cases")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        // Legacy submission row #1 belongs to user_id=1; verify read-only response mapping preserves Python/Accepted
        User legacyUser = userRepository.findById(1).orElse(null);
        if (legacyUser != null) {
            String legacyToken = jwtService.generateToken(legacyUser.getEmail());
            mockMvc.perform(get("/api/coding/submissions")
                            .header("Authorization", "Bearer " + legacyToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[?(@.submissionId == 1)].programmingLanguage").value(org.hamcrest.Matchers.contains("Python")))
                    .andExpect(jsonPath("$[?(@.submissionId == 1)].executionStatus").value(org.hamcrest.Matchers.contains("Accepted")));
        }

        // Unauthenticated coding endpoints reject with 401
        mockMvc.perform(get("/api/coding/questions")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/coding/questions/1/run")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void seededQuestionBankFiltersAndHiddenTestCaseProtectionWorkAcrossAllQuestions() throws Exception {
        MvcResult allResult = mockMvc.perform(get("/api/coding/questions")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(15)))
                .andReturn();

        JsonNode allQuestions = objectMapper.readTree(allResult.getResponse().getContentAsString());
        for (JsonNode q : allQuestions) {
            int qid = q.get("questionId").asInt();
            assertFalse(q.get("title").asString("").isBlank());
            assertFalse(q.get("category").asString("").isBlank());
            assertFalse(q.get("constraints").asString("").isBlank());

            List<Integer> hiddenIds = testCaseRepository.findByCodingQuestionQuestionId(qid).stream()
                    .filter(tc -> Boolean.TRUE.equals(tc.getHidden()))
                    .map(CodingTestCase::getTestCaseId)
                    .toList();
            assertTrue(hiddenIds.size() >= 5);

            MvcResult tcResult = mockMvc.perform(get("/api/coding/questions/" + qid + "/test-cases")
                            .header("Authorization", "Bearer " + tokenOne))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(2)))
                    .andReturn();

            JsonNode visiblePayload = objectMapper.readTree(tcResult.getResponse().getContentAsString());
            for (JsonNode item : visiblePayload) {
                int returnedId = item.get("testCaseId").asInt();
                assertFalse(hiddenIds.contains(returnedId), "Hidden test case leaked via API");
            }
        }

        mockMvc.perform(get("/api/coding/questions/difficulty/Easy")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        mockMvc.perform(get("/api/coding/questions/difficulty/Medium")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        mockMvc.perform(get("/api/coding/questions/difficulty/Hard")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        mockMvc.perform(get("/api/coding/questions/category/Arrays")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        mockMvc.perform(get("/api/coding/questions/category/Graphs")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Shortest Path in an Unweighted Graph"));
    }
}
