import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildPerformanceKpiCards,
  buildPerformanceModuleSnapshots,
  hasPerformanceActivity,
  hasScoredTrendPoints,
} from "./performance.js";

describe("performance view model utilities", () => {
  it("handles empty accounts without fabricated scores, hours, or fake trends", () => {
    const emptyOverview = {
      period: "month",
      overall: { overallScore: null, scoredModulesCount: 0, totalModules: 4 },
      coding: {
        totalSubmissions: 0,
        evaluatedSubmissions: 0,
        acceptedSubmissions: 0,
        problemsSolved: 0,
        totalAvailableProblems: 15,
        acceptanceRate: null,
        pendingSubmissions: 0,
      },
      aptitude: {
        testsCompleted: 0,
        uniqueTestsCompleted: 0,
        totalAvailableTests: 6,
        averageScore: null,
        bestScore: null,
      },
      mockInterview: {
        totalSessions: 0,
        completedSessions: 0,
        inProgressSessions: 0,
        averageScore: null,
        latestScore: null,
      },
      resume: {
        totalResumes: 0,
        totalAnalyses: 0,
        latestAtsScore: null,
        bestAtsScore: null,
        latestAnalyzedAt: null,
      },
      activityStreak: {
        currentStreakDays: 0,
        longestStreakDays: 0,
        activeDaysInPeriod: 0,
      },
      trends: [
        { date: "2026-12-01", label: "Dec 01", activityCount: 0, averageScore: null },
        { date: "2026-12-02", label: "Dec 02", activityCount: 0, averageScore: null },
      ],
      recentActivity: [],
    };

    assert.equal(hasPerformanceActivity(emptyOverview), false);
    assert.equal(hasScoredTrendPoints(emptyOverview.trends), false);

    const kpis = buildPerformanceKpiCards(emptyOverview, "month");
    assert.equal(kpis[0].value, "—");
    assert.ok(kpis[0].subtitle.includes("No scored modules yet"));
    assert.equal(kpis[1].value, "—");
    assert.equal(kpis[2].value, "0 days");
    assert.equal(kpis[3].value, "—");

    const snapshots = buildPerformanceModuleSnapshots(emptyOverview);
    assert.equal(snapshots[0].primaryValue, "0 / 15");
    assert.equal(snapshots[1].primaryValue, "—");
    assert.equal(snapshots[2].primaryValue, "—");
    assert.equal(snapshots[3].primaryValue, "—");
  });

  it("maps partial and populated multi-module data faithfully using backend values", () => {
    const overview = {
      period: "quarter",
      overall: { overallScore: 76.19, scoredModulesCount: 3, totalModules: 4 },
      coding: {
        totalSubmissions: 4,
        evaluatedSubmissions: 3,
        acceptedSubmissions: 2,
        problemsSolved: 1,
        totalAvailableProblems: 15,
        acceptanceRate: 66.67,
        pendingSubmissions: 1,
      },
      aptitude: {
        testsCompleted: 2,
        uniqueTestsCompleted: 2,
        totalAvailableTests: 6,
        averageScore: 74.5,
        bestScore: 85.0,
      },
      mockInterview: {
        totalSessions: 2,
        completedSessions: 1,
        inProgressSessions: 1,
        averageScore: null,
        latestScore: null,
      },
      resume: {
        totalResumes: 2,
        totalAnalyses: 3,
        latestAtsScore: 87.4,
        bestAtsScore: 91.0,
        latestAnalyzedAt: "2026-12-02T11:15:00",
      },
      activityStreak: {
        currentStreakDays: 2,
        longestStreakDays: 4,
        activeDaysInPeriod: 3,
      },
      trends: [
        { date: "2026-12-01", label: "Dec 01", activityCount: 1, averageScore: null },
        { date: "2026-12-02", label: "Dec 02", activityCount: 2, averageScore: 87.4 },
      ],
      recentActivity: [{ module: "RESUME_ANALYSIS" }],
    };

    assert.equal(hasPerformanceActivity(overview), true);
    assert.equal(hasScoredTrendPoints(overview.trends), true);

    const kpis = buildPerformanceKpiCards(overview, "quarter");
    assert.equal(kpis[0].value, "76.19/100");
    assert.ok(kpis[0].subtitle.includes("3/4 modules scored"));
    assert.equal(kpis[1].value, "66.67%");
    assert.ok(kpis[1].subtitle.includes("1 pending"));
    assert.equal(kpis[2].value, "2 days");
    assert.ok(kpis[2].subtitle.includes("3 active (Last 3 Months)"));
    assert.equal(kpis[3].value, "74.50%");
    assert.ok(kpis[3].subtitle.includes("Best 85.00%"));

    const snapshots = buildPerformanceModuleSnapshots(overview);
    assert.equal(snapshots[0].primaryValue, "1 / 15");
    assert.equal(snapshots[1].primaryValue, "74.50%");
    assert.equal(snapshots[2].primaryValue, "—");
    assert.ok(snapshots[2].secondary.includes("1 in progress"));
    assert.equal(snapshots[3].primaryValue, "87.40/100");
    assert.ok(snapshots[3].secondary.includes("Best 91.00/100"));
  });
});
