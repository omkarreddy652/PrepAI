import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ANALYTICS_PERIOD_OPTIONS,
  buildActivityTrendSeries,
  buildAptitudeCategorySeries,
  buildCodingBreakdownSeries,
  buildDailyScoreTrendSeries,
  buildModuleComparisonSeries,
  extractOverallScoreSummary,
  formatActivityDate,
  formatActivityStatus,
  formatActivityTimestamp,
  formatCount,
  formatModuleLabel,
  formatOutOf100,
  formatPercentage,
  formatPeriodLabel,
  formatRealDurationSeconds,
  formatScoreValue,
  formatStreakDays,
} from "./analytics.js";

describe("analytics formatting and chart transformation utilities", () => {
  it("formats percentages, scores, counts, streaks, and real durations without fabricating zeros", () => {
    assert.equal(formatScoreValue(70.67), "70.67");
    assert.equal(formatScoreValue(64), "64.00");
    assert.equal(formatScoreValue(0), "0.00");
    assert.equal(formatScoreValue(null), "—");
    assert.equal(formatScoreValue(undefined), "—");
    assert.equal(formatScoreValue(""), "—");
    assert.equal(formatScoreValue("abc"), "—");
    assert.equal(formatScoreValue(105), "100.00");

    assert.equal(formatPercentage(66.666), "66.67%");
    assert.equal(formatPercentage(null), "—");
    assert.equal(formatOutOf100(79.92), "79.92/100");
    assert.equal(formatOutOf100(null), "—");

    assert.equal(formatCount(0), "0");
    assert.equal(formatCount(14), "14");
    assert.equal(formatCount(null), "—");

    assert.equal(formatStreakDays(0), "0 days");
    assert.equal(formatStreakDays(1), "1 day");
    assert.equal(formatStreakDays(7), "7 days");
    assert.equal(formatStreakDays(null), "—");

    assert.equal(formatRealDurationSeconds(null), "—");
    assert.equal(formatRealDurationSeconds(-5), "—");
    assert.equal(formatRealDurationSeconds(45), "45s");
    assert.equal(formatRealDurationSeconds(150), "2m 30s");
    assert.equal(formatRealDurationSeconds(3660), "1h 1m");
  });

  it("formats dates, timestamps, periods, module names, and statuses safely", () => {
    assert.equal(formatActivityDate(null), "Date unavailable");
    assert.equal(formatActivityDate(""), "Date unavailable");
    const formattedDate = formatActivityDate("2026-12-02");
    assert.ok(formattedDate.includes("2026"));
    assert.ok(formattedDate.includes("2"));

    assert.equal(formatActivityTimestamp(null), "Date unavailable");
    assert.equal(formatActivityTimestamp("not-a-date"), "Date unavailable");
    assert.notEqual(formatActivityTimestamp("2026-12-02T10:30:00"), "Date unavailable");

    assert.equal(ANALYTICS_PERIOD_OPTIONS.length, 4);
    assert.equal(formatPeriodLabel("week"), "This Week");
    assert.equal(formatPeriodLabel("month"), "This Month");
    assert.equal(formatPeriodLabel("quarter"), "Last 3 Months");
    assert.equal(formatPeriodLabel("all"), "All Time");
    assert.equal(formatPeriodLabel(""), "Selected Period");

    assert.equal(formatModuleLabel("CODING"), "Coding Practice");
    assert.equal(formatModuleLabel("aptitude"), "Aptitude Tests");
    assert.equal(formatModuleLabel("MOCK_INTERVIEW"), "Mock Interviews");
    assert.equal(formatModuleLabel("RESUME_UPLOAD"), "Resume Upload");
    assert.equal(formatModuleLabel("RESUME_ANALYSIS"), "Resume & ATS");

    assert.equal(formatActivityStatus(null), "—");
    assert.equal(formatActivityStatus("Accepted"), "Accepted");
  });

  it("passes through backend overallScore without frontend recalculation", () => {
    assert.deepEqual(extractOverallScoreSummary(null), {
      overallScore: null,
      scoredModulesCount: 0,
      totalModules: 4,
      formulaDescription: "",
      disclaimer: "",
    });

    const summary = extractOverallScoreSummary({
      overall: {
        overallScore: 78.04,
        scoredModulesCount: 3,
        totalModules: 4,
        formulaDescription: "Backend mean",
        disclaimer: "Indicative only",
      },
      moduleProgress: [
        { moduleKey: "resume", score: 100 },
        { moduleKey: "coding", score: 100 },
        { moduleKey: "aptitude", score: 100 },
      ],
    });

    // Must preserve backend's 78.04 rather than averaging moduleProgress on frontend.
    assert.equal(summary.overallScore, 78.04);
    assert.equal(summary.scoredModulesCount, 3);
    assert.equal(summary.totalModules, 4);
    assert.equal(summary.formulaDescription, "Backend mean");
    assert.equal(summary.disclaimer, "Indicative only");
  });

  it("preserves chronological zero-filled buckets and null average scores in trend chart series", () => {
    assert.deepEqual(buildActivityTrendSeries(null), []);
    assert.deepEqual(buildActivityTrendSeries([]), []);
    assert.deepEqual(buildDailyScoreTrendSeries([]), []);

    const backendTrends = [
      {
        label: "Nov 30",
        date: "2026-11-30",
        activityCount: 0,
        codingSubmissions: 0,
        aptitudeTests: 0,
        mockInterviews: 0,
        resumeEvents: 0,
        averageScore: null,
      },
      {
        label: "Dec 01",
        date: "2026-12-01",
        activityCount: 1,
        codingSubmissions: 1,
        aptitudeTests: 0,
        mockInterviews: 0,
        resumeEvents: 0,
        averageScore: null,
      },
      {
        label: "Dec 02",
        date: "2026-12-02",
        activityCount: 2,
        codingSubmissions: 0,
        aptitudeTests: 1,
        mockInterviews: 0,
        resumeEvents: 1,
        averageScore: 86.666,
      },
    ];

    const activitySeries = buildActivityTrendSeries(backendTrends);
    assert.deepEqual(
      activitySeries.map((d) => ({
        date: d.date,
        label: d.label,
        activityCount: d.activityCount,
        averageScore: d.averageScore,
      })),
      [
        { date: "2026-11-30", label: "Nov 30", activityCount: 0, averageScore: null },
        { date: "2026-12-01", label: "Dec 01", activityCount: 1, averageScore: null },
        { date: "2026-12-02", label: "Dec 02", activityCount: 2, averageScore: 86.67 },
      ]
    );

    const scoreSeries = buildDailyScoreTrendSeries(backendTrends);
    assert.equal(scoreSeries[0].averageScore, null);
    assert.equal(scoreSeries[1].averageScore, null);
    assert.equal(scoreSeries[2].averageScore, 86.67);
  });

  it("builds module, coding, and aptitude chart series handling empty lists and unscored modules", () => {
    assert.deepEqual(buildModuleComparisonSeries(null), []);
    assert.deepEqual(buildCodingBreakdownSeries([]), []);
    assert.deepEqual(buildAptitudeCategorySeries(undefined), []);

    const modules = buildModuleComparisonSeries([
      {
        moduleKey: "resume",
        label: "Resume & ATS",
        score: 70.67,
        completedCount: 2,
        metricBasis: "Latest ATS score",
        route: "/resume",
      },
      {
        moduleKey: "mockInterview",
        label: "Mock Interviews",
        score: null,
        completedCount: 0,
        metricBasis: "Average interview score",
        route: "/mock-interview",
      },
    ]);
    assert.equal(modules[0].score, 70.67);
    assert.equal(modules[0].hasScore, true);
    assert.equal(modules[1].score, null);
    assert.equal(modules[1].hasScore, false);

    const coding = buildCodingBreakdownSeries([
      { label: "Easy", totalAvailable: 5, attemptedQuestions: 2, solvedQuestions: 1 },
      { label: "Empty", totalAvailable: 0, attemptedQuestions: 0, solvedQuestions: 0 },
    ]);
    assert.equal(coding[0].completionRate, 20);
    assert.equal(coding[1].completionRate, null);

    const aptitude = buildAptitudeCategorySeries([
      {
        category: "Quantitative Aptitude",
        completedAttempts: 2,
        averageScore: 76.5,
        bestScore: 85,
      },
      {
        category: "Verbal Ability",
        completedAttempts: 0,
        averageScore: null,
        bestScore: null,
      },
    ]);
    assert.equal(aptitude[0].hasAttempts, true);
    assert.equal(aptitude[0].averageScore, 76.5);
    assert.equal(aptitude[1].hasAttempts, false);
    assert.equal(aptitude[1].averageScore, null);
    assert.equal(aptitude[1].bestScore, null);
  });
});
