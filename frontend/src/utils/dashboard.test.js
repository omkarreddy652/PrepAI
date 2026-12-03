import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildDashboardStatCards,
  getModuleDetailSubtitle,
  hasDashboardActivity,
} from "./dashboard.js";

describe("dashboard view model utilities", () => {
  it("handles an empty account with explicit placeholders and zero counts", () => {
    const emptyOverview = {
      period: "month",
      overall: {
        overallScore: null,
        scoredModulesCount: 0,
        totalModules: 4,
      },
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
      },
      activityStreak: {
        currentStreakDays: 0,
        longestStreakDays: 0,
        activeDaysInPeriod: 0,
      },
      recentActivity: [],
    };

    assert.equal(hasDashboardActivity(emptyOverview), false);

    const cards = buildDashboardStatCards(emptyOverview, "month");
    assert.equal(cards[0].value, "—");
    assert.equal(cards[0].badge, "No scores yet");
    assert.equal(cards[1].value, "0");
    assert.equal(cards[1].badge, "No evals yet");
    assert.equal(cards[2].value, "0");
    assert.equal(cards[2].suffix, " days");
    assert.equal(cards[2].badge, "Inactive");
    assert.equal(cards[3].value, "0");
    assert.equal(cards[3].badge, "No attempts yet");

    assert.equal(getModuleDetailSubtitle("resume", emptyOverview), "No PDF resumes uploaded yet");
    assert.equal(getModuleDetailSubtitle("coding", emptyOverview), "No coding submissions yet");
    assert.equal(getModuleDetailSubtitle("aptitude", emptyOverview), "No completed aptitude tests yet");
    assert.equal(getModuleDetailSubtitle("mockInterview", emptyOverview), "No mock interview sessions yet");
  });

  it("maps populated and partial accounts accurately without recalculating backend overallScore", () => {
    const partialOverview = {
      period: "week",
      overall: {
        overallScore: 73.34,
        scoredModulesCount: 2,
        totalModules: 4,
      },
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
        testsCompleted: 0,
        uniqueTestsCompleted: 0,
        totalAvailableTests: 6,
        averageScore: null,
        bestScore: null,
      },
      mockInterview: {
        totalSessions: 2,
        completedSessions: 1,
        inProgressSessions: 1,
        averageScore: 80.0,
        latestScore: 80.0,
      },
      resume: {
        totalResumes: 1,
        totalAnalyses: 0,
        latestAtsScore: null,
        bestAtsScore: null,
      },
      activityStreak: {
        currentStreakDays: 1,
        longestStreakDays: 3,
        activeDaysInPeriod: 2,
      },
      recentActivity: [{ module: "CODING", title: "Two Sum" }],
    };

    assert.equal(hasDashboardActivity(partialOverview), true);

    const cards = buildDashboardStatCards(partialOverview, "week");
    assert.equal(cards[0].value, "73.34");
    assert.equal(cards[0].badge, "2/4 modules");
    assert.equal(cards[1].value, "1");
    assert.equal(cards[1].suffix, " / 15 solved");
    assert.equal(cards[1].badge, "66.67% acc.");
    assert.ok(cards[1].footer.includes("1 pending"));
    assert.equal(cards[2].value, "1");
    assert.equal(cards[2].suffix, " day");
    assert.ok(cards[2].footer.includes("2 active (This Week)"));

    assert.equal(
      getModuleDetailSubtitle("resume", partialOverview),
      "0 analyses · 1 PDF · Latest —"
    );
    assert.equal(
      getModuleDetailSubtitle("coding", partialOverview),
      "1 solved · 2/3 accepted (4 total)"
    );
    assert.equal(
      getModuleDetailSubtitle("mockInterview", partialOverview),
      "1 completed · Avg 80.00/100 · 1 in progress"
    );
  });
});
