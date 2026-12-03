import {
  extractOverallScoreSummary,
  formatActivityTimestamp,
  formatCount,
  formatOutOf100,
  formatPercentage,
  formatPeriodLabel,
  formatStreakDays,
} from "./analytics.js";

/**
 * Checks whether the overview response contains any recorded student activity.
 */
export function hasPerformanceActivity(overview) {
  if (!overview || typeof overview !== "object") {
    return false;
  }
  return (
    Number(overview.coding?.totalSubmissions ?? 0) > 0 ||
    Number(overview.aptitude?.testsCompleted ?? 0) > 0 ||
    Number(overview.mockInterview?.totalSessions ?? 0) > 0 ||
    Number(overview.resume?.totalResumes ?? 0) > 0 ||
    Number(overview.resume?.totalAnalyses ?? 0) > 0 ||
    (Array.isArray(overview.recentActivity) && overview.recentActivity.length > 0)
  );
}

/**
 * Checks whether the given trend series has at least one scored day.
 */
export function hasScoredTrendPoints(scoreSeries) {
  return (
    Array.isArray(scoreSeries) &&
    scoreSeries.some(
      (item) => item?.averageScore !== null && item?.averageScore !== undefined
    )
  );
}

/**
 * Builds the 4 top KPI cards on Performance strictly from backend summary fields.
 */
export function buildPerformanceKpiCards(overview, selectedPeriod = "month") {
  const overall = extractOverallScoreSummary(overview);
  const coding = overview?.coding || {};
  const aptitude = overview?.aptitude || {};
  const streak = overview?.activityStreak || {};
  const periodLabel = formatPeriodLabel(overview?.period || selectedPeriod);

  const pendingCount = Number(coding.pendingSubmissions ?? 0);
  const totalAptTests = Number(aptitude.testsCompleted ?? 0);
  const currentStreak = Number(streak.currentStreakDays ?? 0);

  return [
    {
      key: "overall",
      title: "Overall Performance",
      value: formatOutOf100(overall.overallScore),
      subtitle:
        overall.scoredModulesCount > 0
          ? `Cumulative · ${overall.scoredModulesCount}/${overall.totalModules} modules scored`
          : "Cumulative · No scored modules yet",
      color: "purple",
    },
    {
      key: "coding",
      title: "Coding Accuracy",
      value: formatPercentage(coding.acceptanceRate),
      subtitle:
        Number(coding.totalSubmissions ?? 0) > 0
          ? `${formatCount(coding.problemsSolved)}/${formatCount(
              coding.totalAvailableProblems
            )} solved · ${formatCount(coding.acceptedSubmissions)}/${formatCount(
              coding.evaluatedSubmissions
            )} accepted${pendingCount > 0 ? ` (${pendingCount} pending)` : ""}`
          : `0/${formatCount(coding.totalAvailableProblems ?? 0)} problems solved`,
      color: "blue",
    },
    {
      key: "streak",
      title: "Practice Streak",
      value: formatStreakDays(currentStreak),
      subtitle: `Longest: ${formatStreakDays(
        streak.longestStreakDays ?? 0
      )} · ${formatCount(streak.activeDaysInPeriod ?? 0)} active (${periodLabel})`,
      color: "orange",
    },
    {
      key: "aptitude",
      title: "Aptitude Average",
      value: formatPercentage(aptitude.averageScore),
      subtitle:
        totalAptTests > 0
          ? `${formatCount(totalAptTests)} completed · Best ${formatPercentage(
              aptitude.bestScore
            )}`
          : `${formatCount(aptitude.totalAvailableTests ?? 0)} tests available`,
      color: "green",
    },
  ];
}

/**
 * Builds cumulative deep-dive module metric summaries for Coding, Aptitude, Mock Interviews, and Resume.
 */
export function buildPerformanceModuleSnapshots(overview) {
  const coding = overview?.coding || {};
  const aptitude = overview?.aptitude || {};
  const mock = overview?.mockInterview || {};
  const resume = overview?.resume || {};

  return [
    {
      key: "coding",
      title: "Coding Practice",
      primaryLabel: "Problems Solved",
      primaryValue: `${formatCount(coding.problemsSolved ?? 0)} / ${formatCount(
        coding.totalAvailableProblems ?? 0
      )}`,
      secondary: `Acceptance: ${formatPercentage(coding.acceptanceRate)} · ${formatCount(
        coding.totalSubmissions ?? 0
      )} total submissions`,
      route: "/coding",
      color: "blue",
    },
    {
      key: "aptitude",
      title: "Aptitude Assessments",
      primaryLabel: "Average Score",
      primaryValue: formatPercentage(aptitude.averageScore),
      secondary: `${formatCount(aptitude.testsCompleted ?? 0)} completed (${formatCount(
        aptitude.uniqueTestsCompleted ?? 0
      )}/${formatCount(aptitude.totalAvailableTests ?? 0)} tests) · Best ${formatPercentage(
        aptitude.bestScore
      )}`,
      route: "/aptitude",
      color: "green",
    },
    {
      key: "mockInterview",
      title: "AI Mock Interviews",
      primaryLabel: "Average Score",
      primaryValue: formatOutOf100(mock.averageScore),
      secondary: `${formatCount(mock.completedSessions ?? 0)} completed${
        Number(mock.inProgressSessions ?? 0) > 0
          ? ` (${formatCount(mock.inProgressSessions)} in progress)`
          : ""
      } · Latest ${formatOutOf100(mock.latestScore)}`,
      route: "/mock-interview",
      color: "orange",
    },
    {
      key: "resume",
      title: "Resume & ATS",
      primaryLabel: "Latest ATS Score",
      primaryValue: formatOutOf100(resume.latestAtsScore),
      secondary: `${formatCount(resume.totalAnalyses ?? 0)} ${
        Number(resume.totalAnalyses ?? 0) === 1 ? "analysis" : "analyses"
      } · Best ${formatOutOf100(resume.bestAtsScore)}${
        resume.latestAnalyzedAt
          ? ` · ${formatActivityTimestamp(resume.latestAnalyzedAt)}`
          : ""
      }`,
      route: "/resume",
      color: "purple",
    },
  ];
}
