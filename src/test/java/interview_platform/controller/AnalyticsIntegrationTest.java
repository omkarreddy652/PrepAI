package interview_platform.controller;

import interview_platform.entity.AptitudeAttempt;
import interview_platform.entity.AptitudeTest;
import interview_platform.entity.AptitudeTestResult;
import interview_platform.entity.CodingQuestion;
import interview_platform.entity.CodingSubmission;
import interview_platform.entity.InterviewSession;
import interview_platform.entity.Resume;
import interview_platform.entity.ResumeAnalysis;
import interview_platform.entity.User;
import interview_platform.repository.AptitudeAttemptRepository;
import interview_platform.repository.AptitudeTestRepository;
import interview_platform.repository.AptitudeTestResultRepository;
import interview_platform.repository.CodingQuestionRepository;
import interview_platform.repository.CodingSubmissionRepository;
import interview_platform.repository.InterviewSessionRepository;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;
import interview_platform.repository.UserRepository;
import interview_platform.service.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class AnalyticsIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CodingQuestionRepository codingQuestionRepository;

    @Autowired
    private CodingSubmissionRepository codingSubmissionRepository;

    @Autowired
    private AptitudeTestRepository aptitudeTestRepository;

    @Autowired
    private AptitudeAttemptRepository aptitudeAttemptRepository;

    @Autowired
    private AptitudeTestResultRepository aptitudeTestResultRepository;

    @Autowired
    private InterviewSessionRepository interviewSessionRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private ResumeAnalysisRepository resumeAnalysisRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;

    private User userA;
    private User userB;
    private String tokenA;
    private String tokenB;

    private final List<Integer> createdSubmissionIds = new ArrayList<>();
    private final List<Integer> createdResultIds = new ArrayList<>();
    private final List<String> createdAttemptIds = new ArrayList<>();
    private final List<Integer> createdSessionIds = new ArrayList<>();
    private final List<Integer> createdAnalysisIds = new ArrayList<>();
    private final List<Integer> createdResumeIds = new ArrayList<>();
    private final List<Integer> createdUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        userA = createTempStudent("Analytics A", "analytics_a_" + suffix + "@test.local");
        userB = createTempStudent("Analytics B", "analytics_b_" + suffix + "@test.local");
        tokenA = jwtService.generateToken(userA.getEmail());
        tokenB = jwtService.generateToken(userB.getEmail());
    }

    @AfterEach
    void tearDown() {
        createdAnalysisIds.forEach(resumeAnalysisRepository::deleteById);
        createdResumeIds.forEach(resumeRepository::deleteById);
        createdSessionIds.forEach(interviewSessionRepository::deleteById);
        createdResultIds.forEach(aptitudeTestResultRepository::deleteById);
        createdAttemptIds.forEach(aptitudeAttemptRepository::deleteById);
        createdSubmissionIds.forEach(codingSubmissionRepository::deleteById);
        createdUserIds.forEach(userRepository::deleteById);
    }

    @Test
    void requiresAuthenticationAndRejectsUnsupportedPeriod() throws Exception {
        mockMvc.perform(get("/api/analytics/overview"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/analytics/overview")
                        .param("period", "invalid_period")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Unsupported period")));
    }

    @Test
    void returnsCleanZeroAndNullOverviewForEmptyUser() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/analytics/overview")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.period").value("month"))
                .andExpect(jsonPath("$.overall.overallScore").value(nullValue()))
                .andExpect(jsonPath("$.overall.scoredModulesCount").value(0))
                .andExpect(jsonPath("$.overall.totalModules").value(4))
                .andExpect(jsonPath("$.coding.totalSubmissions").value(0))
                .andExpect(jsonPath("$.coding.acceptanceRate").value(nullValue()))
                .andExpect(jsonPath("$.aptitude.testsCompleted").value(0))
                .andExpect(jsonPath("$.aptitude.averageScore").value(nullValue()))
                .andExpect(jsonPath("$.mockInterview.totalSessions").value(0))
                .andExpect(jsonPath("$.mockInterview.averageScore").value(nullValue()))
                .andExpect(jsonPath("$.resume.totalResumes").value(0))
                .andExpect(jsonPath("$.resume.latestAtsScore").value(nullValue()))
                .andExpect(jsonPath("$.activityStreak.currentStreakDays").value(0))
                .andExpect(jsonPath("$.trends", hasSize(30)))
                .andExpect(jsonPath("$.recentActivity", hasSize(0)))
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        assertTrue(json.path("recommendations").size() >= 3);
    }

    @Test
    void aggregatesAllModulesAccuratelyWithLegacyEdgeCasesAndStrictUserIsolation() throws Exception {
        List<CodingQuestion> questions = codingQuestionRepository.findAll();
        assertFalse(questions.isEmpty(), "Expected seeded coding questions");
        CodingQuestion q1 = questions.get(0);
        CodingQuestion q2 = questions.size() > 1 ? questions.get(1) : q1;

        List<AptitudeTest> tests = aptitudeTestRepository.findAllByOrderByTestIdAsc();
        assertFalse(tests.isEmpty(), "Expected seeded aptitude tests");
        AptitudeTest test1 = tests.get(0);

        LocalDate today = LocalDate.now();
        LocalDateTime now = today.atTime(10, 0);
        LocalDateTime yesterday = today.minusDays(1).atTime(14, 0);
        LocalDateTime twoDaysAgo = today.minusDays(2).atTime(16, 0);

        // User A coding submissions:
        // 1) Accepted on q1 (yesterday)
        saveCodingSubmission(userA, q1, "java", "Accepted", yesterday);
        // 2) Legacy empty execution_status with status='Accepted' on q1 (duplicate solved question, twoDaysAgo)
        insertLegacyCodingSubmission(userA.getUserId(), q1.getQuestionId(), "python", "", "Accepted", twoDaysAgo);
        // 3) Wrong Answer on q2 (today)
        saveCodingSubmission(userA, q2, "java", "Wrong Answer", now.plusMinutes(5));
        // 4) Pending submission (today) -> excluded from acceptance denominator and trends
        saveCodingSubmission(userA, q2, "java", "Pending", now.plusMinutes(6));

        // User A aptitude: 1 incomplete attempt (excluded), 1 legacy result with attempt_id=NULL
        saveAptitudeAttempt(userA, test1, AptitudeAttempt.STATUS_IN_PROGRESS, now.minusMinutes(30));
        saveAptitudeResult(userA, test1, null, new BigDecimal("85.00"), yesterday.plusHours(1));

        // User A mock interviews: 1 legacy completed row (status IN_PROGRESS, completedAt null, overallScore 80.00), 1 in-progress
        saveInterviewSession(userA, "Technical", "Java Developer", 5, 5, new BigDecimal("80.00"),
                "IN_PROGRESS", twoDaysAgo.plusHours(1), null);
        saveInterviewSession(userA, "HR", "Java Developer", 5, 1, null,
                "IN_PROGRESS", now.plusMinutes(10), null);

        // User A resumes + analyses across 2 owned resumes
        Resume rA1 = saveResume(userA, "userA_v1.pdf", twoDaysAgo.plusHours(2));
        Resume rA2 = saveResume(userA, "userA_v2.pdf", now);
        saveResumeAnalysis(rA1, "Java Developer", 72.0, twoDaysAgo.plusHours(3));
        saveResumeAnalysis(rA2, "Software Developer", 88.0, now.plusMinutes(15));

        // User B data (MUST NEVER appear in User A analytics!)
        saveCodingSubmission(userB, q1, "java", "Accepted", now);
        Resume rB = saveResume(userB, "SECRET_USER_B.pdf", now);
        saveResumeAnalysis(rB, "Python Developer", 99.0, now.plusMinutes(20));

        MvcResult mvcResult = mockMvc.perform(get("/api/analytics/overview")
                        .param("period", "week")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.period").value("week"))
                .andExpect(jsonPath("$.trends", hasSize(7)))
                // Coding: 4 total, 1 pending, 3 evaluated, 2 accepted => 66.67%, problemsSolved=1 (dedup q1)
                .andExpect(jsonPath("$.coding.totalSubmissions").value(4))
                .andExpect(jsonPath("$.coding.pendingSubmissions").value(1))
                .andExpect(jsonPath("$.coding.evaluatedSubmissions").value(3))
                .andExpect(jsonPath("$.coding.acceptedSubmissions").value(2))
                .andExpect(jsonPath("$.coding.problemsSolved").value(1))
                .andExpect(jsonPath("$.coding.acceptanceRate").value(66.67))
                // Aptitude: 1 completed legacy result, incomplete attempt excluded
                .andExpect(jsonPath("$.aptitude.testsCompleted").value(1))
                .andExpect(jsonPath("$.aptitude.uniqueTestsCompleted").value(1))
                .andExpect(jsonPath("$.aptitude.averageScore").value(85.0))
                .andExpect(jsonPath("$.aptitude.bestScore").value(85.0))
                // Mock interview: 2 total, 1 legacy completed, 1 in progress, avg=80.0
                .andExpect(jsonPath("$.mockInterview.totalSessions").value(2))
                .andExpect(jsonPath("$.mockInterview.completedSessions").value(1))
                .andExpect(jsonPath("$.mockInterview.inProgressSessions").value(1))
                .andExpect(jsonPath("$.mockInterview.averageScore").value(80.0))
                // Resume: 2 resumes, 2 analyses, latest=88.0, best=88.0
                .andExpect(jsonPath("$.resume.totalResumes").value(2))
                .andExpect(jsonPath("$.resume.totalAnalyses").value(2))
                .andExpect(jsonPath("$.resume.latestAtsScore").value(88.0))
                .andExpect(jsonPath("$.resume.bestAtsScore").value(88.0))
                // Overall: (88.0 + 66.67 + 85.0 + 80.0) / 4 = 319.67 / 4 = 79.92
                .andExpect(jsonPath("$.overall.scoredModulesCount").value(4))
                .andExpect(jsonPath("$.overall.overallScore").value(79.92))
                // Streak: twoDaysAgo, yesterday, today => 3 days
                .andExpect(jsonPath("$.activityStreak.currentStreakDays").value(3))
                .andExpect(jsonPath("$.activityStreak.longestStreakDays").value(3))
                .andExpect(jsonPath("$.activityStreak.activeDaysInPeriod").value(3))
                .andReturn();

        String body = mvcResult.getResponse().getContentAsString();
        assertFalse(body.contains("SECRET_USER_B.pdf"), "User B resume filename must never leak to User A");

        JsonNode root = objectMapper.readTree(body);
        JsonNode recent = root.path("recentActivity");
        assertTrue(recent.size() <= 15 && recent.size() >= 6);

        // Verify recent activity sorted strictly newest-first and contains zero User B leakage
        LocalDateTime previousTs = null;
        for (JsonNode item : recent) {
            LocalDateTime ts = LocalDateTime.parse(item.path("timestamp").asText());
            if (previousTs != null) {
                assertFalse(ts.isAfter(previousTs), "Recent activity must be sorted newest first");
            }
            previousTs = ts;
        }
    }

    private User createTempStudent(String name, String email) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("TestPass123!"));
        user.setRole("student");
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getUserId());
        return saved;
    }

    private void saveCodingSubmission(
            User user, CodingQuestion q, String lang, String execStatus, LocalDateTime at) {
        CodingSubmission s = new CodingSubmission();
        s.setUser(user);
        s.setCodingQuestion(q);
        s.setProgrammingLanguage(lang);
        s.setSourceCode("class Solution {}");
        s.setExecutionStatus(execStatus);
        s.setPassedTestCases("Accepted".equals(execStatus) ? 1 : 0);
        s.setTotalTestCases(1);
        s.setExecutionTime(0.01);
        s.setSubmittedAt(at);
        CodingSubmission saved = codingSubmissionRepository.save(s);
        createdSubmissionIds.add(saved.getSubmissionId());
    }

    private void insertLegacyCodingSubmission(
            Integer userId, Integer questionId, String legacyLang, String execStatus, String legacyStatus, LocalDateTime at) {
        jdbcTemplate.update(
                "INSERT INTO coding_submissions (question_id, user_id, programming_language, language, source_code, execution_status, status, passed_test_cases, total_test_cases, execution_time, submitted_at) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                questionId, userId, legacyLang, legacyLang, "print(1)", execStatus, legacyStatus, 1, 1, 0.01,
                Timestamp.valueOf(at));
        Integer insertedId = jdbcTemplate.queryForObject(
                "SELECT MAX(submission_id) FROM coding_submissions WHERE user_id = ?",
                Integer.class, userId);
        if (insertedId != null) {
            createdSubmissionIds.add(insertedId);
        }
    }

    private void saveAptitudeAttempt(User user, AptitudeTest test, String status, LocalDateTime start) {
        AptitudeAttempt attempt = new AptitudeAttempt();
        attempt.setAttemptId(UUID.randomUUID().toString());
        attempt.setUser(user);
        attempt.setAptitudeTest(test);
        attempt.setStatus(status);
        attempt.setStartedAt(start);
        attempt.setExpiresAt(start.plusMinutes(20));
        attempt.setTimedOut(false);
        AptitudeAttempt saved = aptitudeAttemptRepository.save(attempt);
        createdAttemptIds.add(saved.getAttemptId());
    }

    private void saveAptitudeResult(
            User user, AptitudeTest test, AptitudeAttempt attempt, BigDecimal score, LocalDateTime at) {
        AptitudeTestResult r = new AptitudeTestResult();
        r.setUser(user);
        r.setAptitudeTest(test);
        r.setAttempt(attempt);
        r.setTotalQuestions(10);
        r.setCorrectAnswers(8);
        r.setScore(score);
        r.setCompletedAt(at);
        AptitudeTestResult saved = aptitudeTestResultRepository.save(r);
        createdResultIds.add(saved.getResultId());
    }

    private void saveInterviewSession(
            User user, String cat, String role, int totalQ, int completedQ,
            BigDecimal score, String status, LocalDateTime startedAt, LocalDateTime completedAt) {
        InterviewSession s = new InterviewSession();
        s.setUser(user);
        s.setInterviewCategory(cat);
        s.setJobRole(role);
        s.setDifficulty("Medium");
        s.setDurationMinutes(15);
        s.setTotalQuestions(totalQ);
        s.setCompletedQuestions(completedQ);
        s.setOverallScore(score);
        s.setStatus(status);
        s.setStartedAt(startedAt);
        s.setCompletedAt(completedAt);
        InterviewSession saved = interviewSessionRepository.save(s);
        createdSessionIds.add(saved.getSessionId());
    }

    private Resume saveResume(User user, String fileName, LocalDateTime at) {
        Resume r = new Resume();
        r.setUser(user);
        r.setFileName(fileName);
        r.setFilePath("nonexistent_" + UUID.randomUUID() + ".pdf");
        r.setUploadedAt(at);
        Resume saved = resumeRepository.save(r);
        createdResumeIds.add(saved.getResumeId());
        return saved;
    }

    private void saveResumeAnalysis(Resume resume, String role, Double score, LocalDateTime at) {
        ResumeAnalysis a = new ResumeAnalysis();
        a.setResume(resume);
        a.setSelectedRole(role);
        a.setAtsScore(score);
        a.setSkillsFound("Java, SQL");
        a.setMissingSkills("Docker");
        a.setAnalyzedAt(at);
        ResumeAnalysis saved = resumeAnalysisRepository.save(a);
        createdAnalysisIds.add(saved.getAnalysisId());
    }
}
