import {
  buildAptitudeAttemptStorageKey,
  normalizeApiError,
} from "../api/client.js";

const VALID_OPTION_KEYS = ["A", "B", "C", "D"];

function getSessionStorageSafe() {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage;
    }
    if (typeof globalThis !== "undefined" && globalThis.sessionStorage) {
      return globalThis.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function hasValidUserId(userId) {
  return (
    userId !== null &&
    userId !== undefined &&
    String(userId).trim() !== ""
  );
}

/**
 * Parses a backend ISO datetime string into epoch milliseconds.
 */
export function parseIsoTimestamp(value) {
  if (!value || typeof value !== "string") {
    return null;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Calculates the client deadline timestamp using backend serverTime vs expiresAt:
 *   clientDeadline = nowMs + (expiresAt - serverTime)
 * Falls back to remainingSeconds only when timestamps are missing or unparseable.
 */
export function calculateClientDeadline(attempt, nowMs = Date.now()) {
  if (!attempt || typeof attempt !== "object") {
    return nowMs;
  }

  const normalizedStatus = String(attempt.status ?? "").trim().toUpperCase();
  if (normalizedStatus && normalizedStatus !== "IN_PROGRESS") {
    return nowMs;
  }

  const expiresAtMs = parseIsoTimestamp(attempt.expiresAt);
  const serverTimeMs = parseIsoTimestamp(attempt.serverTime);

  if (expiresAtMs !== null && serverTimeMs !== null) {
    const serverRemainingMs = Math.max(0, expiresAtMs - serverTimeMs);
    return nowMs + serverRemainingMs;
  }

  const fallbackSeconds = Number(attempt.remainingSeconds ?? 0);
  if (Number.isFinite(fallbackSeconds) && fallbackSeconds > 0) {
    return nowMs + fallbackSeconds * 1000;
  }

  return nowMs;
}

export function computeRemainingMs(clientDeadlineMs, nowMs = Date.now()) {
  if (
    clientDeadlineMs === null ||
    clientDeadlineMs === undefined ||
    !Number.isFinite(clientDeadlineMs)
  ) {
    return 0;
  }
  return Math.max(0, clientDeadlineMs - nowMs);
}

export function computeRemainingSeconds(clientDeadlineMs, nowMs = Date.now()) {
  const remainingMs = computeRemainingMs(clientDeadlineMs, nowMs);
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

export function formatCountdown(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getQuestionOptions(question) {
  if (!question || typeof question !== "object") {
    return [];
  }
  return [
    { key: "A", text: question.optionA },
    { key: "B", text: question.optionB },
    { key: "C", text: question.optionC },
    { key: "D", text: question.optionD },
  ].filter(
    (option) =>
      option.text !== null &&
      option.text !== undefined &&
      String(option.text).trim() !== ""
  );
}

export function clampQuestionIndex(index, questionCount) {
  if (!Number.isFinite(questionCount) || questionCount <= 0) {
    return 0;
  }
  const parsed = Number.parseInt(index, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return Math.min(parsed, questionCount - 1);
}

export function sanitizeAnswers(rawAnswers) {
  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    return {};
  }

  const sanitized = {};
  Object.entries(rawAnswers).forEach(([questionId, optionKey]) => {
    const normalizedKey = String(optionKey ?? "").trim().toUpperCase();
    if (VALID_OPTION_KEYS.includes(normalizedKey)) {
      sanitized[String(questionId)] = normalizedKey;
    }
  });
  return sanitized;
}

export function sanitizeAnswersForQuestions(rawAnswers, questions) {
  const sanitized = sanitizeAnswers(rawAnswers);
  if (!Array.isArray(questions) || questions.length === 0) {
    return {};
  }

  const validQuestionIds = new Set(
    questions
      .map((question) => question?.questionId)
      .filter((id) => id !== null && id !== undefined)
      .map((id) => String(id))
  );

  const filtered = {};
  Object.entries(sanitized).forEach(([questionId, optionKey]) => {
    if (validQuestionIds.has(String(questionId))) {
      filtered[String(questionId)] = optionKey;
    }
  });
  return filtered;
}

export function clearSavedAttemptState(userId) {
  if (!hasValidUserId(userId)) {
    return;
  }
  const storage = getSessionStorageSafe();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(buildAptitudeAttemptStorageKey(userId));
  } catch {
    // Ignore storage removal errors.
  }
}

/**
 * Reads and validates the user-scoped aptitude attempt snapshot from sessionStorage.
 * Returns:
 * - { status: "empty", data: null }
 * - { status: "malformed", data: null } (after clearing only the user's attempt key)
 * - { status: "found", data: { attemptId, testId, userId, currentQuestionIndex, answers } }
 */
export function readSavedAttemptState(userId) {
  if (!hasValidUserId(userId)) {
    return { status: "empty", data: null };
  }

  const storage = getSessionStorageSafe();
  if (!storage) {
    return { status: "empty", data: null };
  }

  const key = buildAptitudeAttemptStorageKey(userId);
  let raw;
  try {
    raw = storage.getItem(key);
  } catch {
    return { status: "empty", data: null };
  }

  if (!raw) {
    return { status: "empty", data: null };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      clearSavedAttemptState(userId);
      return { status: "malformed", data: null };
    }

    const attemptId =
      typeof parsed.attemptId === "string" ? parsed.attemptId.trim() : "";
    if (!attemptId) {
      clearSavedAttemptState(userId);
      return { status: "malformed", data: null };
    }

    if (
      hasValidUserId(parsed.userId) &&
      String(parsed.userId) !== String(userId)
    ) {
      clearSavedAttemptState(userId);
      return { status: "malformed", data: null };
    }

    const testId =
      parsed.testId !== null &&
      parsed.testId !== undefined &&
      Number.isFinite(Number(parsed.testId))
        ? Number(parsed.testId)
        : null;

    const currentQuestionIndex = Number.isInteger(parsed.currentQuestionIndex)
      ? Math.max(0, parsed.currentQuestionIndex)
      : 0;

    return {
      status: "found",
      data: {
        attemptId,
        testId,
        userId,
        currentQuestionIndex,
        answers: sanitizeAnswers(parsed.answers),
      },
    };
  } catch {
    clearSavedAttemptState(userId);
    return { status: "malformed", data: null };
  }
}

export function saveAttemptState(
  userId,
  { attemptId, testId, currentQuestionIndex = 0, answers = {} }
) {
  if (!hasValidUserId(userId) || !attemptId || !String(attemptId).trim()) {
    return false;
  }

  const storage = getSessionStorageSafe();
  if (!storage) {
    return false;
  }

  const payload = {
    attemptId: String(attemptId).trim(),
    testId:
      testId !== null && testId !== undefined && Number.isFinite(Number(testId))
        ? Number(testId)
        : null,
    userId,
    currentQuestionIndex: Number.isInteger(currentQuestionIndex)
      ? Math.max(0, currentQuestionIndex)
      : 0,
    answers: sanitizeAnswers(answers),
  };

  try {
    storage.setItem(
      buildAptitudeAttemptStorageKey(userId),
      JSON.stringify(payload)
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalizes 400, 401, 403, 404, 409, 410, and 5xx responses for attempt start/recovery.
 */
export function formatAttemptApiError(error, action = "start") {
  const normalized = normalizeApiError(error);
  const status = normalized.status;

  if (status === 400) {
    return {
      status,
      shouldClearSaved: true,
      message:
        normalized.message ||
        "The aptitude attempt request was invalid.",
    };
  }

  if (status === 401) {
    return {
      status,
      shouldClearSaved: true,
      message:
        normalized.message ||
        "Authentication required. Please sign in again.",
    };
  }

  if (status === 403) {
    return {
      status,
      shouldClearSaved: true,
      message:
        normalized.message ||
        "You do not have permission to access this aptitude attempt.",
    };
  }

  if (status === 404) {
    return {
      status,
      shouldClearSaved: true,
      message:
        normalized.message ||
        (action === "recover"
          ? "Your saved aptitude attempt could not be found."
          : "Selected aptitude test could not be found."),
    };
  }

  if (status === 409) {
    return {
      status,
      shouldClearSaved: action === "recover",
      message:
        normalized.message ||
        "This attempt state conflicted with the server. Please start a fresh attempt.",
    };
  }

  if (status === 410) {
    return {
      status,
      shouldClearSaved: true,
      message:
        normalized.message ||
        "This aptitude attempt has expired and is no longer active.",
    };
  }

  if (status >= 500) {
    return {
      status,
      shouldClearSaved: false,
      message:
        normalized.message ||
        "A server error occurred while contacting the aptitude service. Please try again.",
    };
  }

  return {
    status,
    shouldClearSaved: false,
    message: normalized.message,
  };
}

/**
 * Selects an answer option if the attempt is still within its server-calculated deadline.
 * Returns { updated: false, answers } when expired or invalid.
 */
export function applyAnswerSelection({
  answers,
  questionId,
  optionKey,
  clientDeadlineMs,
  status = "IN_PROGRESS",
  nowMs = Date.now(),
}) {
  const normalizedStatus = String(status ?? "").trim().toUpperCase();
  if (normalizedStatus !== "IN_PROGRESS") {
    return { updated: false, expired: true, answers };
  }
  if (computeRemainingMs(clientDeadlineMs, nowMs) <= 0) {
    return { updated: false, expired: true, answers };
  }
  const normalizedOption = String(optionKey ?? "").trim().toUpperCase();
  if (!VALID_OPTION_KEYS.includes(normalizedOption)) {
    return { updated: false, expired: false, answers };
  }
  return {
    updated: true,
    expired: false,
    answers: {
      ...(answers && typeof answers === "object" ? answers : {}),
      [String(questionId)]: normalizedOption,
    },
  };
}

/**
 * Starts an aptitude attempt for an authenticated user and persists initial state.
 */
export async function beginAptitudeAttempt({
  userId,
  testId,
  startAttempt,
  nowMs = Date.now(),
}) {
  if (!hasValidUserId(userId)) {
    return {
      ok: false,
      message: "Authenticated user session is required before starting a test.",
    };
  }

  try {
    const attempt = await startAttempt(testId);
    const status = String(attempt?.status ?? "").trim().toUpperCase();
    const questions = Array.isArray(attempt?.questions) ? attempt.questions : [];

    if (status !== "IN_PROGRESS" || questions.length === 0) {
      clearSavedAttemptState(userId);
      return {
        ok: false,
        message: "Started attempt did not return an active question set.",
      };
    }

    const clientDeadlineMs = calculateClientDeadline(attempt, nowMs);
    const remainingSeconds = computeRemainingSeconds(clientDeadlineMs, nowMs);

    saveAttemptState(userId, {
      attemptId: attempt.attemptId,
      testId: attempt.testId ?? testId,
      currentQuestionIndex: 0,
      answers: {},
    });

    return {
      ok: true,
      attempt,
      answers: {},
      currentQuestionIndex: 0,
      clientDeadlineMs,
      remainingSeconds,
    };
  } catch (error) {
    const formatted = formatAttemptApiError(error, "start");
    return {
      ok: false,
      status: formatted.status,
      message: formatted.message,
    };
  }
}

/**
 * Verifies and recovers a saved attempt on page refresh using getAptitudeAttempt(attemptId).
 */
export async function recoverSavedAttempt({
  userId,
  savedState,
  fetchAttempt,
  nowMs = Date.now(),
}) {
  if (!hasValidUserId(userId) || !savedState?.attemptId) {
    return { outcome: "none" };
  }

  try {
    const attempt = await fetchAttempt(savedState.attemptId);
    const status = String(attempt?.status ?? "").trim().toUpperCase();

    if (status === "COMPLETED") {
      clearSavedAttemptState(userId);
      return {
        outcome: "cleared",
        reason: "completed",
        message: "Your previous aptitude attempt has already been completed.",
      };
    }

    if (status === "EXPIRED") {
      clearSavedAttemptState(userId);
      return {
        outcome: "cleared",
        reason: "expired",
        message:
          "Your previous aptitude attempt expired after reaching the server deadline.",
      };
    }

    const questions = Array.isArray(attempt?.questions) ? attempt.questions : [];
    if (status !== "IN_PROGRESS" || questions.length === 0) {
      clearSavedAttemptState(userId);
      return {
        outcome: "cleared",
        reason: "inactive",
        message: "Your saved aptitude attempt is no longer active.",
      };
    }

    const restoredAnswers = sanitizeAnswersForQuestions(
      savedState.answers,
      questions
    );
    const restoredIndex = clampQuestionIndex(
      savedState.currentQuestionIndex ?? 0,
      questions.length
    );
    const clientDeadlineMs = calculateClientDeadline(attempt, nowMs);
    const remainingSeconds = computeRemainingSeconds(clientDeadlineMs, nowMs);

    saveAttemptState(userId, {
      attemptId: attempt.attemptId,
      testId: attempt.testId ?? savedState.testId,
      currentQuestionIndex: restoredIndex,
      answers: restoredAnswers,
    });

    return {
      outcome: "restored",
      attempt,
      answers: restoredAnswers,
      currentQuestionIndex: restoredIndex,
      clientDeadlineMs,
      remainingSeconds,
    };
  } catch (error) {
    const formatted = formatAttemptApiError(error, "recover");
    if (formatted.shouldClearSaved) {
      clearSavedAttemptState(userId);
      return {
        outcome: "cleared",
        reason: "error",
        status: formatted.status,
        message: formatted.message,
      };
    }

    return {
      outcome: "retryable_error",
      status: formatted.status,
      message: formatted.message,
    };
  }
}

export const PREMATURE_TIMEOUT_RETRY_DELAYS_MS = [750, 1500, 2500];

function defaultSleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function isPrematureTimeoutError(error) {
  const normalized = normalizeApiError(error);
  if (normalized.status !== 400) {
    return false;
  }
  return /not expired yet|timeout submission is not allowed/i.test(
    normalized.message
  );
}

export function computeSubmissionConfirmationCounts(questions, answers) {
  const safeQuestions = Array.isArray(questions) ? questions : [];
  const totalQuestions = safeQuestions.length;
  const answeredCount = safeQuestions.filter((question) =>
    Boolean(answers?.[String(question?.questionId)])
  ).length;

  return {
    totalQuestions,
    answeredCount,
    unansweredCount: Math.max(0, totalQuestions - answeredCount),
  };
}

/**
 * Classifies a backend AptitudeQuestionReviewResponse item without computing scores locally.
 */
export function classifyReviewQuestion(item) {
  const selectedAnswer =
    item?.selectedAnswer !== null &&
    item?.selectedAnswer !== undefined &&
    String(item.selectedAnswer).trim() !== ""
      ? String(item.selectedAnswer).trim().toUpperCase()
      : null;

  const correctAnswer =
    item?.correctAnswer !== null &&
    item?.correctAnswer !== undefined &&
    String(item.correctAnswer).trim() !== ""
      ? String(item.correctAnswer).trim().toUpperCase()
      : null;

  const isCorrect = Boolean(item?.isCorrect ?? item?.correct);

  let status = "incorrect";
  if (isCorrect) {
    status = "correct";
  } else if (!selectedAnswer) {
    status = "unanswered";
  }

  return {
    status,
    selectedAnswer,
    correctAnswer,
    isCorrect,
    explanation:
      typeof item?.explanation === "string" && item.explanation.trim() !== ""
        ? item.explanation.trim()
        : null,
  };
}

/**
 * Submits an aptitude attempt (manual or timeout) with:
 * - Bounded retry inside the backend's 10-second grace period ONLY for premature-timeout 400s.
 * - Safe getAptitudeAttempt() verification on 409 or uncertain network/5xx errors before any retry.
 */
export async function submitAttemptWithRecovery({
  userId,
  attemptId,
  answers = {},
  timedOut = false,
  submitAttempt,
  fetchAttempt,
  retryDelaysMs = PREMATURE_TIMEOUT_RETRY_DELAYS_MS,
  sleep = defaultSleep,
  nowMsFn = () => Date.now(),
  isAborted = () => false,
}) {
  if (!hasValidUserId(userId) || !attemptId) {
    return {
      outcome: "validation_error",
      status: 400,
      message: "Missing authenticated user or attempt identifier.",
    };
  }

  const maxAttempts = timedOut ? 1 + retryDelaysMs.length : 1;
  let lastError = null;

  for (let attemptIdx = 0; attemptIdx < maxAttempts; attemptIdx += 1) {
    if (isAborted()) {
      return { outcome: "aborted" };
    }
    try {
      const result = await submitAttempt(attemptId, answers, Boolean(timedOut));
      if (isAborted()) {
        return { outcome: "aborted" };
      }
      clearSavedAttemptState(userId);
      return {
        outcome: "submitted",
        result,
      };
    } catch (error) {
      lastError = error;
      if (isAborted()) {
        return { outcome: "aborted" };
      }

      if (
        timedOut &&
        isPrematureTimeoutError(error) &&
        attemptIdx < retryDelaysMs.length
      ) {
        await sleep(retryDelaysMs[attemptIdx]);
        if (isAborted()) {
          return { outcome: "aborted" };
        }
        continue;
      }
      break;
    }
  }

  const normalized = normalizeApiError(lastError);
  const status = normalized.status;

  if (timedOut && isPrematureTimeoutError(lastError)) {
    return {
      outcome: "premature_timeout_exhausted",
      status: 400,
      message: normalized.message,
    };
  }

  if (status === 410) {
    clearSavedAttemptState(userId);
    return {
      outcome: "expired",
      status: 410,
      message: normalized.message || "This aptitude test attempt has expired.",
    };
  }

  if (status === 401) {
    return {
      outcome: "unauthorized",
      status: 401,
      message: normalized.message,
    };
  }

  if (status === 403 || status === 404) {
    clearSavedAttemptState(userId);
    return {
      outcome: "inaccessible",
      status,
      message: normalized.message,
    };
  }

  if (status === 400) {
    return {
      outcome: "validation_error",
      status: 400,
      message: normalized.message,
    };
  }

  // For 409 or uncertain network/5xx errors, check backend attempt state before retrying.
  if (typeof fetchAttempt === "function") {
    try {
      const latest = await fetchAttempt(attemptId);
      const latestStatus = String(latest?.status ?? "").trim().toUpperCase();

      if (latestStatus === "COMPLETED") {
        clearSavedAttemptState(userId);
        return {
          outcome: "already_completed",
          status,
          attempt: latest,
          message:
            status === 409
              ? normalized.message ||
                "This aptitude test attempt has already been completed."
              : "Your aptitude attempt was confirmed completed on the server.",
        };
      }

      if (latestStatus === "EXPIRED") {
        clearSavedAttemptState(userId);
        return {
          outcome: "expired",
          status: 410,
          message: "This aptitude test attempt has expired.",
        };
      }

      const nowMs = nowMsFn();
      const clientDeadlineMs = calculateClientDeadline(latest, nowMs);
      const remainingSeconds = computeRemainingSeconds(clientDeadlineMs, nowMs);

      return {
        outcome: "still_active_after_error",
        status,
        attempt: latest,
        clientDeadlineMs,
        remainingSeconds,
        message:
          normalized.message ||
          "A network or server error interrupted submission. Your attempt is still active — please retry submitting.",
      };
    } catch (fetchError) {
      const fetchNormalized = normalizeApiError(fetchError);
      if (fetchNormalized.status === 403 || fetchNormalized.status === 404) {
        clearSavedAttemptState(userId);
        return {
          outcome: "inaccessible",
          status: fetchNormalized.status,
          message: fetchNormalized.message,
        };
      }
      if (fetchNormalized.status === 401) {
        return {
          outcome: "unauthorized",
          status: 401,
          message: fetchNormalized.message,
        };
      }
    }
  }

  return {
    outcome: "uncertain_offline",
    status,
    message:
      normalized.message ||
      "Unable to confirm submission status with the server. Your answers remain saved locally.",
  };
}
