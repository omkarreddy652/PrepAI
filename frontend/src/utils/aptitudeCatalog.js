/**
 * Pure helpers for Aptitude catalog filtering, category derivation,
 * dashboard metrics, and result-history formatting.
 */

const CATEGORY_VISUAL_THEMES = [
  { key: "quantitative", color: "purple", iconKey: "target" },
  { key: "logical", color: "blue", iconKey: "brain" },
  { key: "reasoning", color: "blue", iconKey: "brain" },
  { key: "verbal", color: "green", iconKey: "book" },
];

const FALLBACK_COLORS = ["purple", "blue", "green", "orange"];

export function getCategoryVisualMeta(category, index = 0) {
  const normalized = String(category ?? "").trim().toLowerCase();
  const matched = CATEGORY_VISUAL_THEMES.find((theme) =>
    normalized.includes(theme.key)
  );
  if (matched) {
    return { color: matched.color, iconKey: matched.iconKey };
  }
  return {
    color: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    iconKey: "graduation",
  };
}

/**
 * Derives unique categories and test counts dynamically from backend tests.
 * @param {Array<Record<string, unknown>>} tests
 */
export function buildCategorySummaries(tests) {
  if (!Array.isArray(tests) || tests.length === 0) {
    return [];
  }

  const categoryMap = new Map();

  tests.forEach((test) => {
    const rawCategory =
      typeof test?.category === "string" ? test.category.trim() : "";
    if (!rawCategory) {
      return;
    }

    const existing = categoryMap.get(rawCategory);
    if (existing) {
      existing.testCount += 1;
    } else {
      const visual = getCategoryVisualMeta(rawCategory, categoryMap.size);
      categoryMap.set(rawCategory, {
        name: rawCategory,
        testCount: 1,
        color: visual.color,
        iconKey: visual.iconKey,
      });
    }
  });

  return Array.from(categoryMap.values());
}

/**
 * Filters backend tests by search query (title, description, category)
 * and exact backend category string.
 */
export function filterAptitudeTests(tests, { search = "", category = "All" } = {}) {
  if (!Array.isArray(tests)) {
    return [];
  }

  const query = String(search ?? "").trim().toLowerCase();
  const selectedCategory = String(category ?? "All").trim();

  return tests.filter((test) => {
    const title = String(test?.title ?? "").toLowerCase();
    const description = String(test?.description ?? "").toLowerCase();
    const testCategory = String(test?.category ?? "");

    const matchesSearch =
      query === "" ||
      title.includes(query) ||
      description.includes(query) ||
      testCategory.toLowerCase().includes(query);

    const matchesCategory =
      selectedCategory === "All" || testCategory === selectedCategory;

    return matchesSearch && matchesCategory;
  });
}

/**
 * Formats a numeric percentage without trailing `.0`.
 */
export function formatPercentage(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return "—";
  }
  const rounded = Number(num.toFixed(1));
  return `${rounded}%`;
}

/**
 * Computes dashboard metrics strictly from backend tests and results.
 * Never produces NaN or fabricated metrics.
 */
export function computeAptitudeStats(tests, results) {
  const safeTests = Array.isArray(tests) ? tests : [];
  const safeResults = Array.isArray(results) ? results : [];

  const availableTests = safeTests.length;
  const testsCompleted = safeResults.length;

  const numericScores = safeResults
    .map((result) => {
      if (result?.score === null || result?.score === undefined || result?.score === "") {
        return null;
      }
      const parsed = Number(result.score);
      return Number.isFinite(parsed) ? parsed : null;
    })
    .filter((score) => score !== null);

  if (numericScores.length === 0) {
    return {
      availableTests,
      testsCompleted,
      averageScore: null,
      bestScore: null,
    };
  }

  const sum = numericScores.reduce((total, score) => total + score, 0);
  const averageScore = sum / numericScores.length;
  const bestScore = Math.max(...numericScores);

  return {
    availableTests,
    testsCompleted,
    averageScore,
    bestScore,
  };
}

/**
 * Formats LocalDateTime / ISO strings cleanly for result history display.
 */
export function formatCompletedDate(value) {
  if (!value) {
    return "Date unavailable";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Identifies whether a result record is a legacy pre-attempt record.
 */
export function isLegacyResult(result) {
  return (
    result?.attemptId === null ||
    result?.attemptId === undefined ||
    String(result.attemptId).trim() === ""
  );
}
