import {
  extractOverallScoreSummary,
  formatCount,
  formatOutOf100,
  formatPercentage,
  formatPeriodLabel,
  formatScoreValue,
  formatStreakDays,
} from "./analytics.js";

/**
 * Determines whether the overview payload contains any recorded student activity.
 */
export function hasDashboardActivity(overview) {
  if (!overview || typeof overview !== "object") {
    return false;
  }
  const codingTotal = Number(overview.coding?.totalSubmissions ?? 0);
  const aptitudeTotal = Number(overview.aptitude?.testsCompleted ?? 0);
  const interviewTotal = Number(overview.mockInterview?.totalSessions ?? 0);
  const resumeUploads = Number(overview.resume?.totalResumes ?? 0);
  const resumeAnalyses = Number(overview.resume?.totalAnalyses ?? 0);
  const recentCount = Array.isArray(overview.recentActivity)
    ? overview.recentActivity.length
    : 0;

  return (
    codingTotal > 0 ||
    aptitudeTotal > 0 ||
    interviewTotal > 0 ||
    resumeUploads > 0 ||
    resumeAnalyses > 0 ||
    recentCount > 0
  );
}

/**
 * Builds the 4 top KPI stat cards strictly from backend fields without inventing
 * historical deltas or practice hours.
 */
export function buildDashboardStatCards(overview, selectedPeriod = "month") {
  const overall = extractOverallScoreSummary(overview);
  const coding = overview?.coding || {};
  const aptitude = overview?.aptitude || {};
  const streak = overview?.activityStreak || {};
  const periodLabel = formatPeriodLabel(overview?.period || selectedPeriod);

  const solvedCount = formatCount(coding.problemsSolved ?? 0);
  const totalAvailable = coding.totalAvailableProblems;
  const totalSubs = Number(coding.totalSubmissions ?? 0);
  const acceptedSubs = Number(coding.acceptedSubmissions ?? 0);
  const evaluatedSubs = Number(coding.evaluatedSubmissions ?? 0);
  const pendingSubs = Number(coding.pendingSubmissions ?? 0);

  const codingDetail =
    totalSubs > 0
      ? `${acceptedSubs} accepted · ${evaluatedSubs} evaluated · ${totalSubs} total${
          pendingSubs > 0 ? ` (${pendingSubs} pending)` : ""
        }`
      : `0 of ${formatCount(totalAvailable ?? 0)} problems solved`;

  const streakDays = Number(streak.currentStreakDays ?? 0);
  const activeDaysInPeriod = Number(streak.activeDaysInPeriod ?? 0);

  const testsCompleted = Number(aptitude.testsCompleted ?? 0);
  const uniqueTests = Number(aptitude.uniqueTestsCompleted ?? 0);

  return [
    {
      key: "overall",
      label: "Overall Performance",
      value: formatScoreValue(overall.overallScore),
      suffix: overall.overallScore !== null ? "/100" : "",
      badge:
        overall.scoredModulesCount > 0
          ? `${overall.scoredModulesCount}/${overall.totalModules} modules`
          : "No scores yet",
      badgeTone: overall.scoredModulesCount > 0 ? "positive" : "neutral",
      footer:
        overall.scoredModulesCount > 0
          ? "Cumulative unweighted module average"
          : "Complete an assessment to generate a score",
      color: "purple",
      route: "/performance",
    },
    {
      key: "coding",
      label: "Coding Practice",
      value: solvedCount,
      suffix:
        totalAvailable != null && Number(totalAvailable) > 0
          ? ` / ${formatCount(totalAvailable)} solved`
          : " solved",
      badge:
        coding.acceptanceRate !== null && coding.acceptanceRate !== undefined
          ? `${formatPercentage(coding.acceptanceRate)} acc.`
          : "No evals yet",
      badgeTone:
        coding.acceptanceRate !== null && coding.acceptanceRate !== undefined
          ? "positive"
          : "neutral",
      footer: codingDetail,
      color: "blue",
      route: "/coding",
    },
    {
      key: "streak",
      label: "Practice Streak",
      value: formatCount(streakDays),
      suffix: streakDays === 1 ? " day" : " days",
      badge: streakDays > 0 ? "Active" : "Inactive",
      badgeTone: streakDays > 0 ? "positive" : "neutral",
      footer: `Best: ${formatStreakDays(streak.longestStreakDays ?? 0)} · ${activeDaysInPeriod} active (${periodLabel})`,
      color: "orange",
      route: "/performance",
    },
    {
      key: "aptitude",
      label: "Aptitude Tests",
      value: formatCount(testsCompleted),
      suffix: testsCompleted === 1 ? " completed" : " completed",
      badge:
        aptitude.averageScore !== null && aptitude.averageScore !== undefined
          ? `Avg ${formatPercentage(aptitude.averageScore)}`
          : "No attempts yet",
      badgeTone:
        aptitude.averageScore !== null && aptitude.averageScore !== undefined
          ? "positive"
          : "neutral",
      footer:
        testsCompleted > 0
          ? `${uniqueTests} of ${formatCount(aptitude.totalAvailableTests ?? 0)} tests · Best ${formatPercentage(aptitude.bestScore)}`
          : `${formatCount(aptitude.totalAvailableTests ?? 0)} tests available`,
      color: "green",
      route: "/aptitude",
    },
  ];
}

/**
 * Builds rich detail subtitles for each module progress item from backend summaries.
 */
export function getModuleDetailSubtitle(moduleKey, overview) {
  if (!overview) {
    return "No activity recorded yet";
  }

  switch (moduleKey) {
    case "resume": {
      const resume = overview.resume || {};
      const resumes = Number(resume.totalResumes ?? 0);
      const analyses = Number(resume.totalAnalyses ?? 0);
      if (resumes === 0 && analyses === 0) {
        return "No PDF resumes uploaded yet";
      }
      return `${analyses} ${analyses === 1 ? "analysis" : "analyses"} · ${resumes} ${
        resumes === 1 ? "PDF" : "PDFs"
      } · Latest ${formatOutOf100(resume.latestAtsScore)}`;
    }
    case "coding": {
      const coding = overview.coding || {};
      const totalSubs = Number(coding.totalSubmissions ?? 0);
      if (totalSubs === 0) {
        return "No coding submissions yet";
      }
      return `${formatCount(coding.problemsSolved)} solved · ${formatCount(
        coding.acceptedSubmissions
      )}/${formatCount(coding.evaluatedSubmissions)} accepted (${formatCount(
        totalSubs
      )} total)`;
    }
    case "aptitude": {
      const aptitude = overview.aptitude || {};
      const tests = Number(aptitude.testsCompleted ?? 0);
      if (tests === 0) {
        return "No completed aptitude tests yet";
      }
      return `${formatCount(tests)} ${
        tests === 1 ? "test" : "tests"
      } completed · Avg ${formatPercentage(aptitude.averageScore)}`;
    }
    case "mockInterview": {
      const mock = overview.mockInterview || {};
      const total = Number(mock.totalSessions ?? 0);
      const completed = Number(mock.completedSessions ?? 0);
      const inProgress = Number(mock.inProgressSessions ?? 0);
      if (total === 0) {
        return "No mock interview sessions yet";
      }
      return `${formatCount(completed)} completed · Avg ${formatOutOf100(mock.averageScore)}${
        inProgress > 0 ? ` · ${inProgress} in progress` : ""
      }`;
    }
    default:
      return "";
  }
}
