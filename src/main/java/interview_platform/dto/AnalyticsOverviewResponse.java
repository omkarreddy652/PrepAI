package interview_platform.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class AnalyticsOverviewResponse {

    private String period;
    private LocalDate periodStartDate;
    private LocalDate periodEndDate;
    private String timezone;
    private LocalDateTime generatedAt;
    private OverallSummary overall;
    private CodingSummary coding;
    private AptitudeSummary aptitude;
    private MockInterviewSummary mockInterview;
    private ResumeSummary resume;
    private ActivityStreak activityStreak;
    private List<ModuleProgressItem> moduleProgress;
    private List<AptitudeCategoryStats> aptitudeByCategory;
    private List<CodingBreakdownItem> codingByDifficulty;
    private List<CodingBreakdownItem> codingByCategory;
    private List<TrendBucket> trends;
    private List<RecentActivityItem> recentActivity;
    private List<RecommendationItem> recommendations;
    private List<String> methodologyNotes;

    public String getPeriod() {
        return period;
    }

    public void setPeriod(String period) {
        this.period = period;
    }

    public LocalDate getPeriodStartDate() {
        return periodStartDate;
    }

    public void setPeriodStartDate(LocalDate periodStartDate) {
        this.periodStartDate = periodStartDate;
    }

    public LocalDate getPeriodEndDate() {
        return periodEndDate;
    }

    public void setPeriodEndDate(LocalDate periodEndDate) {
        this.periodEndDate = periodEndDate;
    }

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }

    public LocalDateTime getGeneratedAt() {
        return generatedAt;
    }

    public void setGeneratedAt(LocalDateTime generatedAt) {
        this.generatedAt = generatedAt;
    }

    public OverallSummary getOverall() {
        return overall;
    }

    public void setOverall(OverallSummary overall) {
        this.overall = overall;
    }

    public CodingSummary getCoding() {
        return coding;
    }

    public void setCoding(CodingSummary coding) {
        this.coding = coding;
    }

    public AptitudeSummary getAptitude() {
        return aptitude;
    }

    public void setAptitude(AptitudeSummary aptitude) {
        this.aptitude = aptitude;
    }

    public MockInterviewSummary getMockInterview() {
        return mockInterview;
    }

    public void setMockInterview(MockInterviewSummary mockInterview) {
        this.mockInterview = mockInterview;
    }

    public ResumeSummary getResume() {
        return resume;
    }

    public void setResume(ResumeSummary resume) {
        this.resume = resume;
    }

    public ActivityStreak getActivityStreak() {
        return activityStreak;
    }

    public void setActivityStreak(ActivityStreak activityStreak) {
        this.activityStreak = activityStreak;
    }

    public List<ModuleProgressItem> getModuleProgress() {
        return moduleProgress;
    }

    public void setModuleProgress(List<ModuleProgressItem> moduleProgress) {
        this.moduleProgress = moduleProgress;
    }

    public List<AptitudeCategoryStats> getAptitudeByCategory() {
        return aptitudeByCategory;
    }

    public void setAptitudeByCategory(List<AptitudeCategoryStats> aptitudeByCategory) {
        this.aptitudeByCategory = aptitudeByCategory;
    }

    public List<CodingBreakdownItem> getCodingByDifficulty() {
        return codingByDifficulty;
    }

    public void setCodingByDifficulty(List<CodingBreakdownItem> codingByDifficulty) {
        this.codingByDifficulty = codingByDifficulty;
    }

    public List<CodingBreakdownItem> getCodingByCategory() {
        return codingByCategory;
    }

    public void setCodingByCategory(List<CodingBreakdownItem> codingByCategory) {
        this.codingByCategory = codingByCategory;
    }

    public List<TrendBucket> getTrends() {
        return trends;
    }

    public void setTrends(List<TrendBucket> trends) {
        this.trends = trends;
    }

    public List<RecentActivityItem> getRecentActivity() {
        return recentActivity;
    }

    public void setRecentActivity(List<RecentActivityItem> recentActivity) {
        this.recentActivity = recentActivity;
    }

    public List<RecommendationItem> getRecommendations() {
        return recommendations;
    }

    public void setRecommendations(List<RecommendationItem> recommendations) {
        this.recommendations = recommendations;
    }

    public List<String> getMethodologyNotes() {
        return methodologyNotes;
    }

    public void setMethodologyNotes(List<String> methodologyNotes) {
        this.methodologyNotes = methodologyNotes;
    }

    public static class OverallSummary {
        private Double overallScore;
        private int scoredModulesCount;
        private int totalModules = 4;
        private String formulaDescription;
        private String disclaimer;

        public Double getOverallScore() {
            return overallScore;
        }

        public void setOverallScore(Double overallScore) {
            this.overallScore = overallScore;
        }

        public int getScoredModulesCount() {
            return scoredModulesCount;
        }

        public void setScoredModulesCount(int scoredModulesCount) {
            this.scoredModulesCount = scoredModulesCount;
        }

        public int getTotalModules() {
            return totalModules;
        }

        public void setTotalModules(int totalModules) {
            this.totalModules = totalModules;
        }

        public String getFormulaDescription() {
            return formulaDescription;
        }

        public void setFormulaDescription(String formulaDescription) {
            this.formulaDescription = formulaDescription;
        }

        public String getDisclaimer() {
            return disclaimer;
        }

        public void setDisclaimer(String disclaimer) {
            this.disclaimer = disclaimer;
        }
    }

    public static class CodingSummary {
        private long totalSubmissions;
        private long evaluatedSubmissions;
        private long acceptedSubmissions;
        private long problemsSolved;
        private long totalAvailableProblems;
        private Double acceptanceRate;
        private long pendingSubmissions;

        public long getTotalSubmissions() {
            return totalSubmissions;
        }

        public void setTotalSubmissions(long totalSubmissions) {
            this.totalSubmissions = totalSubmissions;
        }

        public long getEvaluatedSubmissions() {
            return evaluatedSubmissions;
        }

        public void setEvaluatedSubmissions(long evaluatedSubmissions) {
            this.evaluatedSubmissions = evaluatedSubmissions;
        }

        public long getAcceptedSubmissions() {
            return acceptedSubmissions;
        }

        public void setAcceptedSubmissions(long acceptedSubmissions) {
            this.acceptedSubmissions = acceptedSubmissions;
        }

        public long getProblemsSolved() {
            return problemsSolved;
        }

        public void setProblemsSolved(long problemsSolved) {
            this.problemsSolved = problemsSolved;
        }

        public long getTotalAvailableProblems() {
            return totalAvailableProblems;
        }

        public void setTotalAvailableProblems(long totalAvailableProblems) {
            this.totalAvailableProblems = totalAvailableProblems;
        }

        public Double getAcceptanceRate() {
            return acceptanceRate;
        }

        public void setAcceptanceRate(Double acceptanceRate) {
            this.acceptanceRate = acceptanceRate;
        }

        public long getPendingSubmissions() {
            return pendingSubmissions;
        }

        public void setPendingSubmissions(long pendingSubmissions) {
            this.pendingSubmissions = pendingSubmissions;
        }
    }

    public static class AptitudeSummary {
        private long testsCompleted;
        private long uniqueTestsCompleted;
        private long totalAvailableTests;
        private Double averageScore;
        private Double bestScore;

        public long getTestsCompleted() {
            return testsCompleted;
        }

        public void setTestsCompleted(long testsCompleted) {
            this.testsCompleted = testsCompleted;
        }

        public long getUniqueTestsCompleted() {
            return uniqueTestsCompleted;
        }

        public void setUniqueTestsCompleted(long uniqueTestsCompleted) {
            this.uniqueTestsCompleted = uniqueTestsCompleted;
        }

        public long getTotalAvailableTests() {
            return totalAvailableTests;
        }

        public void setTotalAvailableTests(long totalAvailableTests) {
            this.totalAvailableTests = totalAvailableTests;
        }

        public Double getAverageScore() {
            return averageScore;
        }

        public void setAverageScore(Double averageScore) {
            this.averageScore = averageScore;
        }

        public Double getBestScore() {
            return bestScore;
        }

        public void setBestScore(Double bestScore) {
            this.bestScore = bestScore;
        }
    }

    public static class MockInterviewSummary {
        private long totalSessions;
        private long completedSessions;
        private long inProgressSessions;
        private Double averageScore;
        private Double latestScore;

        public long getTotalSessions() {
            return totalSessions;
        }

        public void setTotalSessions(long totalSessions) {
            this.totalSessions = totalSessions;
        }

        public long getCompletedSessions() {
            return completedSessions;
        }

        public void setCompletedSessions(long completedSessions) {
            this.completedSessions = completedSessions;
        }

        public long getInProgressSessions() {
            return inProgressSessions;
        }

        public void setInProgressSessions(long inProgressSessions) {
            this.inProgressSessions = inProgressSessions;
        }

        public Double getAverageScore() {
            return averageScore;
        }

        public void setAverageScore(Double averageScore) {
            this.averageScore = averageScore;
        }

        public Double getLatestScore() {
            return latestScore;
        }

        public void setLatestScore(Double latestScore) {
            this.latestScore = latestScore;
        }
    }

    public static class ResumeSummary {
        private long totalResumes;
        private long totalAnalyses;
        private Double latestAtsScore;
        private Double bestAtsScore;
        private LocalDateTime latestAnalyzedAt;

        public long getTotalResumes() {
            return totalResumes;
        }

        public void setTotalResumes(long totalResumes) {
            this.totalResumes = totalResumes;
        }

        public long getTotalAnalyses() {
            return totalAnalyses;
        }

        public void setTotalAnalyses(long totalAnalyses) {
            this.totalAnalyses = totalAnalyses;
        }

        public Double getLatestAtsScore() {
            return latestAtsScore;
        }

        public void setLatestAtsScore(Double latestAtsScore) {
            this.latestAtsScore = latestAtsScore;
        }

        public Double getBestAtsScore() {
            return bestAtsScore;
        }

        public void setBestAtsScore(Double bestAtsScore) {
            this.bestAtsScore = bestAtsScore;
        }

        public LocalDateTime getLatestAnalyzedAt() {
            return latestAnalyzedAt;
        }

        public void setLatestAnalyzedAt(LocalDateTime latestAnalyzedAt) {
            this.latestAnalyzedAt = latestAnalyzedAt;
        }
    }

    public static class ActivityStreak {
        private int currentStreakDays;
        private int longestStreakDays;
        private int activeDaysInPeriod;

        public int getCurrentStreakDays() {
            return currentStreakDays;
        }

        public void setCurrentStreakDays(int currentStreakDays) {
            this.currentStreakDays = currentStreakDays;
        }

        public int getLongestStreakDays() {
            return longestStreakDays;
        }

        public void setLongestStreakDays(int longestStreakDays) {
            this.longestStreakDays = longestStreakDays;
        }

        public int getActiveDaysInPeriod() {
            return activeDaysInPeriod;
        }

        public void setActiveDaysInPeriod(int activeDaysInPeriod) {
            this.activeDaysInPeriod = activeDaysInPeriod;
        }
    }

    public static class ModuleProgressItem {
        private String moduleKey;
        private String label;
        private Double score;
        private String metricBasis;
        private long completedCount;
        private String route;

        public String getModuleKey() {
            return moduleKey;
        }

        public void setModuleKey(String moduleKey) {
            this.moduleKey = moduleKey;
        }

        public String getLabel() {
            return label;
        }

        public void setLabel(String label) {
            this.label = label;
        }

        public Double getScore() {
            return score;
        }

        public void setScore(Double score) {
            this.score = score;
        }

        public String getMetricBasis() {
            return metricBasis;
        }

        public void setMetricBasis(String metricBasis) {
            this.metricBasis = metricBasis;
        }

        public long getCompletedCount() {
            return completedCount;
        }

        public void setCompletedCount(long completedCount) {
            this.completedCount = completedCount;
        }

        public String getRoute() {
            return route;
        }

        public void setRoute(String route) {
            this.route = route;
        }
    }

    public static class AptitudeCategoryStats {
        private String category;
        private long completedAttempts;
        private Double averageScore;
        private Double bestScore;

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public long getCompletedAttempts() {
            return completedAttempts;
        }

        public void setCompletedAttempts(long completedAttempts) {
            this.completedAttempts = completedAttempts;
        }

        public Double getAverageScore() {
            return averageScore;
        }

        public void setAverageScore(Double averageScore) {
            this.averageScore = averageScore;
        }

        public Double getBestScore() {
            return bestScore;
        }

        public void setBestScore(Double bestScore) {
            this.bestScore = bestScore;
        }
    }

    public static class CodingBreakdownItem {
        private String label;
        private long totalAvailable;
        private long attemptedQuestions;
        private long solvedQuestions;

        public String getLabel() {
            return label;
        }

        public void setLabel(String label) {
            this.label = label;
        }

        public long getTotalAvailable() {
            return totalAvailable;
        }

        public void setTotalAvailable(long totalAvailable) {
            this.totalAvailable = totalAvailable;
        }

        public long getAttemptedQuestions() {
            return attemptedQuestions;
        }

        public void setAttemptedQuestions(long attemptedQuestions) {
            this.attemptedQuestions = attemptedQuestions;
        }

        public long getSolvedQuestions() {
            return solvedQuestions;
        }

        public void setSolvedQuestions(long solvedQuestions) {
            this.solvedQuestions = solvedQuestions;
        }
    }

    public static class TrendBucket {
        private String label;
        private LocalDate date;
        private long activityCount;
        private long codingSubmissions;
        private long aptitudeTests;
        private long mockInterviews;
        private long resumeEvents;
        private Double averageScore;

        public String getLabel() {
            return label;
        }

        public void setLabel(String label) {
            this.label = label;
        }

        public LocalDate getDate() {
            return date;
        }

        public void setDate(LocalDate date) {
            this.date = date;
        }

        public long getActivityCount() {
            return activityCount;
        }

        public void setActivityCount(long activityCount) {
            this.activityCount = activityCount;
        }

        public long getCodingSubmissions() {
            return codingSubmissions;
        }

        public void setCodingSubmissions(long codingSubmissions) {
            this.codingSubmissions = codingSubmissions;
        }

        public long getAptitudeTests() {
            return aptitudeTests;
        }

        public void setAptitudeTests(long aptitudeTests) {
            this.aptitudeTests = aptitudeTests;
        }

        public long getMockInterviews() {
            return mockInterviews;
        }

        public void setMockInterviews(long mockInterviews) {
            this.mockInterviews = mockInterviews;
        }

        public long getResumeEvents() {
            return resumeEvents;
        }

        public void setResumeEvents(long resumeEvents) {
            this.resumeEvents = resumeEvents;
        }

        public Double getAverageScore() {
            return averageScore;
        }

        public void setAverageScore(Double averageScore) {
            this.averageScore = averageScore;
        }
    }

    public static class RecentActivityItem {
        private String module;
        private String title;
        private String subtitle;
        private String statusOrScore;
        private LocalDateTime timestamp;
        private String route;

        public String getModule() {
            return module;
        }

        public void setModule(String module) {
            this.module = module;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public String getSubtitle() {
            return subtitle;
        }

        public void setSubtitle(String subtitle) {
            this.subtitle = subtitle;
        }

        public String getStatusOrScore() {
            return statusOrScore;
        }

        public void setStatusOrScore(String statusOrScore) {
            this.statusOrScore = statusOrScore;
        }

        public LocalDateTime getTimestamp() {
            return timestamp;
        }

        public void setTimestamp(LocalDateTime timestamp) {
            this.timestamp = timestamp;
        }

        public String getRoute() {
            return route;
        }

        public void setRoute(String route) {
            this.route = route;
        }
    }

    public static class RecommendationItem {
        private String key;
        private String module;
        private String title;
        private String description;
        private String priority;
        private String route;

        public String getKey() {
            return key;
        }

        public void setKey(String key) {
            this.key = key;
        }

        public String getModule() {
            return module;
        }

        public void setModule(String module) {
            this.module = module;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public String getPriority() {
            return priority;
        }

        public void setPriority(String priority) {
            this.priority = priority;
        }

        public String getRoute() {
            return route;
        }

        public void setRoute(String route) {
            this.route = route;
        }
    }
}
