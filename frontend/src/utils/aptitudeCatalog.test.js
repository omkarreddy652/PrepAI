import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildCategorySummaries,
  computeAptitudeStats,
  filterAptitudeTests,
  formatCompletedDate,
  formatPercentage,
  getCategoryVisualMeta,
  isLegacyResult,
} from "./aptitudeCatalog.js";

const SAMPLE_BACKEND_TESTS = [
  {
    testId: 1,
    title: "Quantitative Aptitude Practice Test",
    description: "Core arithmetic and percentages",
    category: "Quantitative Aptitude",
    totalQuestions: 20,
    durationMinutes: 30,
  },
  {
    testId: 41,
    title: "Quantitative Aptitude — Intermediate & Advanced",
    description: "Advanced numerical problems",
    category: "Quantitative Aptitude",
    totalQuestions: 20,
    durationMinutes: 25,
  },
  {
    testId: 42,
    title: "Logical Reasoning Practice Test",
    description: "Series and deductions",
    category: "Logical Reasoning",
    totalQuestions: 20,
    durationMinutes: 25,
  },
  {
    testId: 43,
    title: "Verbal Ability Practice Test",
    description: "Grammar and comprehension",
    category: "Verbal Ability",
    totalQuestions: 20,
    durationMinutes: 20,
  },
];

describe("aptitudeCatalog utilities", () => {
  it("derives categories dynamically from backend tests without hardcoding", () => {
    const categories = buildCategorySummaries(SAMPLE_BACKEND_TESTS);
    assert.deepEqual(
      categories.map((c) => ({ name: c.name, testCount: c.testCount })),
      [
        { name: "Quantitative Aptitude", testCount: 2 },
        { name: "Logical Reasoning", testCount: 1 },
        { name: "Verbal Ability", testCount: 1 },
      ]
    );

    const customCategories = buildCategorySummaries([
      { testId: 99, title: "Data Prep", category: "Data Interpretation" },
    ]);
    assert.equal(customCategories.length, 1);
    assert.equal(customCategories[0].name, "Data Interpretation");
    assert.equal(customCategories[0].testCount, 1);
    assert.ok(["purple", "blue", "green", "orange"].includes(getCategoryVisualMeta("Data Interpretation", 0).color));
  });

  it("filters tests by exact backend category and search term", () => {
    const all = filterAptitudeTests(SAMPLE_BACKEND_TESTS, { search: "", category: "All" });
    assert.equal(all.length, 4);

    const quant = filterAptitudeTests(SAMPLE_BACKEND_TESTS, {
      search: "",
      category: "Quantitative Aptitude",
    });
    assert.equal(quant.length, 2);
    assert.ok(quant.every((t) => t.category === "Quantitative Aptitude"));

    const searched = filterAptitudeTests(SAMPLE_BACKEND_TESTS, {
      search: "intermediate",
      category: "Quantitative Aptitude",
    });
    assert.deepEqual(searched.map((t) => t.testId), [41]);

    const none = filterAptitudeTests(SAMPLE_BACKEND_TESTS, {
      search: "nonexistent-topic",
      category: "All",
    });
    assert.equal(none.length, 0);
  });

  it("computes dashboard statistics safely with zero results without producing NaN", () => {
    const zeroStats = computeAptitudeStats(SAMPLE_BACKEND_TESTS, []);
    assert.equal(zeroStats.availableTests, 4);
    assert.equal(zeroStats.testsCompleted, 0);
    assert.equal(zeroStats.averageScore, null);
    assert.equal(zeroStats.bestScore, null);
    assert.equal(formatPercentage(zeroStats.averageScore), "—");
    assert.equal(formatPercentage(zeroStats.bestScore), "—");
  });

  it("computes dashboard statistics accurately from non-empty and mixed results", () => {
    const results = [
      { resultId: 1, attemptId: null, score: 80.0 },
      { resultId: 2, attemptId: "uuid-123", score: 65.5 },
      { resultId: 3, attemptId: "uuid-456", score: 0 },
      { resultId: 4, attemptId: null, score: null },
    ];
    const stats = computeAptitudeStats(SAMPLE_BACKEND_TESTS, results);
    assert.equal(stats.availableTests, 4);
    assert.equal(stats.testsCompleted, 4);
    assert.equal(Number(stats.averageScore.toFixed(2)), 48.5);
    assert.equal(stats.bestScore, 80);
    assert.equal(formatPercentage(stats.averageScore), "48.5%");
    assert.equal(formatPercentage(stats.bestScore), "80%");
  });

  it("detects legacy results with attemptId null and formats completion dates safely", () => {
    assert.equal(isLegacyResult({ resultId: 1, attemptId: null }), true);
    assert.equal(isLegacyResult({ resultId: 2, attemptId: "" }), true);
    assert.equal(isLegacyResult({ resultId: 3 }), true);
    assert.equal(isLegacyResult({ resultId: 4, attemptId: "a1b2c3d4" }), false);

    assert.equal(formatCompletedDate(null), "Date unavailable");
    assert.notEqual(formatCompletedDate("2026-12-01T10:30:00"), "Date unavailable");
  });
});
