package interview_platform.service;

import interview_platform.dto.AnalyticsOverviewResponse;
import interview_platform.dto.AnalyticsProjections.AptitudeResultSummaryView;
import interview_platform.dto.AnalyticsProjections.CodingQuestionSummaryView;
import interview_platform.dto.AnalyticsProjections.CodingSubmissionSummaryView;
import interview_platform.dto.AnalyticsProjections.InterviewSessionSummaryView;
import interview_platform.dto.AnalyticsProjections.ResumeAnalysisSummaryView;
import interview_platform.dto.AnalyticsProjections.ResumeSummaryView;
import interview_platform.entity.AptitudeTest;
import interview_platform.entity.User;
import interview_platform.repository.AptitudeTestRepository;
import interview_platform.repository.AptitudeTestResultRepository;
import interview_platform.repository.CodingQuestionRepository;
import interview_platform.repository.CodingSubmissionRepository;
import interview_platform.repository.InterviewSessionRepository;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    private static final ZoneId ZONE = ZoneId.of("UTC");
    private static final Clock FIXED_CLOCK =
            Clock.fixed(Instant.parse("2026-12-02T12:00:00Z"), ZONE);

    @Mock
    private UserService userService;
    @Mock
    private CodingQuestionRepository codingQuestionRepository;
    @Mock
    private CodingSubmissionRepository codingSubmissionRepository;
    @Mock
    private AptitudeTestRepository aptitudeTestRepository;
    @Mock
    private AptitudeTestResultRepository aptitudeTestResultRepository;
    @Mock
    private InterviewSessionRepository interviewSessionRepository;
    @Mock
    private ResumeRepository resumeRepository;
    @Mock
    private ResumeAnalysisRepository resumeAnalysisRepository;

    private AnalyticsService analyticsService;
    private User student;

    @BeforeEach
    void setUp() {
        analyticsService = new AnalyticsService(
                userService,
                codingQuestionRepository,
                codingSubmissionRepository,
                aptitudeTestRepository,
                aptitudeTestResultRepository,
                interviewSessionRepository,
                resumeRepository,
                resumeAnalysisRepository,
                FIXED_CLOCK);

        student = new User();
        student.setUserId(42);
        student.setEmail("student42@test.local");
        student.setName("Student 42");
        student.setRole("student");
    }

    @Test
    void rejectsUnsupportedPeriodWithIllegalArgumentException() {
        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> analyticsService.getOverview("student42@test.local", "yearly"));
        assertTrue(ex.getMessage().contains("Unsupported period"));
        verifyNoInteractions(codingSubmissionRepository);
    }

    @Test
    void handlesEmptyUserCleanlyWithNullScoresAndZeroCounts() {
        when(userService.getUserByEmail("student42@test.local")).thenReturn(Optional.of(student));
        when(codingQuestionRepository.findAllCatalogSummaries()).thenReturn(List.of(
                question(1, "Two Sum", "Easy", "Arrays")));
        when(codingSubmissionRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(aptitudeTestRepository.findAllByOrderByTestIdAsc()).thenReturn(List.of(
                aptitudeTest(10, "Quant 1", "Quantitative Aptitude")));
        when(aptitudeTestResultRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(interviewSessionRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(resumeRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(resumeAnalysisRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());

        AnalyticsOverviewResponse res = analyticsService.getOverview("student42@test.local", "week");

        assertEquals("week", res.getPeriod());
        assertEquals(7, res.getTrends().size());
        assertNull(res.getOverall().getOverallScore());
        assertEquals(0, res.getOverall().getScoredModulesCount());
        assertEquals(4, res.getOverall().getTotalModules());
        assertNull(res.getCoding().getAcceptanceRate());
        assertEquals(0, res.getCoding().getProblemsSolved());
        assertNull(res.getAptitude().getAverageScore());
        assertNull(res.getMockInterview().getAverageScore());
        assertNull(res.getResume().getLatestAtsScore());
        assertEquals(0, res.getActivityStreak().getCurrentStreakDays());
        assertEquals(0, res.getActivityStreak().getLongestStreakDays());
        assertEquals(0, res.getActivityStreak().getActiveDaysInPeriod());
        assertTrue(res.getRecentActivity().isEmpty());
        assertEquals(4, res.getRecommendations().size());
    }

    @Test
    void computesLegacyFallbacksDedupPendingExclusionStreaksAndPeriodsAccurately() {
        when(userService.getUserByEmail("student42@test.local")).thenReturn(Optional.of(student));

        when(codingQuestionRepository.findAllCatalogSummaries()).thenReturn(List.of(
                question(1, "Two Sum", "Easy", "Arrays"),
                question(2, "Valid Parentheses", "Medium", "Stack"),
                question(3, "Merge Intervals", "Hard", "Arrays")));

        // 4 submissions: 1 legacy empty/Accepted on Q1, 1 modern Accepted on Q1 (dup), 1 Wrong Answer on Q2, 1 Pending on Q3
        when(codingSubmissionRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of(
                codingSub(104, 3, "java", null, "Pending", null, LocalDateTime.of(2026, 12, 2, 10, 0)),
                codingSub(103, 1, "java", null, "Accepted", null, LocalDateTime.of(2026, 12, 1, 11, 0)),
                codingSub(102, 2, "python", null, "Wrong Answer", null, LocalDateTime.of(2026, 11, 30, 9, 0)),
                codingSub(101, 1, null, "java", "", "Accepted", LocalDateTime.of(2026, 11, 20, 14, 0))));

        when(aptitudeTestRepository.findAllByOrderByTestIdAsc()).thenReturn(List.of(
                aptitudeTest(10, "Quant", "Quantitative Aptitude"),
                aptitudeTest(11, "Verbal", "Verbal Ability")));

        // Completed aptitude result on Nov 29
        when(aptitudeTestResultRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of(
                aptResult(201, 10, "Quant", "Quantitative Aptitude", new BigDecimal("80.00"),
                        LocalDateTime.of(2026, 11, 29, 15, 0))));

        // Legacy completed interview (status IN_PROGRESS, completedAt null, overallScore 90.00) on Nov 28 + active in-progress
        when(interviewSessionRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of(
                interviewSession(302, "Technical", "Backend", "Medium", 5, 1, null, "IN_PROGRESS",
                        LocalDateTime.of(2026, 12, 2, 9, 0), null),
                interviewSession(301, "HR", "Backend", "Easy", 4, 4, new BigDecimal("90.00"), "IN_PROGRESS",
                        LocalDateTime.of(2026, 11, 28, 16, 0), null)));

        // Multiple resumes + analyses; latest ATS on Dec 02 (75.50), earlier higher score on Nov 21 (84.00)
        when(resumeRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of(
                resume(402, "v2.pdf", LocalDateTime.of(2026, 12, 2, 8, 0)),
                resume(401, "v1.pdf", LocalDateTime.of(2026, 11, 19, 10, 0))));
        when(resumeAnalysisRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of(
                resumeAnalysis(502, 402, "v2.pdf", "Java Developer", 75.50, LocalDateTime.of(2026, 12, 2, 8, 30)),
                resumeAnalysis(501, 401, "v1.pdf", "Software Developer", 84.00, LocalDateTime.of(2026, 11, 21, 12, 0))));

        AnalyticsOverviewResponse res = analyticsService.getOverview("student42@test.local", "all");

        // Coding: total=4, pending=1, evaluated=3, accepted=2 -> acceptanceRate=66.67, solved=1 (dedup Q1)
        assertEquals(4, res.getCoding().getTotalSubmissions());
        assertEquals(1, res.getCoding().getPendingSubmissions());
        assertEquals(3, res.getCoding().getEvaluatedSubmissions());
        assertEquals(2, res.getCoding().getAcceptedSubmissions());
        assertEquals(1, res.getCoding().getProblemsSolved());
        assertEquals(66.67, res.getCoding().getAcceptanceRate());

        // Mock interview: completed=1 (legacy row), inProgress=1, avg=90.00, latest=90.00
        assertEquals(2, res.getMockInterview().getTotalSessions());
        assertEquals(1, res.getMockInterview().getCompletedSessions());
        assertEquals(1, res.getMockInterview().getInProgressSessions());
        assertEquals(90.0, res.getMockInterview().getAverageScore());

        // Resume: latest=75.50, best=84.00
        assertEquals(2, res.getResume().getTotalResumes());
        assertEquals(2, res.getResume().getTotalAnalyses());
        assertEquals(75.5, res.getResume().getLatestAtsScore());
        assertEquals(84.0, res.getResume().getBestAtsScore());

        // Overall unweighted mean: (75.50 + 66.67 + 80.00 + 90.00) / 4 = 312.17 / 4 = 78.04
        assertEquals(4, res.getOverall().getScoredModulesCount());
        assertEquals(78.04, res.getOverall().getOverallScore());

        // Streak: Nov 19, 20, 21 (3 days), gap Nov 22-27, Nov 28, 29, 30, Dec 01, 02 (5 days consecutive ending today!)
        assertEquals(5, res.getActivityStreak().getCurrentStreakDays());
        assertEquals(5, res.getActivityStreak().getLongestStreakDays());
        assertEquals(8, res.getActivityStreak().getActiveDaysInPeriod());

        // All period starts from earliest activity date Nov 19 through Dec 02 = 14 days zero-filled
        assertEquals(LocalDate.of(2026, 11, 19), res.getPeriodStartDate());
        assertEquals(LocalDate.of(2026, 12, 2), res.getPeriodEndDate());
        assertEquals(14, res.getTrends().size());

        // Day Nov 30 had only Wrong Answer coding submission -> averageScore must remain null (not invented!)
        var nov30 = res.getTrends().stream()
                .filter(b -> b.getDate().equals(LocalDate.of(2026, 11, 30)))
                .findFirst().orElseThrow();
        assertEquals(1, nov30.getCodingSubmissions());
        assertNull(nov30.getAverageScore());
    }

    @Test
    void resetsCurrentStreakWhenGapExceedsYesterdayWhilePreservingLongestStreak() {
        when(userService.getUserByEmail("student42@test.local")).thenReturn(Optional.of(student));
        when(codingQuestionRepository.findAllCatalogSummaries()).thenReturn(List.of());
        when(codingSubmissionRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(aptitudeTestRepository.findAllByOrderByTestIdAsc()).thenReturn(List.of());
        // 3 consecutive days ending Nov 29 (today is Dec 02 -> gap of 3 days breaks current streak)
        when(aptitudeTestResultRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of(
                aptResult(3, 1, "Q3", "Quant", new BigDecimal("70.00"), LocalDateTime.of(2026, 11, 29, 10, 0)),
                aptResult(2, 1, "Q2", "Quant", new BigDecimal("80.00"), LocalDateTime.of(2026, 11, 28, 10, 0)),
                aptResult(1, 1, "Q1", "Quant", new BigDecimal("90.00"), LocalDateTime.of(2026, 11, 27, 10, 0))));
        when(interviewSessionRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(resumeRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());
        when(resumeAnalysisRepository.findAnalyticsSummariesByUserId(42)).thenReturn(List.of());

        AnalyticsOverviewResponse res = analyticsService.getOverview("student42@test.local", "month");

        assertEquals(0, res.getActivityStreak().getCurrentStreakDays());
        assertEquals(3, res.getActivityStreak().getLongestStreakDays());
        assertEquals(3, res.getActivityStreak().getActiveDaysInPeriod());
        assertEquals(30, res.getTrends().size());
    }

    private CodingQuestionSummaryView question(Integer id, String title, String diff, String cat) {
        return new CodingQuestionSummaryView() {
            public Integer getQuestionId() { return id; }
            public String getTitle() { return title; }
            public String getDifficulty() { return diff; }
            public String getEffectiveCategory() { return cat; }
        };
    }

    private CodingSubmissionSummaryView codingSub(
            Integer id, Integer qid, String lang, String legacyLang,
            String execStatus, String legacyStatus, LocalDateTime at) {
        return new CodingSubmissionSummaryView() {
            public Integer getSubmissionId() { return id; }
            public Integer getQuestionId() { return qid; }
            public String getProgrammingLanguage() { return lang; }
            public String getLegacyLanguage() { return legacyLang; }
            public String getExecutionStatus() { return execStatus; }
            public String getLegacyStatus() { return legacyStatus; }
            public LocalDateTime getSubmittedAt() { return at; }
        };
    }

    private AptitudeTest aptitudeTest(Integer id, String title, String cat) {
        AptitudeTest t = new AptitudeTest();
        t.setTestId(id);
        t.setTitle(title);
        t.setCategory(cat);
        t.setTotalQuestions(10);
        t.setDurationMinutes(15);
        return t;
    }

    private AptitudeResultSummaryView aptResult(
            Integer resultId, Integer testId, String title, String cat, BigDecimal score, LocalDateTime at) {
        return new AptitudeResultSummaryView() {
            public Integer getResultId() { return resultId; }
            public Integer getTestId() { return testId; }
            public String getTestTitle() { return title; }
            public String getCategory() { return cat; }
            public BigDecimal getScore() { return score; }
            public LocalDateTime getCompletedAt() { return at; }
        };
    }

    private InterviewSessionSummaryView interviewSession(
            Integer id, String cat, String role, String diff, Integer totalQ,
            Integer completedQ, BigDecimal score, String status, LocalDateTime start, LocalDateTime end) {
        return new InterviewSessionSummaryView() {
            public Integer getSessionId() { return id; }
            public String getInterviewCategory() { return cat; }
            public String getJobRole() { return role; }
            public String getDifficulty() { return diff; }
            public Integer getTotalQuestions() { return totalQ; }
            public Integer getCompletedQuestions() { return completedQ; }
            public BigDecimal getOverallScore() { return score; }
            public String getStatus() { return status; }
            public LocalDateTime getStartedAt() { return start; }
            public LocalDateTime getCompletedAt() { return end; }
        };
    }

    private ResumeSummaryView resume(Integer id, String name, LocalDateTime at) {
        return new ResumeSummaryView() {
            public Integer getResumeId() { return id; }
            public String getFileName() { return name; }
            public LocalDateTime getUploadedAt() { return at; }
        };
    }

    private ResumeAnalysisSummaryView resumeAnalysis(
            Integer id, Integer resumeId, String name, String role, Double score, LocalDateTime at) {
        return new ResumeAnalysisSummaryView() {
            public Integer getAnalysisId() { return id; }
            public Integer getResumeId() { return resumeId; }
            public String getFileName() { return name; }
            public String getSelectedRole() { return role; }
            public Double getAtsScore() { return score; }
            public LocalDateTime getAnalyzedAt() { return at; }
        };
    }
}
