const PERIOD_LABELS = {
  week: "This Week",
  month: "This Month",
  quarter: "Last 3 Months",
  all: "All Time",
};

const MODULE_LABELS = {
  resume: "Resume & ATS",
  resume_upload: "Resume Upload",
  resume_analysis: "Resume & ATS",
  coding: "Coding Practice",
  aptitude: "Aptitude Tests",
  mockinterview: "Mock Interviews",
  mock_interview: "Mock Interviews",
};

export const ANALYTICS_PERIOD_OPTIONS = [
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "quarter", label: "Last 3 Months" },
  { value: "all", label: "All Time" },
];

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === "" || typeof value === "boolean") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toNonNegativeCount(value) {
  const num = toFiniteNumber(value);
  if (num === null || num < 0) {
    return 0;
  }
  return Math.trunc(num);
}

/**
 * Formats a 0-100 score consistently with two decimal places,
 * returning an explicit placeholder when the metric is absent.
 */
export function formatScoreValue(value, { empty = "—" } = {}) {
  const num = toFiniteNumber(value);
  if (num === null) {
    return empty;
  }
  const clamped = Math.max(0, Math.min(100, num));
  return clamped.toFixed(2);
}

/**
 * Formats a percentage metric to two decimal places without inventing 0% for nulls.
 */
export function formatPercentage(value, { empty = "—" } = {}) {
  const formatted = formatScoreValue(value, { empty: "" });
  return formatted === "" ? empty : `${formatted}%`;
}

/**
 * Formats a 0-100 score with "/100" suffix when present, or placeholder when absent.
 */
export function formatOutOf100(value, { empty = "—" } = {}) {
  const formatted = formatScoreValue(value, { empty: "" });
  return formatted === "" ? empty : `${formatted}/100`;
}

/**
 * Formats integer counts cleanly without replacing missing values with misleading zeros.
 */
export function formatCount(value, { empty = "—" } = {}) {
  const num = toFiniteNumber(value);
  return num === null ? empty : String(Math.trunc(num));
}

/**
 * Formats a real streak day count cleanly.
 */
export function formatStreakDays(days, { empty = "—" } = {}) {
  const num = toFiniteNumber(days);
  if (num === null || num < 0) {
    return empty;
  }
  const rounded = Math.trunc(num);
  return `${rounded} ${rounded === 1 ? "day" : "days"}`;
}

/**
 * Formats a real duration given in seconds or minutes only when a valid numeric duration exists.
 * Never infers study duration from unrelated fields.
 */
export function formatRealDurationSeconds(seconds, { empty = "—" } = {}) {
  const num = toFiniteNumber(seconds);
  if (num === null || num < 0) {
    return empty;
  }
  if (num < 60) {
    return `${Math.round(num)}s`;
  }
  const totalMinutes = Math.floor(num / 60);
  const remainingSeconds = Math.round(num % 60);
  if (totalMinutes < 60) {
    return remainingSeconds > 0 ? `${totalMinutes}m ${remainingSeconds}s` : `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Formats an ISO calendar date string (YYYY-MM-DD) safely without local timezone day shift.
 */
export function formatActivityDate(value, { empty = "Date unavailable" } = {}) {
  if (typeof value !== "string" || value.trim() === "") {
    return empty;
  }
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return formatActivityTimestamp(value, { empty });
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const safeUtcDate = new Date(Date.UTC(year, monthIndex, day));
  if (Number.isNaN(safeUtcDate.getTime())) {
    return empty;
  }
  return safeUtcDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Formats an activity timestamp safely for display.
 */
export function formatActivityTimestamp(value, { empty = "Date unavailable" } = {}) {
  if (!value) {
    return empty;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return empty;
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formats period identifiers consistently into UI labels.
 */
export function formatPeriodLabel(period) {
  if (typeof period !== "string" || period.trim() === "") {
    return "Selected Period";
  }
  const normalized = period.trim().toLowerCase();
  return PERIOD_LABELS[normalized] || "Selected Period";
}

/**
 * Formats module keys or identifiers consistently.
 */
export function formatModuleLabel(moduleKey) {
  if (typeof moduleKey !== "string" || moduleKey.trim() === "") {
    return "Activity";
  }
  const normalized = moduleKey.trim().toLowerCase();
  return MODULE_LABELS[normalized] || moduleKey.trim();
}

/**
 * Formats activity result/status values safely.
 */
export function formatActivityStatus(statusOrScore, { empty = "—" } = {}) {
  if (statusOrScore === null || statusOrScore === undefined) {
    return empty;
  }
  const text = String(statusOrScore).trim();
  return text === "" ? empty : text;
}

/**
 * Extracts the backend-computed overall summary without recalculating scores on the frontend.
 */
export function extractOverallScoreSummary(overview) {
  const overall = overview?.overall;
  if (!overall || typeof overall !== "object") {
    return {
      overallScore: null,
      scoredModulesCount: 0,
      totalModules: 4,
      formulaDescription: "",
      disclaimer: "",
    };
  }

  const rawScore = toFiniteNumber(overall.overallScore);
  return {
    overallScore:
      rawScore === null ? null : Number(Math.max(0, Math.min(100, rawScore)).toFixed(2)),
    scoredModulesCount: toNonNegativeCount(overall.scoredModulesCount),
    totalModules: toFiniteNumber(overall.totalModules) ?? 4,
    formulaDescription:
      typeof overall.formulaDescription === "string" ? overall.formulaDescription : "",
    disclaimer: typeof overall.disclaimer === "string" ? overall.disclaimer : "",
  };
}

/**
 * Transforms backend zero-filled trend buckets into chronological Recharts activity series data.
 */
export function buildActivityTrendSeries(trends) {
  if (!Array.isArray(trends)) {
    return [];
  }

  return trends.map((bucket) => {
    const rawScore = toFiniteNumber(bucket?.averageScore);
    const codingSubmissions = toNonNegativeCount(bucket?.codingSubmissions);
    const aptitudeTests = toNonNegativeCount(bucket?.aptitudeTests);
    const mockInterviews = toNonNegativeCount(bucket?.mockInterviews);
    const resumeEvents = toNonNegativeCount(bucket?.resumeEvents);
    const explicitActivity = toFiniteNumber(bucket?.activityCount);

    return {
      date: typeof bucket?.date === "string" ? bucket.date : "",
      label:
        typeof bucket?.label === "string" && bucket.label.trim()
          ? bucket.label.trim()
          : formatActivityDate(bucket?.date, { empty: "" }),
      activityCount:
        explicitActivity !== null && explicitActivity >= 0
          ? Math.trunc(explicitActivity)
          : codingSubmissions + aptitudeTests + mockInterviews + resumeEvents,
      codingSubmissions,
      aptitudeTests,
      mockInterviews,
      resumeEvents,
      averageScore:
        rawScore === null ? null : Number(Math.max(0, Math.min(100, rawScore)).toFixed(2)),
    };
  });
}

/**
 * Transforms backend trend buckets into chronological Recharts daily average-score data,
 * preserving null averageScore gaps instead of fabricating zeros.
 */
export function buildDailyScoreTrendSeries(trends) {
  return buildActivityTrendSeries(trends).map((entry) => ({
    date: entry.date,
    label: entry.label,
    averageScore: entry.averageScore,
    activityCount: entry.activityCount,
  }));
}

/**
 * Transforms module progress summaries into Recharts-friendly comparison items
 * without assuming every module has scored activity.
 */
export function buildModuleComparisonSeries(moduleProgress) {
  if (!Array.isArray(moduleProgress)) {
    return [];
  }

  return moduleProgress.map((item) => {
    const rawScore = toFiniteNumber(item?.score);
    const score =
      rawScore === null ? null : Number(Math.max(0, Math.min(100, rawScore)).toFixed(2));

    return {
      moduleKey: typeof item?.moduleKey === "string" ? item.moduleKey : "",
      label:
        typeof item?.label === "string" && item.label.trim()
          ? item.label.trim()
          : formatModuleLabel(item?.moduleKey),
      score,
      hasScore: score !== null,
      completedCount: toNonNegativeCount(item?.completedCount),
      metricBasis: typeof item?.metricBasis === "string" ? item.metricBasis : "",
      route: typeof item?.route === "string" ? item.route : "",
    };
  });
}

/**
 * Transforms coding difficulty or category breakdown rows for Recharts charts.
 */
export function buildCodingBreakdownSeries(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items.map((item) => {
    const totalAvailable = toNonNegativeCount(item?.totalAvailable);
    const attemptedQuestions = toNonNegativeCount(item?.attemptedQuestions);
    const solvedQuestions = toNonNegativeCount(item?.solvedQuestions);
    const completionRate =
      totalAvailable > 0
        ? Number(((solvedQuestions * 100) / totalAvailable).toFixed(2))
        : null;

    return {
      label: typeof item?.label === "string" ? item.label : "Unknown",
      totalAvailable,
      attemptedQuestions,
      solvedQuestions,
      completionRate,
    };
  });
}

/**
 * Transforms aptitude category breakdown rows into Recharts-ready series data
 * preserving null scores for unattempted categories.
 */
export function buildAptitudeCategorySeries(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items.map((item) => {
    const rawAvg = toFiniteNumber(item?.averageScore);
    const rawBest = toFiniteNumber(item?.bestScore);
    const completedAttempts = toNonNegativeCount(item?.completedAttempts);

    return {
      category: typeof item?.category === "string" ? item.category : "General",
      completedAttempts,
      hasAttempts: completedAttempts > 0,
      averageScore:
        rawAvg === null ? null : Number(Math.max(0, Math.min(100, rawAvg)).toFixed(2)),
      bestScore:
        rawBest === null ? null : Number(Math.max(0, Math.min(100, rawBest)).toFixed(2)),
    };
  });
}
