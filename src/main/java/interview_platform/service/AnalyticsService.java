package interview_platform.service;

import interview_platform.dto.AnalyticsOverviewResponse;
import interview_platform.dto.AnalyticsOverviewResponse.ActivityStreak;
import interview_platform.dto.AnalyticsOverviewResponse.AptitudeCategoryStats;
import interview_platform.dto.AnalyticsOverviewResponse.AptitudeSummary;
import interview_platform.dto.AnalyticsOverviewResponse.CodingBreakdownItem;
import interview_platform.dto.AnalyticsOverviewResponse.CodingSummary;
import interview_platform.dto.AnalyticsOverviewResponse.MockInterviewSummary;
import interview_platform.dto.AnalyticsOverviewResponse.ModuleProgressItem;
import interview_platform.dto.AnalyticsOverviewResponse.OverallSummary;
import interview_platform.dto.AnalyticsOverviewResponse.RecentActivityItem;
import interview_platform.dto.AnalyticsOverviewResponse.RecommendationItem;
import interview_platform.dto.AnalyticsOverviewResponse.ResumeSummary;
import interview_platform.dto.AnalyticsOverviewResponse.TrendBucket;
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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NavigableSet;
import java.util.Set;
import java.util.TreeSet;

@Service
public class AnalyticsService {

    private static final int RECENT_ACTIVITY_LIMIT = 15;
    private static final int TOTAL_MODULES = 4;
    private static final List<String> DIFFICULTY_ORDER = List.of("Easy", "Medium", "Hard");
    private static final DateTimeFormatter TREND_LABEL_FORMATTER =
            DateTimeFormatter.ofPattern("MMM dd", Locale.ENGLISH);

    private final UserService userService;
    private final CodingQuestionRepository codingQuestionRepository;
    private final CodingSubmissionRepository codingSubmissionRepository;
    private final AptitudeTestRepository aptitudeTestRepository;
    private final AptitudeTestResultRepository aptitudeTestResultRepository;
    private final InterviewSessionRepository interviewSessionRepository;
    private final ResumeRepository resumeRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final Clock clock;

    @Autowired
    public AnalyticsService(
            UserService userService,
            CodingQuestionRepository codingQuestionRepository,
            CodingSubmissionRepository codingSubmissionRepository,
            AptitudeTestRepository aptitudeTestRepository,
            AptitudeTestResultRepository aptitudeTestResultRepository,
            InterviewSessionRepository interviewSessionRepository,
            ResumeRepository resumeRepository,
            ResumeAnalysisRepository resumeAnalysisRepository) {
        this(
                userService,
                codingQuestionRepository,
                codingSubmissionRepository,
                aptitudeTestRepository,
                aptitudeTestResultRepository,
                interviewSessionRepository,
                resumeRepository,
                resumeAnalysisRepository,
                Clock.systemDefaultZone());
    }

    public AnalyticsService(
            UserService userService,
            CodingQuestionRepository codingQuestionRepository,
            CodingSubmissionRepository codingSubmissionRepository,
            AptitudeTestRepository aptitudeTestRepository,
            AptitudeTestResultRepository aptitudeTestResultRepository,
            InterviewSessionRepository interviewSessionRepository,
            ResumeRepository resumeRepository,
            ResumeAnalysisRepository resumeAnalysisRepository,
            Clock clock) {
        this.userService = userService;
        this.codingQuestionRepository = codingQuestionRepository;
        this.codingSubmissionRepository = codingSubmissionRepository;
        this.aptitudeTestRepository = aptitudeTestRepository;
        this.aptitudeTestResultRepository = aptitudeTestResultRepository;
        this.interviewSessionRepository = interviewSessionRepository;
        this.resumeRepository = resumeRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.clock = clock;
    }

    /**
     * Builds a consolidated, read-only dashboard and performance overview strictly scoped
     * to the authenticated user.
     */
    @Transactional(readOnly = true)
    public AnalyticsOverviewResponse getOverview(String email, String rawPeriod) {
        String period = normalizePeriod(rawPeriod);

        User user = userService.getUserByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        Integer userId = user.getUserId();
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();

        List<CodingQuestionSummaryView> codingCatalog = codingQuestionRepository.findAllCatalogSummaries();
        List<CodingSubmissionSummaryView> codingSubmissions =
                codingSubmissionRepository.findAnalyticsSummariesByUserId(userId);
        List<AptitudeTest> aptitudeCatalog = aptitudeTestRepository.findAllByOrderByTestIdAsc();
        List<AptitudeResultSummaryView> aptitudeResults =
                aptitudeTestResultRepository.findAnalyticsSummariesByUserId(userId);
        List<InterviewSessionSummaryView> interviewSessions =
                interviewSessionRepository.findAnalyticsSummariesByUserId(userId);
        List<ResumeSummaryView> resumes = resumeRepository.findAnalyticsSummariesByUserId(userId);
        List<ResumeAnalysisSummaryView> resumeAnalyses =
                resumeAnalysisRepository.findAnalyticsSummariesByUserId(userId);

        Map<Integer, CodingQuestionSummaryView> questionById = new HashMap<>();
        for (CodingQuestionSummaryView q : codingCatalog) {
            questionById.put(q.getQuestionId(), q);
        }

        CodingComputation codingData = computeCoding(codingCatalog, questionById, codingSubmissions);
        AptitudeComputation aptitudeData = computeAptitude(aptitudeCatalog, aptitudeResults);
        InterviewComputation interviewData = computeInterviews(interviewSessions);
        ResumeComputation resumeData = computeResumes(resumes, resumeAnalyses);

        OverallSummary overall = computeOverall(
                resumeData.summary().getLatestAtsScore(),
                codingData.summary().getAcceptanceRate(),
                aptitudeData.summary().getAverageScore(),
                interviewData.summary().getAverageScore());

        List<ModuleProgressItem> moduleProgress = buildModuleProgress(
                resumeData.summary(),
                codingData.summary(),
                aptitudeData.summary(),
                interviewData.summary());

        NavigableSet<LocalDate> activityDates = collectActivityDates(
                codingSubmissions,
                aptitudeResults,
                interviewData.completedSessions(),
                resumes,
                resumeAnalyses);

        LocalDate periodStart = resolvePeriodStart(period, today, activityDates);
        ActivityStreak streak = computeStreak(activityDates, periodStart, today);

        List<TrendBucket> trends = buildTrends(
                periodStart,
                today,
                codingSubmissions,
                aptitudeResults,
                interviewData.completedSessions(),
                resumes,
                resumeAnalyses);

        List<RecentActivityItem> recentActivity = buildRecentActivity(
                questionById,
                codingSubmissions,
                aptitudeResults,
                interviewSessions,
                resumes,
                resumeAnalyses);

        List<RecommendationItem> recommendations = buildRecommendations(
                resumeData.summary(),
                codingData.summary(),
                aptitudeData.unattemptedCategories(),
                aptitudeData.summary(),
                interviewData.summary());

        AnalyticsOverviewResponse response = new AnalyticsOverviewResponse();
        response.setPeriod(period);
        response.setPeriodStartDate(periodStart);
        response.setPeriodEndDate(today);
        response.setTimezone(clock.getZone().getId());
        response.setGeneratedAt(now);
        response.setOverall(overall);
        response.setCoding(codingData.summary());
        response.setAptitude(aptitudeData.summary());
        response.setMockInterview(interviewData.summary());
        response.setResume(resumeData.summary());
        response.setActivityStreak(streak);
        response.setModuleProgress(moduleProgress);
        response.setAptitudeByCategory(aptitudeData.byCategory());
        response.setCodingByDifficulty(codingData.byDifficulty());
        response.setCodingByCategory(codingData.byCategory());
        response.setTrends(trends);
        response.setRecentActivity(recentActivity);
        response.setRecommendations(recommendations);
        response.setMethodologyNotes(List.of(
                "Overall performance averages only modules where you have scored activity.",
                "Coding solved count deduplicates repeated Accepted submissions per question.",
                "Pending coding submissions are excluded from coding acceptance rate, trends, and streaks.",
                "Aptitude metrics use completed results only (including legacy results without attempt IDs) and exclude incomplete attempts.",
                "Mock interview trends and streaks count completed sessions using completedAt (or startedAt for legacy completed rows)."));

        return response;
    }

    String normalizePeriod(String rawPeriod) {
        if (rawPeriod == null || rawPeriod.isBlank()) {
            return "month";
        }
        String normalized = rawPeriod.trim().toLowerCase(Locale.ROOT);
        return switch (normalized) {
            case "week", "month", "quarter", "all" -> normalized;
            default -> throw new IllegalArgumentException(
                    "Unsupported period '" + rawPeriod.trim() + "'. Allowed values are: week, month, quarter, all.");
        };
    }

    private CodingComputation computeCoding(
            List<CodingQuestionSummaryView> catalog,
            Map<Integer, CodingQuestionSummaryView> questionById,
            List<CodingSubmissionSummaryView> submissions) {

        long totalSubmissions = submissions.size();
        long pendingSubmissions = 0;
        long acceptedSubmissions = 0;
        Set<Integer> attemptedQuestionIds = new HashSet<>();
        Set<Integer> solvedQuestionIds = new HashSet<>();

        for (CodingSubmissionSummaryView sub : submissions) {
            String status = resolveCodingStatus(sub);
            if (isPendingStatus(status)) {
                pendingSubmissions++;
            } else {
                attemptedQuestionIds.add(sub.getQuestionId());
            }
            if ("Accepted".equalsIgnoreCase(status)) {
                acceptedSubmissions++;
                solvedQuestionIds.add(sub.getQuestionId());
            }
        }

        long evaluatedSubmissions = totalSubmissions - pendingSubmissions;
        Double acceptanceRate = evaluatedSubmissions > 0
                ? round2((acceptedSubmissions * 100.0) / evaluatedSubmissions)
                : null;

        CodingSummary summary = new CodingSummary();
        summary.setTotalSubmissions(totalSubmissions);
        summary.setEvaluatedSubmissions(evaluatedSubmissions);
        summary.setAcceptedSubmissions(acceptedSubmissions);
        summary.setProblemsSolved(solvedQuestionIds.size());
        summary.setTotalAvailableProblems(catalog.size());
        summary.setAcceptanceRate(acceptanceRate);
        summary.setPendingSubmissions(pendingSubmissions);

        Map<String, BreakdownAccumulator> difficultyMap = new LinkedHashMap<>();
        for (String diff : DIFFICULTY_ORDER) {
            difficultyMap.put(diff, new BreakdownAccumulator(diff));
        }
        Map<String, BreakdownAccumulator> categoryMap = new LinkedHashMap<>();

        for (CodingQuestionSummaryView q : catalog) {
            String difficulty = normalizeDisplayLabel(q.getDifficulty(), "Uncategorized");
            difficultyMap.computeIfAbsent(difficulty, BreakdownAccumulator::new)
                    .record(
                            attemptedQuestionIds.contains(q.getQuestionId()),
                            solvedQuestionIds.contains(q.getQuestionId()));

            String category = normalizeDisplayLabel(q.getEffectiveCategory(), "General");
            categoryMap.computeIfAbsent(category, BreakdownAccumulator::new)
                    .record(
                            attemptedQuestionIds.contains(q.getQuestionId()),
                            solvedQuestionIds.contains(q.getQuestionId()));
        }

        List<CodingBreakdownItem> byDifficulty = difficultyMap.values().stream()
                .filter(acc -> acc.totalAvailable > 0 || acc.attemptedQuestions > 0)
                .map(BreakdownAccumulator::toDto)
                .toList();

        List<CodingBreakdownItem> byCategory = categoryMap.values().stream()
                .sorted(Comparator.comparing(acc -> acc.label.toLowerCase(Locale.ROOT)))
                .map(BreakdownAccumulator::toDto)
                .toList();

        return new CodingComputation(summary, byDifficulty, byCategory);
    }

    private AptitudeComputation computeAptitude(
            List<AptitudeTest> catalog,
            List<AptitudeResultSummaryView> results) {

        Set<Integer> uniqueTestIds = new HashSet<>();
        Set<String> attemptedCategories = new HashSet<>();
        List<BigDecimal> allScores = new ArrayList<>();
        Map<String, ScoreAccumulator> categoryAccumulators = new LinkedHashMap<>();

        for (AptitudeTest test : catalog) {
            String cat = normalizeDisplayLabel(test.getCategory(), "General");
            categoryAccumulators.computeIfAbsent(cat, ScoreAccumulator::new);
        }

        for (AptitudeResultSummaryView res : results) {
            if (res.getTestId() != null) {
                uniqueTestIds.add(res.getTestId());
            }
            String category = normalizeDisplayLabel(res.getCategory(), "General");
            attemptedCategories.add(category);
            ScoreAccumulator acc = categoryAccumulators.computeIfAbsent(category, ScoreAccumulator::new);
            acc.recordAttempt(res.getScore());
            if (res.getScore() != null) {
                allScores.add(res.getScore());
            }
        }

        AptitudeSummary summary = new AptitudeSummary();
        summary.setTestsCompleted(results.size());
        summary.setUniqueTestsCompleted(uniqueTestIds.size());
        summary.setTotalAvailableTests(catalog.size());
        summary.setAverageScore(averageBigDecimals(allScores));
        summary.setBestScore(maxBigDecimals(allScores));

        List<AptitudeCategoryStats> byCategory = categoryAccumulators.values().stream()
                .map(ScoreAccumulator::toDto)
                .toList();

        List<String> unattemptedCategories = categoryAccumulators.keySet().stream()
                .filter(cat -> !attemptedCategories.contains(cat))
                .toList();

        return new AptitudeComputation(summary, byCategory, unattemptedCategories);
    }

    private InterviewComputation computeInterviews(List<InterviewSessionSummaryView> sessions) {
        List<CompletedInterviewRecord> completedList = new ArrayList<>();
        long inProgressCount = 0;

        for (InterviewSessionSummaryView session : sessions) {
            if (isSessionCompleted(session)) {
                LocalDateTime effectiveCompletedAt =
                        session.getCompletedAt() != null ? session.getCompletedAt() : session.getStartedAt();
                completedList.add(new CompletedInterviewRecord(session, effectiveCompletedAt));
            } else {
                inProgressCount++;
            }
        }

        completedList.sort(Comparator
                .comparing(CompletedInterviewRecord::effectiveCompletedAt,
                        Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(r -> r.session().getSessionId(), Comparator.reverseOrder()));

        List<BigDecimal> completedScores = new ArrayList<>();
        Double latestScore = null;
        for (CompletedInterviewRecord item : completedList) {
            BigDecimal score = item.session().getOverallScore();
            if (score != null) {
                completedScores.add(score);
                if (latestScore == null) {
                    latestScore = round2(score);
                }
            }
        }

        MockInterviewSummary summary = new MockInterviewSummary();
        summary.setTotalSessions(sessions.size());
        summary.setCompletedSessions(completedList.size());
        summary.setInProgressSessions(inProgressCount);
        summary.setAverageScore(averageBigDecimals(completedScores));
        summary.setLatestScore(latestScore);

        return new InterviewComputation(summary, completedList);
    }

    private ResumeComputation computeResumes(
            List<ResumeSummaryView> resumes,
            List<ResumeAnalysisSummaryView> analyses) {

        Double latestScore = null;
        LocalDateTime latestAnalyzedAt = null;
        Double bestScore = null;

        for (ResumeAnalysisSummaryView analysis : analyses) {
            Double rawScore = analysis.getAtsScore();
            if (rawScore != null && Double.isFinite(rawScore)) {
                double rounded = round2(rawScore);
                if (latestScore == null) {
                    latestScore = rounded;
                    latestAnalyzedAt = analysis.getAnalyzedAt();
                }
                if (bestScore == null || rounded > bestScore) {
                    bestScore = rounded;
                }
            } else if (latestAnalyzedAt == null && analysis.getAnalyzedAt() != null) {
                latestAnalyzedAt = analysis.getAnalyzedAt();
            }
        }

        ResumeSummary summary = new ResumeSummary();
        summary.setTotalResumes(resumes.size());
        summary.setTotalAnalyses(analyses.size());
        summary.setLatestAtsScore(latestScore);
        summary.setBestAtsScore(bestScore);
        summary.setLatestAnalyzedAt(latestAnalyzedAt);

        return new ResumeComputation(summary);
    }

    private OverallSummary computeOverall(
            Double resumeScore,
            Double codingScore,
            Double aptitudeScore,
            Double interviewScore) {

        List<Double> availableScores = new ArrayList<>();
        addIfPresent(availableScores, resumeScore);
        addIfPresent(availableScores, codingScore);
        addIfPresent(availableScores, aptitudeScore);
        addIfPresent(availableScores, interviewScore);

        OverallSummary overall = new OverallSummary();
        overall.setScoredModulesCount(availableScores.size());
        overall.setTotalModules(TOTAL_MODULES);
        overall.setOverallScore(availableScores.isEmpty() ? null : averageDoubles(availableScores));
        overall.setFormulaDescription(
                "Unweighted average of modules with scored data: Resume (latest ATS score), Coding (accepted / evaluated submissions × 100), Aptitude (average completed score), Mock Interview (average completed score).");
        overall.setDisclaimer(
                "Indicative practice summary derived from your PrepAI activity. This is not an official or objective assessment of ability.");
        return overall;
    }

    private List<ModuleProgressItem> buildModuleProgress(
            ResumeSummary resume,
            CodingSummary coding,
            AptitudeSummary aptitude,
            MockInterviewSummary interview) {

        List<ModuleProgressItem> items = new ArrayList<>();

        ModuleProgressItem resumeItem = new ModuleProgressItem();
        resumeItem.setModuleKey("resume");
        resumeItem.setLabel("Resume & ATS");
        resumeItem.setScore(resume.getLatestAtsScore());
        resumeItem.setMetricBasis("Latest ATS score across uploaded resumes");
        resumeItem.setCompletedCount(resume.getTotalAnalyses());
        resumeItem.setRoute("/resume");
        items.add(resumeItem);

        ModuleProgressItem codingItem = new ModuleProgressItem();
        codingItem.setModuleKey("coding");
        codingItem.setLabel("Coding Practice");
        codingItem.setScore(coding.getAcceptanceRate());
        codingItem.setMetricBasis("Evaluated coding submission acceptance rate");
        codingItem.setCompletedCount(coding.getProblemsSolved());
        codingItem.setRoute("/coding");
        items.add(codingItem);

        ModuleProgressItem aptitudeItem = new ModuleProgressItem();
        aptitudeItem.setModuleKey("aptitude");
        aptitudeItem.setLabel("Aptitude Tests");
        aptitudeItem.setScore(aptitude.getAverageScore());
        aptitudeItem.setMetricBasis("Average completed aptitude test score");
        aptitudeItem.setCompletedCount(aptitude.getTestsCompleted());
        aptitudeItem.setRoute("/aptitude");
        items.add(aptitudeItem);

        ModuleProgressItem interviewItem = new ModuleProgressItem();
        interviewItem.setModuleKey("mockInterview");
        interviewItem.setLabel("Mock Interviews");
        interviewItem.setScore(interview.getAverageScore());
        interviewItem.setMetricBasis("Average completed mock interview score");
        interviewItem.setCompletedCount(interview.getCompletedSessions());
        interviewItem.setRoute("/mock-interview");
        items.add(interviewItem);

        return items;
    }

    private NavigableSet<LocalDate> collectActivityDates(
            List<CodingSubmissionSummaryView> codingSubmissions,
            List<AptitudeResultSummaryView> aptitudeResults,
            List<CompletedInterviewRecord> completedInterviews,
            List<ResumeSummaryView> resumes,
            List<ResumeAnalysisSummaryView> resumeAnalyses) {

        NavigableSet<LocalDate> dates = new TreeSet<>();

        for (CodingSubmissionSummaryView sub : codingSubmissions) {
            if (!isPendingStatus(resolveCodingStatus(sub)) && sub.getSubmittedAt() != null) {
                dates.add(sub.getSubmittedAt().toLocalDate());
            }
        }
        for (AptitudeResultSummaryView res : aptitudeResults) {
            if (res.getCompletedAt() != null) {
                dates.add(res.getCompletedAt().toLocalDate());
            }
        }
        for (CompletedInterviewRecord interview : completedInterviews) {
            if (interview.effectiveCompletedAt() != null) {
                dates.add(interview.effectiveCompletedAt().toLocalDate());
            }
        }
        for (ResumeSummaryView resume : resumes) {
            if (resume.getUploadedAt() != null) {
                dates.add(resume.getUploadedAt().toLocalDate());
            }
        }
        for (ResumeAnalysisSummaryView analysis : resumeAnalyses) {
            if (analysis.getAnalyzedAt() != null) {
                dates.add(analysis.getAnalyzedAt().toLocalDate());
            }
        }

        return dates;
    }

    private LocalDate resolvePeriodStart(
            String period,
            LocalDate today,
            NavigableSet<LocalDate> activityDates) {

        return switch (period) {
            case "week" -> today.minusDays(6);
            case "month" -> today.minusDays(29);
            case "quarter" -> today.minusDays(89);
            case "all" -> {
                if (activityDates.isEmpty()) {
                    yield today;
                }
                LocalDate earliest = activityDates.first();
                yield earliest.isAfter(today) ? today : earliest;
            }
            default -> today.minusDays(29);
        };
    }

    private ActivityStreak computeStreak(
            NavigableSet<LocalDate> activityDates,
            LocalDate periodStart,
            LocalDate today) {

        ActivityStreak streak = new ActivityStreak();
        if (activityDates.isEmpty()) {
            streak.setCurrentStreakDays(0);
            streak.setLongestStreakDays(0);
            streak.setActiveDaysInPeriod(0);
            return streak;
        }

        int longest = 0;
        int running = 0;
        LocalDate prev = null;
        int activeInPeriod = 0;

        for (LocalDate date : activityDates) {
            if (!date.isBefore(periodStart) && !date.isAfter(today)) {
                activeInPeriod++;
            }
            if (date.isAfter(today)) {
                continue;
            }
            if (prev != null && date.equals(prev.plusDays(1))) {
                running++;
            } else {
                running = 1;
            }
            if (running > longest) {
                longest = running;
            }
            prev = date;
        }

        int current = 0;
        LocalDate cursor = activityDates.floor(today);
        if (cursor != null && (cursor.equals(today) || cursor.equals(today.minusDays(1)))) {
            current = 1;
            while (activityDates.contains(cursor.minusDays(1))) {
                cursor = cursor.minusDays(1);
                current++;
            }
        }

        streak.setCurrentStreakDays(current);
        streak.setLongestStreakDays(longest);
        streak.setActiveDaysInPeriod(activeInPeriod);
        return streak;
    }

    private List<TrendBucket> buildTrends(
            LocalDate periodStart,
            LocalDate today,
            List<CodingSubmissionSummaryView> codingSubmissions,
            List<AptitudeResultSummaryView> aptitudeResults,
            List<CompletedInterviewRecord> completedInterviews,
            List<ResumeSummaryView> resumes,
            List<ResumeAnalysisSummaryView> resumeAnalyses) {

        Map<LocalDate, DailyTrendAccumulator> buckets = new LinkedHashMap<>();
        LocalDate cursor = periodStart;
        while (!cursor.isAfter(today)) {
            buckets.put(cursor, new DailyTrendAccumulator(cursor));
            cursor = cursor.plusDays(1);
        }

        for (CodingSubmissionSummaryView sub : codingSubmissions) {
            if (sub.getSubmittedAt() != null && !isPendingStatus(resolveCodingStatus(sub))) {
                DailyTrendAccumulator acc = buckets.get(sub.getSubmittedAt().toLocalDate());
                if (acc != null) {
                    acc.codingSubmissions++;
                }
            }
        }

        for (AptitudeResultSummaryView res : aptitudeResults) {
            if (res.getCompletedAt() != null) {
                DailyTrendAccumulator acc = buckets.get(res.getCompletedAt().toLocalDate());
                if (acc != null) {
                    acc.aptitudeTests++;
                    if (res.getScore() != null) {
                        acc.scores.add(res.getScore().doubleValue());
                    }
                }
            }
        }

        for (CompletedInterviewRecord record : completedInterviews) {
            if (record.effectiveCompletedAt() != null) {
                DailyTrendAccumulator acc = buckets.get(record.effectiveCompletedAt().toLocalDate());
                if (acc != null) {
                    acc.mockInterviews++;
                    if (record.session().getOverallScore() != null) {
                        acc.scores.add(record.session().getOverallScore().doubleValue());
                    }
                }
            }
        }

        for (ResumeSummaryView resume : resumes) {
            if (resume.getUploadedAt() != null) {
                DailyTrendAccumulator acc = buckets.get(resume.getUploadedAt().toLocalDate());
                if (acc != null) {
                    acc.resumeEvents++;
                }
            }
        }

        for (ResumeAnalysisSummaryView analysis : resumeAnalyses) {
            if (analysis.getAnalyzedAt() != null) {
                DailyTrendAccumulator acc = buckets.get(analysis.getAnalyzedAt().toLocalDate());
                if (acc != null) {
                    acc.resumeEvents++;
                    if (analysis.getAtsScore() != null && Double.isFinite(analysis.getAtsScore())) {
                        acc.scores.add(analysis.getAtsScore());
                    }
                }
            }
        }

        return buckets.values().stream()
                .map(DailyTrendAccumulator::toDto)
                .toList();
    }

    private List<RecentActivityItem> buildRecentActivity(
            Map<Integer, CodingQuestionSummaryView> questionById,
            List<CodingSubmissionSummaryView> codingSubmissions,
            List<AptitudeResultSummaryView> aptitudeResults,
            List<InterviewSessionSummaryView> interviewSessions,
            List<ResumeSummaryView> resumes,
            List<ResumeAnalysisSummaryView> resumeAnalyses) {

        List<RecentActivityItem> events = new ArrayList<>();

        for (CodingSubmissionSummaryView sub : codingSubmissions) {
            if (sub.getSubmittedAt() == null) {
                continue;
            }
            CodingQuestionSummaryView question = questionById.get(sub.getQuestionId());
            String title = question != null && question.getTitle() != null && !question.getTitle().isBlank()
                    ? question.getTitle()
                    : "Coding Problem #" + sub.getQuestionId();
            String difficulty = question != null && question.getDifficulty() != null && !question.getDifficulty().isBlank()
                    ? question.getDifficulty()
                    : "Coding";
            String lang = firstNonBlank(sub.getProgrammingLanguage(), sub.getLegacyLanguage(), "Code");
            String status = resolveCodingStatus(sub);

            events.add(makeActivity(
                    "CODING",
                    title,
                    difficulty + " · " + lang,
                    status,
                    sub.getSubmittedAt(),
                    "/coding"));
        }

        for (AptitudeResultSummaryView res : aptitudeResults) {
            if (res.getCompletedAt() == null) {
                continue;
            }
            events.add(makeActivity(
                    "APTITUDE",
                    normalizeDisplayLabel(res.getTestTitle(), "Aptitude Assessment"),
                    normalizeDisplayLabel(res.getCategory(), "Aptitude"),
                    res.getScore() != null ? format2(res.getScore().doubleValue()) + "%" : "Completed",
                    res.getCompletedAt(),
                    "/aptitude"));
        }

        for (InterviewSessionSummaryView session : interviewSessions) {
            boolean completed = isSessionCompleted(session);
            LocalDateTime eventTime = completed
                    ? (session.getCompletedAt() != null ? session.getCompletedAt() : session.getStartedAt())
                    : session.getStartedAt();
            if (eventTime == null) {
                continue;
            }

            String role = normalizeDisplayLabel(session.getJobRole(), "Mock Interview");
            String category = normalizeDisplayLabel(session.getInterviewCategory(), "General");
            String statusOrScore = completed
                    ? (session.getOverallScore() != null
                            ? format2(session.getOverallScore().doubleValue()) + "/100"
                            : "Completed")
                    : "In Progress";
            String subtitle = completed
                    ? "Completed mock interview"
                    : "In-progress mock interview";

            events.add(makeActivity(
                    "MOCK_INTERVIEW",
                    role + " (" + category + ")",
                    subtitle,
                    statusOrScore,
                    eventTime,
                    "/mock-interview"));
        }

        for (ResumeSummaryView resume : resumes) {
            if (resume.getUploadedAt() == null) {
                continue;
            }
            events.add(makeActivity(
                    "RESUME_UPLOAD",
                    normalizeDisplayLabel(resume.getFileName(), "Resume PDF"),
                    "Uploaded PDF resume",
                    "Uploaded",
                    resume.getUploadedAt(),
                    "/resume"));
        }

        for (ResumeAnalysisSummaryView analysis : resumeAnalyses) {
            if (analysis.getAnalyzedAt() == null) {
                continue;
            }
            String subtitle = (analysis.getSelectedRole() != null && !analysis.getSelectedRole().isBlank())
                    ? "ATS Check · " + analysis.getSelectedRole().trim()
                    : "ATS Check · Custom JD";
            String scoreLabel = analysis.getAtsScore() != null && Double.isFinite(analysis.getAtsScore())
                    ? format2(analysis.getAtsScore()) + "/100"
                    : "Analyzed";

            events.add(makeActivity(
                    "RESUME_ANALYSIS",
                    normalizeDisplayLabel(analysis.getFileName(), "Resume PDF"),
                    subtitle,
                    scoreLabel,
                    analysis.getAnalyzedAt(),
                    "/resume"));
        }

        return events.stream()
                .sorted(Comparator
                        .comparing(RecentActivityItem::getTimestamp, Comparator.reverseOrder())
                        .thenComparing(RecentActivityItem::getModule)
                        .thenComparing(RecentActivityItem::getTitle))
                .limit(RECENT_ACTIVITY_LIMIT)
                .toList();
    }

    private List<RecommendationItem> buildRecommendations(
            ResumeSummary resume,
            CodingSummary coding,
            List<String> unattemptedCategories,
            AptitudeSummary aptitude,
            MockInterviewSummary interview) {

        List<RecommendationItem> items = new ArrayList<>();

        if (resume.getTotalResumes() == 0) {
            items.add(makeRecommendation(
                    "upload-resume",
                    "RESUME",
                    "Upload your PDF resume",
                    "Upload a PDF resume and run an ATS keyword check against a target role.",
                    "HIGH",
                    "/resume"));
        } else if (resume.getTotalAnalyses() == 0) {
            items.add(makeRecommendation(
                    "analyze-resume",
                    "RESUME",
                    "Run your first ATS analysis",
                    "Your PDF is uploaded—select a target role or paste a job description to see keyword gaps.",
                    "HIGH",
                    "/resume"));
        } else if (resume.getLatestAtsScore() != null && resume.getLatestAtsScore() < 75.0) {
            items.add(makeRecommendation(
                    "improve-resume",
                    "RESUME",
                    "Strengthen resume keyword coverage",
                    "Your latest ATS check scored " + format2(resume.getLatestAtsScore())
                            + "/100. Review missing role keywords and section recommendations.",
                    "MEDIUM",
                    "/resume"));
        }

        if (coding.getTotalSubmissions() == 0) {
            items.add(makeRecommendation(
                    "start-coding",
                    "CODING",
                    "Start coding practice",
                    "Solve your first programming problem to establish coding problem-solving metrics.",
                    "HIGH",
                    "/coding"));
        } else if (coding.getEvaluatedSubmissions() > 0
                && coding.getAcceptanceRate() != null
                && coding.getAcceptanceRate() < 60.0) {
            items.add(makeRecommendation(
                    "improve-coding-accuracy",
                    "CODING",
                    "Improve coding acceptance rate",
                    "Your evaluated submission acceptance rate is " + format2(coding.getAcceptanceRate())
                            + "%. Dry-run edge cases before final submission.",
                    "MEDIUM",
                    "/coding"));
        } else if (coding.getProblemsSolved() < coding.getTotalAvailableProblems()) {
            items.add(makeRecommendation(
                    "solve-more-coding",
                    "CODING",
                    "Solve more coding challenges",
                    "You have solved " + coding.getProblemsSolved() + " of "
                            + coding.getTotalAvailableProblems() + " available coding problems.",
                    "LOW",
                    "/coding"));
        }

        if (!unattemptedCategories.isEmpty()) {
            String preview = String.join(", ", unattemptedCategories.stream().limit(2).toList());
            items.add(makeRecommendation(
                    "aptitude-unattempted-categories",
                    "APTITUDE",
                    aptitude.getTestsCompleted() == 0
                            ? "Take your first aptitude assessment"
                            : "Explore unattempted aptitude categories",
                    "Try timed tests in: " + preview + ".",
                    aptitude.getTestsCompleted() == 0 ? "HIGH" : "MEDIUM",
                    "/aptitude"));
        }

        if (interview.getCompletedSessions() == 0) {
            items.add(makeRecommendation(
                    "complete-mock-interview",
                    "MOCK_INTERVIEW",
                    interview.getInProgressSessions() > 0
                            ? "Finish your in-progress mock interview"
                            : "Complete an AI mock interview",
                    interview.getInProgressSessions() > 0
                            ? "Complete your active mock interview session to receive an overall score."
                            : "Practice technical or behavioral interview answers and review AI feedback.",
                    "HIGH",
                    "/mock-interview"));
        } else if (interview.getAverageScore() != null && interview.getAverageScore() < 75.0) {
            items.add(makeRecommendation(
                    "practice-mock-interview",
                    "MOCK_INTERVIEW",
                    "Practice another mock interview",
                    "Your completed mock interview average is " + format2(interview.getAverageScore())
                            + "/100. Practice structured answers to build consistency.",
                    "MEDIUM",
                    "/mock-interview"));
        }

        return items;
    }

    private boolean isSessionCompleted(InterviewSessionSummaryView session) {
        if ("COMPLETED".equalsIgnoreCase(session.getStatus()) || session.getCompletedAt() != null) {
            return true;
        }
        return session.getOverallScore() != null
                && session.getTotalQuestions() != null
                && session.getTotalQuestions() > 0
                && session.getCompletedQuestions() != null
                && session.getCompletedQuestions() >= session.getTotalQuestions();
    }

    private String resolveCodingStatus(CodingSubmissionSummaryView sub) {
        return firstNonBlank(sub.getExecutionStatus(), sub.getLegacyStatus(), "Pending");
    }

    private boolean isPendingStatus(String status) {
        return "Pending".equalsIgnoreCase(status);
    }

    private RecentActivityItem makeActivity(
            String module,
            String title,
            String subtitle,
            String statusOrScore,
            LocalDateTime timestamp,
            String route) {
        RecentActivityItem item = new RecentActivityItem();
        item.setModule(module);
        item.setTitle(title);
        item.setSubtitle(subtitle);
        item.setStatusOrScore(statusOrScore);
        item.setTimestamp(timestamp);
        item.setRoute(route);
        return item;
    }

    private RecommendationItem makeRecommendation(
            String key,
            String module,
            String title,
            String description,
            String priority,
            String route) {
        RecommendationItem item = new RecommendationItem();
        item.setKey(key);
        item.setModule(module);
        item.setTitle(title);
        item.setDescription(description);
        item.setPriority(priority);
        item.setRoute(route);
        return item;
    }

    private static String normalizeDisplayLabel(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim();
    }

    private static String firstNonBlank(String first, String second, String fallback) {
        if (first != null && !first.isBlank()) {
            return first.trim();
        }
        if (second != null && !second.isBlank()) {
            return second.trim();
        }
        return fallback;
    }

    private static void addIfPresent(List<Double> list, Double value) {
        if (value != null && Double.isFinite(value)) {
            list.add(value);
        }
    }

    private static Double averageBigDecimals(List<BigDecimal> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        BigDecimal sum = BigDecimal.ZERO;
        for (BigDecimal value : values) {
            sum = sum.add(value);
        }
        return sum.divide(BigDecimal.valueOf(values.size()), 2, RoundingMode.HALF_UP).doubleValue();
    }

    private static Double maxBigDecimals(List<BigDecimal> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        BigDecimal max = values.get(0);
        for (int i = 1; i < values.size(); i++) {
            if (values.get(i).compareTo(max) > 0) {
                max = values.get(i);
            }
        }
        return round2(max);
    }

    private static Double averageDoubles(List<Double> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        double sum = 0.0;
        for (Double value : values) {
            sum += value;
        }
        return round2(sum / values.size());
    }

    private static double round2(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private static double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private static String format2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private static final class BreakdownAccumulator {
        private final String label;
        private long totalAvailable;
        private long attemptedQuestions;
        private long solvedQuestions;

        private BreakdownAccumulator(String label) {
            this.label = label;
        }

        private void record(boolean attempted, boolean solved) {
            totalAvailable++;
            if (attempted) {
                attemptedQuestions++;
            }
            if (solved) {
                solvedQuestions++;
            }
        }

        private CodingBreakdownItem toDto() {
            CodingBreakdownItem dto = new CodingBreakdownItem();
            dto.setLabel(label);
            dto.setTotalAvailable(totalAvailable);
            dto.setAttemptedQuestions(attemptedQuestions);
            dto.setSolvedQuestions(solvedQuestions);
            return dto;
        }
    }

    private static final class ScoreAccumulator {
        private final String category;
        private long completedAttempts;
        private final List<BigDecimal> scores = new ArrayList<>();

        private ScoreAccumulator(String category) {
            this.category = category;
        }

        private void recordAttempt(BigDecimal score) {
            completedAttempts++;
            if (score != null) {
                scores.add(score);
            }
        }

        private AptitudeCategoryStats toDto() {
            AptitudeCategoryStats dto = new AptitudeCategoryStats();
            dto.setCategory(category);
            dto.setCompletedAttempts(completedAttempts);
            dto.setAverageScore(averageBigDecimals(scores));
            dto.setBestScore(maxBigDecimals(scores));
            return dto;
        }
    }

    private static final class DailyTrendAccumulator {
        private final LocalDate date;
        private long codingSubmissions;
        private long aptitudeTests;
        private long mockInterviews;
        private long resumeEvents;
        private final List<Double> scores = new ArrayList<>();

        private DailyTrendAccumulator(LocalDate date) {
            this.date = date;
        }

        private TrendBucket toDto() {
            TrendBucket dto = new TrendBucket();
            dto.setDate(date);
            dto.setLabel(TREND_LABEL_FORMATTER.format(date));
            dto.setCodingSubmissions(codingSubmissions);
            dto.setAptitudeTests(aptitudeTests);
            dto.setMockInterviews(mockInterviews);
            dto.setResumeEvents(resumeEvents);
            dto.setActivityCount(codingSubmissions + aptitudeTests + mockInterviews + resumeEvents);
            dto.setAverageScore(averageDoubles(scores));
            return dto;
        }
    }

    private record CompletedInterviewRecord(
            InterviewSessionSummaryView session,
            LocalDateTime effectiveCompletedAt) {
    }

    private record CodingComputation(
            CodingSummary summary,
            List<CodingBreakdownItem> byDifficulty,
            List<CodingBreakdownItem> byCategory) {
    }

    private record AptitudeComputation(
            AptitudeSummary summary,
            List<AptitudeCategoryStats> byCategory,
            List<String> unattemptedCategories) {
    }

    private record InterviewComputation(
            MockInterviewSummary summary,
            List<CompletedInterviewRecord> completedSessions) {
    }

    private record ResumeComputation(ResumeSummary summary) {
    }
}
