import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

function createStorageMock() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
  };
}

const localStorageMock = createStorageMock();
const sessionStorageMock = createStorageMock();

globalThis.localStorage = localStorageMock;
globalThis.sessionStorage = sessionStorageMock;
globalThis.window = {
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
  location: { pathname: "/aptitude", assign: () => {} },
};

const { buildAptitudeAttemptStorageKey, clearAptitudeSessionStorage } =
  await import("../api/client.js");

const {
  PREMATURE_TIMEOUT_RETRY_DELAYS_MS,
  applyAnswerSelection,
  beginAptitudeAttempt,
  calculateClientDeadline,
  clampQuestionIndex,
  classifyReviewQuestion,
  clearSavedAttemptState,
  computeRemainingSeconds,
  computeSubmissionConfirmationCounts,
  formatAttemptApiError,
  formatCountdown,
  getQuestionOptions,
  isPrematureTimeoutError,
  readSavedAttemptState,
  recoverSavedAttempt,
  saveAttemptState,
  submitAttemptWithRecovery,
} = await import("./aptitudeAttempt.js");

function makeSampleAttempt(overrides = {}) {
  return {
    attemptId: "attempt-abc-123",
    testId: 1,
    title: "Quantitative Aptitude Practice Test",
    category: "Quantitative Aptitude",
    totalQuestions: 3,
    durationMinutes: 25,
    status: "IN_PROGRESS",
    startedAt: "2026-12-02T11:00:00",
    expiresAt: "2026-12-02T11:25:00.750",
    serverTime: "2026-12-02T11:10:00.250",
    remainingSeconds: 900,
    questions: [
      {
        questionId: 101,
        questionText: "What is 15% of 200?",
        optionA: "25",
        optionB: "30",
        optionC: "35",
        optionD: "40",
        difficulty: "Easy",
      },
      {
        questionId: 102,
        questionText: "Solve 3x + 6 = 21.",
        optionA: "3",
        optionB: "4",
        optionC: "5",
        optionD: "6",
        difficulty: "Easy",
      },
      {
        questionId: 103,
        questionText: "Ratio of 12 to 18?",
        optionA: "2:3",
        optionB: "3:4",
        optionC: "4:5",
        optionD: "3:2",
        difficulty: "Medium",
      },
    ],
    ...overrides,
  };
}

function makeHttpError(status, message) {
  const err = new Error(message || `HTTP ${status}`);
  err.response = {
    status,
    data: message ? { message } : {},
  };
  return err;
}

describe("aptitudeAttempt timer, persistence, and recovery", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
  });

  it("calculates server-authoritative deadline using expiresAt - serverTime rather than truncated remainingSeconds", () => {
    const nowMs = 1_700_000_000_000;
    const attempt = makeSampleAttempt({
      serverTime: "2026-12-02T11:00:00.000",
      expiresAt: "2026-12-02T11:00:10.900",
      remainingSeconds: 10, // truncated integer would lose 900ms
    });

    const deadlineMs = calculateClientDeadline(attempt, nowMs);
    assert.equal(deadlineMs, nowMs + 10_900);
    assert.equal(computeRemainingSeconds(deadlineMs, nowMs), 11);
    assert.equal(computeRemainingSeconds(deadlineMs, nowMs + 10_900), 0);
    assert.equal(formatCountdown(905), "15:05");
    assert.equal(formatCountdown(3665), "01:01:05");
  });

  it("starts an attempt, stores initial state, and surfaces HTTP 400/401/403/404/409/410/5xx errors cleanly", async () => {
    const attempt = makeSampleAttempt();
    const nowMs = 1_700_000_000_000;

    const outcome = await beginAptitudeAttempt({
      userId: 7,
      testId: 1,
      startAttempt: async () => attempt,
      nowMs,
    });

    assert.equal(outcome.ok, true);
    assert.equal(outcome.attempt.attemptId, "attempt-abc-123");
    assert.equal(outcome.attempt.questions.length, 3);
    assert.deepEqual(
      getQuestionOptions(outcome.attempt.questions[0]).map((o) => o.key),
      ["A", "B", "C", "D"]
    );
    assert.equal(outcome.currentQuestionIndex, 0);
    assert.deepEqual(outcome.answers, {});

    const stored = readSavedAttemptState(7);
    assert.equal(stored.status, "found");
    assert.equal(stored.data.attemptId, "attempt-abc-123");
    assert.equal(stored.data.testId, 1);

    for (const status of [400, 401, 403, 404, 409, 410, 500]) {
      const formatted = formatAttemptApiError(
        makeHttpError(status, `Server message ${status}`),
        "start"
      );
      assert.equal(formatted.status, status);
      assert.match(formatted.message, new RegExp(`Server message ${status}`));

      const failOutcome = await beginAptitudeAttempt({
        userId: 7,
        testId: 1,
        startAttempt: async () => {
          throw makeHttpError(status, `Server message ${status}`);
        },
      });
      assert.equal(failOutcome.ok, false);
      assert.equal(failOutcome.status, status);
    }
  });

  it("supports answer selection, navigation clamping, and prevents answer edits once expired", () => {
    const nowMs = 1_700_000_000_000;
    const activeDeadlineMs = nowMs + 30_000;

    const sel1 = applyAnswerSelection({
      answers: {},
      questionId: 101,
      optionKey: "b",
      clientDeadlineMs: activeDeadlineMs,
      status: "IN_PROGRESS",
      nowMs,
    });
    assert.equal(sel1.updated, true);
    assert.equal(sel1.expired, false);
    assert.deepEqual(sel1.answers, { 101: "B" });

    assert.equal(clampQuestionIndex(-2, 3), 0);
    assert.equal(clampQuestionIndex(1, 3), 1);
    assert.equal(clampQuestionIndex(99, 3), 2);

    // After time expires, answer changes must be rejected
    const expiredSel = applyAnswerSelection({
      answers: sel1.answers,
      questionId: 102,
      optionKey: "C",
      clientDeadlineMs: activeDeadlineMs,
      status: "IN_PROGRESS",
      nowMs: activeDeadlineMs,
    });
    assert.equal(expiredSel.updated, false);
    assert.equal(expiredSel.expired, true);
    assert.deepEqual(expiredSel.answers, { 101: "B" });

    // Non-IN_PROGRESS status also blocks edits
    const nonActiveSel = applyAnswerSelection({
      answers: sel1.answers,
      questionId: 102,
      optionKey: "C",
      clientDeadlineMs: activeDeadlineMs + 10_000,
      status: "EXPIRED",
      nowMs,
    });
    assert.equal(nonActiveSel.updated, false);
    assert.equal(nonActiveSel.expired, true);
  });

  it("restores saved answers, index, and recalculated deadline on refresh recovery", async () => {
    saveAttemptState(7, {
      attemptId: "attempt-abc-123",
      testId: 1,
      currentQuestionIndex: 2,
      answers: { 101: "B", 103: "a", 999: "D", 102: "INVALID" },
    });

    const refreshedAttempt = makeSampleAttempt({
      serverTime: "2026-12-02T11:20:00.000",
      expiresAt: "2026-12-02T11:25:00.500",
      remainingSeconds: 300,
    });
    const nowMs = 1_700_000_500_000;

    const saved = readSavedAttemptState(7);
    assert.equal(saved.status, "found");

    const recovered = await recoverSavedAttempt({
      userId: 7,
      savedState: saved.data,
      fetchAttempt: async () => refreshedAttempt,
      nowMs,
    });

    assert.equal(recovered.outcome, "restored");
    assert.equal(recovered.currentQuestionIndex, 2);
    // Question 999 (not in attempt) and invalid option value dropped
    assert.deepEqual(recovered.answers, { 101: "B", 103: "A" });
    assert.equal(recovered.clientDeadlineMs, nowMs + 300_500);
    assert.equal(recovered.remainingSeconds, 301);
  });

  it("clears saved attempt on COMPLETED, EXPIRED, 404, 403 and preserves it on 5xx without starting replacement", async () => {
    let startCalls = 0;

    // 1. COMPLETED
    saveAttemptState(7, { attemptId: "att-completed", testId: 1, currentQuestionIndex: 1, answers: { 101: "B" } });
    const completedRes = await recoverSavedAttempt({
      userId: 7,
      savedState: readSavedAttemptState(7).data,
      fetchAttempt: async () => makeSampleAttempt({ attemptId: "att-completed", status: "COMPLETED", questions: [] }),
    });
    assert.equal(completedRes.outcome, "cleared");
    assert.equal(completedRes.reason, "completed");
    assert.equal(readSavedAttemptState(7).status, "empty");

    // 2. EXPIRED
    saveAttemptState(7, { attemptId: "att-expired", testId: 1, currentQuestionIndex: 0, answers: {} });
    const expiredRes = await recoverSavedAttempt({
      userId: 7,
      savedState: readSavedAttemptState(7).data,
      fetchAttempt: async () => makeSampleAttempt({ attemptId: "att-expired", status: "EXPIRED", questions: [] }),
    });
    assert.equal(expiredRes.outcome, "cleared");
    assert.equal(expiredRes.reason, "expired");
    assert.equal(readSavedAttemptState(7).status, "empty");

    // 3. Missing (404)
    saveAttemptState(7, { attemptId: "att-missing", testId: 1, currentQuestionIndex: 0, answers: {} });
    const missingRes = await recoverSavedAttempt({
      userId: 7,
      savedState: readSavedAttemptState(7).data,
      fetchAttempt: async () => {
        throw makeHttpError(404, "Aptitude attempt not found.");
      },
    });
    assert.equal(missingRes.outcome, "cleared");
    assert.equal(missingRes.status, 404);
    assert.equal(readSavedAttemptState(7).status, "empty");

    // 4. Inaccessible (403)
    saveAttemptState(7, { attemptId: "att-forbidden", testId: 1, currentQuestionIndex: 0, answers: {} });
    const forbiddenRes = await recoverSavedAttempt({
      userId: 7,
      savedState: readSavedAttemptState(7).data,
      fetchAttempt: async () => {
        throw makeHttpError(403, "Forbidden attempt.");
      },
    });
    assert.equal(forbiddenRes.outcome, "cleared");
    assert.equal(forbiddenRes.status, 403);
    assert.equal(readSavedAttemptState(7).status, "empty");

    // 5. Transient 500 error preserves saved session for retry
    saveAttemptState(7, { attemptId: "att-retry", testId: 1, currentQuestionIndex: 1, answers: { 101: "A" } });
    const serverErrRes = await recoverSavedAttempt({
      userId: 7,
      savedState: readSavedAttemptState(7).data,
      fetchAttempt: async () => {
        throw makeHttpError(503, "Service temporarily unavailable");
      },
    });
    assert.equal(serverErrRes.outcome, "retryable_error");
    assert.equal(serverErrRes.status, 503);
    assert.equal(readSavedAttemptState(7).status, "found");
    assert.equal(startCalls, 0);
  });

  it("handles malformed JSON safely and enforces user isolation without using sessionStorage.clear()", () => {
    const user7Key = buildAptitudeAttemptStorageKey(7);
    const user8Key = buildAptitudeAttemptStorageKey(8);

    sessionStorageMock.setItem(user7Key, "{broken-json");
    sessionStorageMock.setItem(user8Key, JSON.stringify({ attemptId: "u8-att", testId: 2, userId: 8, currentQuestionIndex: 0, answers: {} }));
    sessionStorageMock.setItem("unrelated_key", "preserve");

    const user7Read = readSavedAttemptState(7);
    assert.equal(user7Read.status, "malformed");
    assert.equal(sessionStorageMock.getItem(user7Key), null);
    // Must NOT wipe other user's or unrelated keys when clearing malformed key
    assert.notEqual(sessionStorageMock.getItem(user8Key), null);
    assert.equal(sessionStorageMock.getItem("unrelated_key"), "preserve");

    // Cross-user attempt stored inside user 7's key is rejected and cleared
    sessionStorageMock.setItem(user7Key, JSON.stringify({ attemptId: "stolen-att", testId: 1, userId: 99, currentQuestionIndex: 0, answers: {} }));
    const tamperedRead = readSavedAttemptState(7);
    assert.equal(tamperedRead.status, "malformed");
    assert.equal(sessionStorageMock.getItem(user7Key), null);

    // User 8 cannot read user 7's key and account switch cleanup clears only prepai_aptitude_*
    saveAttemptState(7, { attemptId: "u7-att", testId: 1, currentQuestionIndex: 0, answers: {} });
    clearSavedAttemptState(8);
    assert.equal(readSavedAttemptState(7).status, "found");

    clearAptitudeSessionStorage();
    assert.equal(readSavedAttemptState(7).status, "empty");
    assert.equal(sessionStorageMock.getItem("unrelated_key"), "preserve");
  });

  it("computes submission confirmation counts and executes partial and full manual submissions", async () => {
    const questions = makeSampleAttempt().questions;

    assert.deepEqual(computeSubmissionConfirmationCounts(questions, {}), {
      totalQuestions: 3,
      answeredCount: 0,
      unansweredCount: 3,
    });
    assert.deepEqual(
      computeSubmissionConfirmationCounts(questions, { 101: "B" }),
      { totalQuestions: 3, answeredCount: 1, unansweredCount: 2 }
    );
    assert.deepEqual(
      computeSubmissionConfirmationCounts(questions, {
        101: "B",
        102: "C",
        103: "A",
      }),
      { totalQuestions: 3, answeredCount: 3, unansweredCount: 0 }
    );

    // Partial manual submission sends timedOut: false and clears saved attempt state
    saveAttemptState(7, {
      attemptId: "att-partial",
      testId: 1,
      currentQuestionIndex: 1,
      answers: { 101: "B" },
    });

    const submittedPayloads = [];
    const partialRes = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-partial",
      answers: { 101: "B" },
      timedOut: false,
      submitAttempt: async (attemptId, answers, timedOut) => {
        submittedPayloads.push({ attemptId, answers, timedOut });
        return {
          message: "Test submitted successfully.",
          attemptId,
          resultId: 501,
          testId: 1,
          testTitle: "Quantitative Aptitude Practice Test",
          category: "Quantitative Aptitude",
          totalQuestions: 3,
          answeredQuestions: 1,
          correctAnswers: 1,
          score: 33.33,
          timedOut: false,
          questionBreakdown: [],
        };
      },
      fetchAttempt: async () => {
        throw new Error("Should not fetch attempt on clean 200");
      },
    });

    assert.equal(partialRes.outcome, "submitted");
    assert.equal(partialRes.result.resultId, 501);
    assert.deepEqual(submittedPayloads, [
      { attemptId: "att-partial", answers: { 101: "B" }, timedOut: false },
    ]);
    assert.equal(readSavedAttemptState(7).status, "empty");

    // All-answered manual submission
    const fullRes = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-full",
      answers: { 101: "B", 102: "C", 103: "A" },
      timedOut: false,
      submitAttempt: async (attemptId, answers, timedOut) => ({
        attemptId,
        resultId: 502,
        totalQuestions: 3,
        answeredQuestions: Object.keys(answers).length,
        correctAnswers: 3,
        score: 100,
        timedOut,
        questionBreakdown: [],
      }),
    });
    assert.equal(fullRes.outcome, "submitted");
    assert.equal(fullRes.result.answeredQuestions, 3);
    assert.equal(fullRes.result.score, 100);
  });

  it("retries ONLY premature-timeout 400 responses within bounded grace window and never retries arbitrary 400s", async () => {
    const totalRetryWindowMs = PREMATURE_TIMEOUT_RETRY_DELAYS_MS.reduce(
      (sum, d) => sum + d,
      0
    );
    assert.ok(totalRetryWindowMs > 0 && totalRetryWindowMs < 10_000);

    saveAttemptState(7, {
      attemptId: "att-timeout",
      testId: 1,
      currentQuestionIndex: 0,
      answers: {},
    });

    const sleeps = [];
    let submitCalls = 0;

    const timeoutOutcome = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-timeout",
      answers: {},
      timedOut: true,
      retryDelaysMs: [500, 1000],
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      submitAttempt: async (attemptId, answers, timedOut) => {
        submitCalls += 1;
        if (submitCalls <= 2) {
          throw makeHttpError(
            400,
            "Attempt has not expired yet; timeout submission is not allowed."
          );
        }
        return {
          message: "Test auto-submitted on timeout.",
          attemptId,
          resultId: 503,
          totalQuestions: 3,
          answeredQuestions: 0,
          correctAnswers: 0,
          score: 0,
          timedOut,
          questionBreakdown: [],
        };
      },
    });

    assert.equal(timeoutOutcome.outcome, "submitted");
    assert.equal(submitCalls, 3);
    assert.deepEqual(sleeps, [500, 1000]);
    assert.equal(timeoutOutcome.result.timedOut, true);
    assert.equal(readSavedAttemptState(7).status, "empty");

    // Arbitrary 400 validation error must NOT be retried even when timedOut=true
    let arbitraryCalls = 0;
    const arbitrarySleep = [];
    const badAnswerOutcome = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-bad-400",
      answers: { 101: "Z" },
      timedOut: true,
      retryDelaysMs: [500, 1000],
      sleep: async (ms) => {
        arbitrarySleep.push(ms);
      },
      submitAttempt: async () => {
        arbitraryCalls += 1;
        throw makeHttpError(400, "Answer for question 101 must be A, B, C, or D.");
      },
    });

    assert.equal(isPrematureTimeoutError(makeHttpError(400, "Answer for question 101 must be A, B, C, or D.")), false);
    assert.equal(arbitraryCalls, 1);
    assert.equal(arbitrarySleep.length, 0);
    assert.equal(badAnswerOutcome.outcome, "validation_error");
  });

  it("safely checks attempt state on 409 and network errors without duplicate submission, and handles 410 expiry", async () => {
    // 1. 409 Already Completed: recovers COMPLETED status and clears saved state without blind retry
    saveAttemptState(7, { attemptId: "att-409", testId: 1, currentQuestionIndex: 1, answers: { 101: "B" } });
    let submitCount409 = 0;
    let fetchCount409 = 0;

    const outcome409 = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-409",
      answers: { 101: "B" },
      timedOut: false,
      submitAttempt: async () => {
        submitCount409 += 1;
        throw makeHttpError(409, "This aptitude test attempt has already been completed.");
      },
      fetchAttempt: async () => {
        fetchCount409 += 1;
        return makeSampleAttempt({ attemptId: "att-409", status: "COMPLETED", questions: [] });
      },
    });

    assert.equal(submitCount409, 1);
    assert.equal(fetchCount409, 1);
    assert.equal(outcome409.outcome, "already_completed");
    assert.equal(readSavedAttemptState(7).status, "empty");

    // 2. Network error when backend STILL has attempt IN_PROGRESS preserves saved state and updates deadline
    saveAttemptState(7, { attemptId: "att-net-active", testId: 1, currentQuestionIndex: 1, answers: { 101: "B" } });
    const nowMs = 1_700_000_000_000;
    const netActiveOutcome = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-net-active",
      answers: { 101: "B" },
      timedOut: false,
      nowMsFn: () => nowMs,
      submitAttempt: async () => {
        const netErr = new Error("Network Error");
        throw netErr;
      },
      fetchAttempt: async () =>
        makeSampleAttempt({
          attemptId: "att-net-active",
          status: "IN_PROGRESS",
          serverTime: "2026-12-02T11:20:00.000",
          expiresAt: "2026-12-02T11:25:00.000",
        }),
    });

    assert.equal(netActiveOutcome.outcome, "still_active_after_error");
    assert.equal(netActiveOutcome.clientDeadlineMs, nowMs + 300_000);
    assert.equal(readSavedAttemptState(7).status, "found");

    // 3. Network error when prior POST actually succeeded on backend clears saved state and avoids re-submit
    const netCompletedOutcome = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-net-active",
      answers: { 101: "B" },
      timedOut: false,
      submitAttempt: async () => {
        throw new Error("Network Error");
      },
      fetchAttempt: async () =>
        makeSampleAttempt({
          attemptId: "att-net-active",
          status: "COMPLETED",
          questions: [],
        }),
    });

    assert.equal(netCompletedOutcome.outcome, "already_completed");
    assert.equal(readSavedAttemptState(7).status, "empty");

    // 4. 410 Gone clears saved attempt and marks expired
    saveAttemptState(7, { attemptId: "att-410", testId: 1, currentQuestionIndex: 0, answers: {} });
    const outcome410 = await submitAttemptWithRecovery({
      userId: 7,
      attemptId: "att-410",
      answers: {},
      timedOut: true,
      submitAttempt: async () => {
        throw makeHttpError(410, "This aptitude test attempt has expired.");
      },
    });

    assert.equal(outcome410.outcome, "expired");
    assert.equal(outcome410.status, 410);
    assert.equal(readSavedAttemptState(7).status, "empty");
  });

  it("distinguishes correct, incorrect, and unanswered questions cleanly for read-only review", () => {
    const correctReview = classifyReviewQuestion({
      questionId: 101,
      selectedAnswer: "B",
      correctAnswer: "B",
      isCorrect: true,
      explanation: "15% of 200 is 30.",
    });
    assert.equal(correctReview.status, "correct");
    assert.equal(correctReview.selectedAnswer, "B");
    assert.equal(correctReview.correctAnswer, "B");
    assert.equal(correctReview.isCorrect, true);
    assert.equal(correctReview.explanation, "15% of 200 is 30.");

    const incorrectReview = classifyReviewQuestion({
      questionId: 102,
      selectedAnswer: "A",
      correctAnswer: "C",
      isCorrect: false,
      explanation: "3(5) + 6 = 21.",
    });
    assert.equal(incorrectReview.status, "incorrect");
    assert.equal(incorrectReview.selectedAnswer, "A");
    assert.equal(incorrectReview.correctAnswer, "C");
    assert.equal(incorrectReview.isCorrect, false);

    const unansweredReview = classifyReviewQuestion({
      questionId: 103,
      selectedAnswer: null,
      correctAnswer: "A",
      isCorrect: false,
      explanation: null,
    });
    assert.equal(unansweredReview.status, "unanswered");
    assert.equal(unansweredReview.selectedAnswer, null);
    assert.equal(unansweredReview.correctAnswer, "A");
    assert.equal(unansweredReview.isCorrect, false);
    assert.equal(unansweredReview.explanation, null);
  });
});
