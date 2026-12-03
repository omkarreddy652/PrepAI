import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  CircleHelp,
  Clock3,
  GraduationCap,
  History,
  Info,
  Loader2,
  RefreshCw,
  Search,
  Target,
  Trophy,
  X,
} from "lucide-react";

import {
  getAptitudeAttempt,
  getAptitudeResults,
  getAptitudeTests,
  normalizeApiError,
  startAptitudeAttempt,
  submitAptitudeAttempt,
} from "./api/aptitudeApi.js";
import AptitudeAttemptRunner from "./components/aptitude/AptitudeAttemptRunner.jsx";
import AptitudeResultReview from "./components/aptitude/AptitudeResultReview.jsx";
import { useAuth } from "./context/authContext.js";
import {
  applyAnswerSelection,
  beginAptitudeAttempt,
  clampQuestionIndex,
  clearSavedAttemptState,
  computeRemainingSeconds,
  hasValidUserId,
  readSavedAttemptState,
  recoverSavedAttempt,
  saveAttemptState,
  submitAttemptWithRecovery,
} from "./utils/aptitudeAttempt.js";
import {
  buildCategorySummaries,
  computeAptitudeStats,
  filterAptitudeTests,
  formatCompletedDate,
  formatPercentage,
  getCategoryVisualMeta,
  isLegacyResult,
} from "./utils/aptitudeCatalog.js";
import "./AptitudeTests.css";

const ICON_MAP = {
  target: Target,
  brain: Brain,
  book: BookOpen,
  graduation: GraduationCap,
};

function getCategoryIconComponent(iconKey) {
  return ICON_MAP[iconKey] || GraduationCap;
}

function AptitudeTestsWorkspace({ userId, userLoading }) {
  const [tests, setTests] = useState([]);
  const [testsLoading, setTestsLoading] = useState(true);
  const [testsError, setTestsError] = useState("");

  const [results, setResults] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [resultsError, setResultsError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedTestId, setSelectedTestId] = useState(null);

  const [initialRecovery] = useState(() => readSavedAttemptState(userId));
  const [recoveryTarget, setRecoveryTarget] = useState(() =>
    initialRecovery.status === "found" ? initialRecovery.data : null
  );
  const [recoveringAttempt, setRecoveringAttempt] = useState(() =>
    Boolean(initialRecovery.status === "found" && hasValidUserId(userId))
  );
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryRetryNonce, setRecoveryRetryNonce] = useState(0);

  const [attemptBanner, setAttemptBanner] = useState(() =>
    initialRecovery.status === "malformed"
      ? {
          type: "info",
          message:
            "Saved aptitude session data was invalid and has been cleared.",
        }
      : null
  );
  const [recoveryNotice, setRecoveryNotice] = useState("");

  const [startingTestId, setStartingTestId] = useState(null);
  const startingAttemptRef = useRef(false);

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [attemptAnswers, setAttemptAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [clientDeadlineMs, setClientDeadlineMs] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [submittingAttempt, setSubmittingAttempt] = useState(false);
  const [submissionStatusText, setSubmissionStatusText] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [submissionResult, setSubmissionResult] = useState(null);

  const submissionInFlightRef = useRef(false);
  const autoTimeoutFiredAttemptRef = useRef(null);
  const activeAttemptRef = useRef(activeAttempt);
  const attemptAnswersRef = useRef(attemptAnswers);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    activeAttemptRef.current = activeAttempt;
  }, [activeAttempt]);

  useEffect(() => {
    attemptAnswersRef.current = attemptAnswers;
  }, [attemptAnswers]);

  const refreshResults = useCallback(async () => {
    setResultsLoading(true);
    setResultsError("");
    try {
      const data = await getAptitudeResults();
      setResults(data);
      return data;
    } catch (error) {
      setResultsError(normalizeApiError(error).message);
      return null;
    } finally {
      setResultsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getAptitudeTests()
      .then((data) => {
        if (!active) return;
        setTests(data);
        setTestsError("");
        if (data.length > 0) {
          setSelectedTestId((prev) =>
            prev !== null && data.some((item) => item.testId === prev)
              ? prev
              : data[0].testId
          );
        }
      })
      .catch((error) => {
        if (!active) return;
        setTestsError(normalizeApiError(error).message);
      })
      .finally(() => {
        if (active) {
          setTestsLoading(false);
        }
      });

    getAptitudeResults()
      .then((data) => {
        if (!active) return;
        setResults(data);
        setResultsError("");
      })
      .catch((error) => {
        if (!active) return;
        setResultsError(normalizeApiError(error).message);
      })
      .finally(() => {
        if (active) {
          setResultsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasValidUserId(userId) || !recoveryTarget?.attemptId) {
      return undefined;
    }

    let active = true;

    recoverSavedAttempt({
      userId,
      savedState: recoveryTarget,
      fetchAttempt: getAptitudeAttempt,
    }).then((outcome) => {
      if (!active) return;

      if (outcome.outcome === "restored") {
        setActiveAttempt(outcome.attempt);
        setAttemptAnswers(outcome.answers);
        setCurrentQuestionIndex(outcome.currentQuestionIndex);
        setClientDeadlineMs(outcome.clientDeadlineMs);
        setRemainingSeconds(outcome.remainingSeconds);
        setRecoveryNotice(
          "Recovered your active aptitude attempt. Remaining time is synchronized with the server."
        );
        setRecoveryTarget(null);
        setRecoveryError("");
        setRecoveringAttempt(false);
        return;
      }

      if (outcome.outcome === "cleared") {
        setRecoveryTarget(null);
        setRecoveryError("");
        setRecoveringAttempt(false);
        setAttemptBanner({
          type: outcome.reason === "error" ? "error" : "info",
          message: outcome.message,
        });
        if (outcome.reason === "completed") {
          void refreshResults();
        }
        return;
      }

      if (outcome.outcome === "retryable_error") {
        setRecoveryError(outcome.message);
        setRecoveringAttempt(false);
        return;
      }

      setRecoveryTarget(null);
      setRecoveringAttempt(false);
    });

    return () => {
      active = false;
    };
  }, [userId, recoveryTarget, recoveryRetryNonce, refreshResults]);

  useEffect(() => {
    if (!activeAttempt || clientDeadlineMs === null) {
      return undefined;
    }

    const updateTick = () => {
      const next = computeRemainingSeconds(clientDeadlineMs, Date.now());
      setRemainingSeconds((prev) => (prev === next ? prev : next));
      return next;
    };

    if (updateTick() === 0) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      const next = updateTick();
      if (next === 0) {
        window.clearInterval(intervalId);
      }
    }, 250);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [activeAttempt, clientDeadlineMs]);

  const isAttemptTimeUp = Boolean(
    activeAttempt &&
      (String(activeAttempt.status || "").toUpperCase() !== "IN_PROGRESS" ||
        remainingSeconds <= 0)
  );

  const resetActiveRunnerState = useCallback(() => {
    setActiveAttempt(null);
    setAttemptAnswers({});
    setCurrentQuestionIndex(0);
    setClientDeadlineMs(null);
    setRemainingSeconds(0);
    setRecoveryNotice("");
    setSubmissionError("");
    setSubmissionStatusText("");
  }, []);

  const executeAttemptSubmission = useCallback(
    async ({ timedOut }) => {
      const targetAttempt = activeAttemptRef.current;
      if (
        !targetAttempt?.attemptId ||
        submissionInFlightRef.current ||
        !hasValidUserId(userId)
      ) {
        return;
      }

      submissionInFlightRef.current = true;
      setSubmittingAttempt(true);
      setSubmissionError("");
      setSubmissionStatusText(
        timedOut
          ? "Time expired. Submitting your attempt to the server..."
          : "Submitting your answers to the server..."
      );

      try {
        const outcome = await submitAttemptWithRecovery({
          userId,
          attemptId: targetAttempt.attemptId,
          answers: attemptAnswersRef.current,
          timedOut,
          submitAttempt: submitAptitudeAttempt,
          fetchAttempt: getAptitudeAttempt,
          isAborted: () => !isMountedRef.current,
        });

        if (!isMountedRef.current || outcome.outcome === "aborted") {
          return;
        }

        if (outcome.outcome === "submitted") {
          resetActiveRunnerState();
          setSubmissionResult(outcome.result);
          void refreshResults();
          return;
        }

        if (outcome.outcome === "already_completed") {
          const latestResults = await refreshResults();
          const matched = Array.isArray(latestResults)
            ? latestResults.find(
                (item) => item.attemptId === targetAttempt.attemptId
              )
            : null;
          resetActiveRunnerState();

          if (matched) {
            setSubmissionResult({
              message: outcome.message,
              attemptId: matched.attemptId,
              resultId: matched.resultId,
              testId: matched.testId,
              testTitle: matched.testTitle,
              category: matched.category,
              totalQuestions: matched.totalQuestions,
              correctAnswers: matched.correctAnswers,
              score: matched.score,
              timedOut: Boolean(timedOut),
              completedAt: matched.completedAt,
              questionBreakdown: [],
            });
          } else {
            setAttemptBanner({
              type: "info",
              message: outcome.message,
            });
          }
          return;
        }

        if (outcome.outcome === "expired" || outcome.outcome === "inaccessible") {
          resetActiveRunnerState();
          setAttemptBanner({
            type: "error",
            message: outcome.message,
          });
          if (outcome.outcome === "expired") {
            void refreshResults();
          }
          return;
        }

        if (outcome.outcome === "unauthorized") {
          resetActiveRunnerState();
          setAttemptBanner({
            type: "error",
            message: outcome.message,
          });
          return;
        }

        if (outcome.outcome === "still_active_after_error") {
          if (outcome.clientDeadlineMs != null) {
            setClientDeadlineMs(outcome.clientDeadlineMs);
            setRemainingSeconds(outcome.remainingSeconds ?? 0);
          }
          setSubmissionError(outcome.message);
          return;
        }

        setSubmissionError(outcome.message);
      } finally {
        submissionInFlightRef.current = false;
        if (isMountedRef.current) {
          setSubmittingAttempt(false);
          setSubmissionStatusText("");
        }
      }
    },
    [userId, refreshResults, resetActiveRunnerState]
  );

  useEffect(() => {
    if (!activeAttempt || !isAttemptTimeUp) {
      return undefined;
    }

    if (
      submissionInFlightRef.current ||
      autoTimeoutFiredAttemptRef.current === activeAttempt.attemptId
    ) {
      return undefined;
    }

    autoTimeoutFiredAttemptRef.current = activeAttempt.attemptId;
    const timerId = window.setTimeout(() => {
      void executeAttemptSubmission({ timedOut: true });
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [activeAttempt, isAttemptTimeUp, executeAttemptSubmission]);

  useEffect(() => {
    if (!activeAttempt || isAttemptTimeUp || submittingAttempt) {
      return undefined;
    }

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [activeAttempt, isAttemptTimeUp, submittingAttempt]);

  const retryTests = useCallback(async () => {
    setTestsLoading(true);
    setTestsError("");
    try {
      const data = await getAptitudeTests();
      setTests(data);
      if (data.length > 0) {
        setSelectedTestId((prev) =>
          prev !== null && data.some((item) => item.testId === prev)
            ? prev
            : data[0].testId
        );
      } else {
        setSelectedTestId(null);
      }
    } catch (error) {
      setTestsError(normalizeApiError(error).message);
    } finally {
      setTestsLoading(false);
    }
  }, []);

  const handleRetryRecovery = () => {
    if (!recoveryTarget) {
      return;
    }
    setRecoveringAttempt(true);
    setRecoveryError("");
    setRecoveryRetryNonce((value) => value + 1);
  };

  const handleDiscardSavedRecovery = () => {
    clearSavedAttemptState(userId);
    setRecoveryTarget(null);
    setRecoveryError("");
    setRecoveringAttempt(false);
    setAttemptBanner({
      type: "info",
      message: "Cleared your previous local aptitude attempt session.",
    });
  };

  const handleStartTest = async (test) => {
    if (
      !test?.testId ||
      startingAttemptRef.current ||
      recoveringAttempt ||
      userLoading
    ) {
      return;
    }

    if (!hasValidUserId(userId)) {
      setAttemptBanner({
        type: "error",
        message:
          "Unable to verify your user account. Please refresh or sign in again.",
      });
      return;
    }

    startingAttemptRef.current = true;
    setStartingTestId(test.testId);
    setSelectedTestId(test.testId);
    setAttemptBanner(null);
    setSubmissionResult(null);

    try {
      const outcome = await beginAptitudeAttempt({
        userId,
        testId: test.testId,
        startAttempt: startAptitudeAttempt,
      });

      if (outcome.ok) {
        autoTimeoutFiredAttemptRef.current = null;
        setActiveAttempt(outcome.attempt);
        setAttemptAnswers(outcome.answers);
        setCurrentQuestionIndex(outcome.currentQuestionIndex);
        setClientDeadlineMs(outcome.clientDeadlineMs);
        setRemainingSeconds(outcome.remainingSeconds);
        setSubmissionError("");
        setRecoveryNotice("");
        setRecoveryTarget(null);
        setRecoveryError("");
      } else {
        setAttemptBanner({
          type: "error",
          message: outcome.message,
        });
      }
    } finally {
      startingAttemptRef.current = false;
      setStartingTestId(null);
    }
  };

  const handleSelectAnswer = (questionId, optionKey) => {
    if (!activeAttempt || submittingAttempt || !hasValidUserId(userId)) {
      return;
    }

    const selection = applyAnswerSelection({
      answers: attemptAnswers,
      questionId,
      optionKey,
      clientDeadlineMs,
      status: activeAttempt.status,
      nowMs: Date.now(),
    });

    if (selection.expired) {
      setRemainingSeconds(0);
      return;
    }

    if (!selection.updated) {
      return;
    }

    setAttemptAnswers(selection.answers);
    saveAttemptState(userId, {
      attemptId: activeAttempt.attemptId,
      testId: activeAttempt.testId,
      currentQuestionIndex,
      answers: selection.answers,
    });
  };

  const handleNavigateQuestion = (nextIndex) => {
    if (!activeAttempt || submittingAttempt || !hasValidUserId(userId)) {
      return;
    }
    const clampedIndex = clampQuestionIndex(
      nextIndex,
      activeAttempt.questions?.length ?? 0
    );
    setCurrentQuestionIndex(clampedIndex);
    saveAttemptState(userId, {
      attemptId: activeAttempt.attemptId,
      testId: activeAttempt.testId,
      currentQuestionIndex: clampedIndex,
      answers: attemptAnswers,
    });
  };

  const handleConfirmLeaveAttempt = () => {
    if (submittingAttempt) {
      return;
    }
    const expiredOnExit = isAttemptTimeUp;
    clearSavedAttemptState(userId);
    resetActiveRunnerState();
    setAttemptBanner({
      type: "info",
      message: expiredOnExit
        ? "Exited expired aptitude attempt."
        : "Exited the attempt runner and cleared local browser state for that session.",
    });
  };

  const categories = useMemo(() => buildCategorySummaries(tests), [tests]);

  const effectiveCategory = useMemo(() => {
    if (category === "All") {
      return "All";
    }
    return categories.some((item) => item.name === category) ? category : "All";
  }, [category, categories]);

  const filteredTests = useMemo(
    () =>
      filterAptitudeTests(tests, {
        search,
        category: effectiveCategory,
      }),
    [tests, search, effectiveCategory]
  );

  const selectedTest = useMemo(() => {
    if (tests.length === 0) {
      return null;
    }
    return (
      tests.find((item) => item.testId === selectedTestId) ??
      filteredTests[0] ??
      tests[0]
    );
  }, [tests, filteredTests, selectedTestId]);

  const stats = useMemo(
    () => computeAptitudeStats(tests, results),
    [tests, results]
  );

  const handleClearFilters = () => {
    setSearch("");
    setCategory("All");
  };

  if (submissionResult) {
    return (
      <AptitudeResultReview
        submissionResult={submissionResult}
        onBackToCatalog={() => setSubmissionResult(null)}
      />
    );
  }

  if (activeAttempt) {
    return (
      <AptitudeAttemptRunner
        attempt={activeAttempt}
        currentIndex={currentQuestionIndex}
        answers={attemptAnswers}
        remainingSeconds={remainingSeconds}
        isTimeUp={isAttemptTimeUp}
        submitting={submittingAttempt}
        submissionStatusText={submissionStatusText}
        submissionError={submissionError}
        recoveryNotice={recoveryNotice}
        onDismissRecoveryNotice={() => setRecoveryNotice("")}
        onDismissSubmissionError={() => setSubmissionError("")}
        onSelectAnswer={handleSelectAnswer}
        onNavigate={handleNavigateQuestion}
        onSubmitManual={() => void executeAttemptSubmission({ timedOut: false })}
        onRetryTimeout={() => void executeAttemptSubmission({ timedOut: true })}
        onConfirmLeave={handleConfirmLeaveAttempt}
      />
    );
  }

  const startBlocked =
    startingTestId !== null || recoveringAttempt || userLoading || !hasValidUserId(userId);

  return (
    <main className="aptitude-content">
      <section className="aptitude-heading">
        <div>
          <span className="aptitude-eyebrow">TEST YOUR KNOWLEDGE</span>
          <h1>Aptitude Tests</h1>
          <p>
            Strengthen your aptitude skills and prepare confidently for
            placement assessments.
          </p>
        </div>
        <div className="aptitude-readiness">
          <Target size={21} />
          <div>
            <strong>Server-Verified Catalog</strong>
            <span>Practice by category and track real scores</span>
          </div>
        </div>
      </section>

      {recoveringAttempt && (
        <div className="aptitude-state-box aptitude-recovery-card" role="status">
          <Loader2 size={20} className="aptitude-spin" />
          <span>Checking your saved aptitude attempt with the server...</span>
        </div>
      )}

      {recoveryError && !recoveringAttempt && (
        <div className="aptitude-alert aptitude-alert-error aptitude-recovery-alert" role="alert">
          <AlertCircle size={18} />
          <div className="aptitude-alert-body">
            <strong>Unable to restore saved aptitude attempt</strong>
            <p>{recoveryError}</p>
          </div>
          <div className="aptitude-recovery-actions">
            <button
              type="button"
              className="aptitude-retry-btn"
              onClick={handleRetryRecovery}
            >
              <RefreshCw size={14} />
              Retry Recovery
            </button>
            <button
              type="button"
              className="aptitude-clear-chip"
              onClick={handleDiscardSavedRecovery}
            >
              Discard Saved Session
            </button>
          </div>
        </div>
      )}

      {attemptBanner && (
        <div
          className={`aptitude-alert ${
            attemptBanner.type === "error"
              ? "aptitude-alert-error"
              : "aptitude-alert-info"
          } aptitude-recovery-alert`}
          role={attemptBanner.type === "error" ? "alert" : "status"}
        >
          {attemptBanner.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <Info size={18} />
          )}
          <div className="aptitude-alert-body">
            <p>{attemptBanner.message}</p>
          </div>
          <button
            type="button"
            className="aptitude-banner-close"
            onClick={() => setAttemptBanner(null)}
            aria-label="Dismiss notice"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <section className="aptitude-stats" aria-label="Aptitude summary statistics">
        <div className="aptitude-stat-card">
          <div className="aptitude-stat-icon purple">
            <BookOpen size={19} />
          </div>
          <span>Available Tests</span>
          <strong>
            {testsLoading && tests.length === 0
              ? "—"
              : testsError
                ? "—"
                : stats.availableTests}
          </strong>
          <small>
            {testsLoading && tests.length === 0
              ? "Loading catalog"
              : testsError
                ? "Catalog unavailable"
                : `${categories.length} ${categories.length === 1 ? "category" : "categories"}`}
          </small>
        </div>

        <div className="aptitude-stat-card">
          <div className="aptitude-stat-icon blue">
            <CheckCircle2 size={19} />
          </div>
          <span>Tests Completed</span>
          <strong>
            {resultsLoading && results.length === 0
              ? "—"
              : resultsError
                ? "—"
                : stats.testsCompleted}
          </strong>
          <small>
            {resultsLoading && results.length === 0
              ? "Loading history"
              : resultsError
                ? "History unavailable"
                : stats.testsCompleted === 0
                  ? "No attempts recorded yet"
                  : "Submitted attempts"}
          </small>
        </div>

        <div className="aptitude-stat-card">
          <div className="aptitude-stat-icon green">
            <Award size={19} />
          </div>
          <span>Average Score</span>
          <strong>
            {resultsLoading && results.length === 0
              ? "—"
              : resultsError
                ? "—"
                : formatPercentage(stats.averageScore)}
          </strong>
          <small>
            {resultsLoading && results.length === 0
              ? "Loading scores"
              : resultsError
                ? "History unavailable"
                : stats.averageScore === null
                  ? "Complete a test to calculate"
                  : "Across completed tests"}
          </small>
        </div>

        <div className="aptitude-stat-card">
          <div className="aptitude-stat-icon orange">
            <Trophy size={19} />
          </div>
          <span>Best Score</span>
          <strong>
            {resultsLoading && results.length === 0
              ? "—"
              : resultsError
                ? "—"
                : formatPercentage(stats.bestScore)}
          </strong>
          <small>
            {resultsLoading && results.length === 0
              ? "Loading scores"
              : resultsError
                ? "History unavailable"
                : stats.bestScore === null
                  ? "No scored attempts yet"
                  : "Highest recorded score"}
          </small>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="aptitude-category-section">
          <div className="aptitude-section-heading">
            <div>
              <h2>Explore Categories</h2>
              <p>Filter the catalog by assessment category.</p>
            </div>
            {effectiveCategory !== "All" && (
              <button
                type="button"
                className="aptitude-clear-chip"
                onClick={() => setCategory("All")}
              >
                Show All Categories
              </button>
            )}
          </div>

          <div className="aptitude-category-grid">
            {categories.map((item) => {
              const Icon = getCategoryIconComponent(item.iconKey);
              const isSelected = effectiveCategory === item.name;
              return (
                <button
                  type="button"
                  key={item.name}
                  className={`aptitude-category-card ${isSelected ? "selected" : ""}`}
                  onClick={() =>
                    setCategory((prev) => (prev === item.name ? "All" : item.name))
                  }
                >
                  <div className={`aptitude-category-icon ${item.color}`}>
                    <Icon size={21} />
                  </div>
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      {item.testCount} {item.testCount === 1 ? "Test" : "Tests"}
                    </span>
                  </div>
                  <ArrowRight size={17} />
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="aptitude-test-section">
        <div className="aptitude-section-heading">
          <div>
            <h2>Available Practice Tests</h2>
            <p>Select a test from the server catalog to start a timed attempt.</p>
          </div>
          <span className="aptitude-count">
            {testsLoading && tests.length === 0
              ? "Loading..."
              : `${filteredTests.length} ${filteredTests.length === 1 ? "Test" : "Tests"}`}
          </span>
        </div>

        <div className="aptitude-filters">
          <div className="aptitude-filter-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tests by title or category..."
              aria-label="Search aptitude tests"
            />
          </div>

          <select
            value={effectiveCategory}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter tests by category"
          >
            <option value="All">All Categories</option>
            {categories.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {testsLoading && tests.length === 0 ? (
          <div className="aptitude-state-box" role="status">
            <Loader2 size={20} className="aptitude-spin" />
            <span>Loading aptitude test catalog...</span>
          </div>
        ) : testsError ? (
          <div className="aptitude-alert aptitude-alert-error" role="alert">
            <AlertCircle size={18} />
            <div className="aptitude-alert-body">
              <strong>Failed to load aptitude tests</strong>
              <p>{testsError}</p>
            </div>
            <button
              type="button"
              className="aptitude-retry-btn"
              onClick={retryTests}
              disabled={testsLoading}
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        ) : tests.length === 0 ? (
          <div className="aptitude-state-box aptitude-state-empty">
            <p>No aptitude tests are available right now.</p>
            <button
              type="button"
              className="aptitude-retry-btn"
              onClick={retryTests}
            >
              <RefreshCw size={14} />
              Refresh Catalog
            </button>
          </div>
        ) : filteredTests.length === 0 ? (
          <div className="aptitude-state-box aptitude-state-empty">
            <p>No tests found matching your current search or category filter.</p>
            <button
              type="button"
              className="aptitude-retry-btn"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="aptitude-test-grid">
            {filteredTests.map((test, index) => {
              const visual = getCategoryVisualMeta(test.category, index);
              const Icon = getCategoryIconComponent(visual.iconKey);
              const isSelected = selectedTest?.testId === test.testId;
              const isStartingThis = startingTestId === test.testId;
              const questionCount = Number(test.totalQuestions ?? 0);
              const durationMinutes = Number(test.durationMinutes ?? 0);

              return (
                <article
                  key={test.testId}
                  className={`aptitude-test-card ${isSelected ? "selected" : ""}`}
                >
                  <div className="aptitude-test-card-top">
                    <div className={`aptitude-test-icon ${visual.color}`}>
                      <Icon size={21} />
                    </div>
                    <span className={`aptitude-category-pill ${visual.color}`}>
                      {test.category}
                    </span>
                  </div>

                  <h3>{test.title}</h3>
                  <p>
                    {test.description ||
                      `Practice test covering ${test.category || "aptitude"} topics.`}
                  </p>

                  <div className="aptitude-test-meta">
                    <span>
                      <CircleHelp size={14} />
                      {questionCount} {questionCount === 1 ? "Question" : "Questions"}
                    </span>
                    <span>
                      <Clock3 size={14} />
                      {durationMinutes} min
                    </span>
                  </div>

                  <div className="aptitude-test-actions">
                    <button
                      type="button"
                      className="aptitude-view-button"
                      onClick={() => setSelectedTestId(test.testId)}
                    >
                      {isSelected ? "Selected" : "View Details"}
                    </button>
                    <button
                      type="button"
                      className="aptitude-start-button"
                      disabled={startBlocked}
                      onClick={() => handleStartTest(test)}
                    >
                      {isStartingThis ? (
                        <>
                          <Loader2 size={14} className="aptitude-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          Start Test
                          <ArrowRight size={15} />
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {selectedTest && (
        <section className="aptitude-selected-panel" aria-label="Selected test overview">
          <div className="aptitude-selected-icon">
            <GraduationCap size={23} />
          </div>
          <div>
            <span>
              SELECTED TEST ·{" "}
              {String(selectedTest.category || "APTITUDE").toUpperCase()}
            </span>
            <h3>{selectedTest.title}</h3>
            <p>
              {selectedTest.description || "Server-backed aptitude assessment."}{" "}
              Contains {selectedTest.totalQuestions ?? 0} questions with a duration
              of {selectedTest.durationMinutes ?? 0} minutes.
            </p>
          </div>
          <button
            type="button"
            disabled={startBlocked}
            onClick={() => handleStartTest(selectedTest)}
          >
            {startingTestId === selectedTest.testId ? (
              <>
                <Loader2 size={15} className="aptitude-spin" />
                Starting...
              </>
            ) : (
              <>
                Start Test
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </section>
      )}

      <section className="aptitude-history-section" aria-label="Aptitude result history">
        <div className="aptitude-section-heading">
          <div>
            <h2>Result History</h2>
            <p>Your recorded aptitude test submissions and legacy results.</p>
          </div>
          <div className="aptitude-history-heading-actions">
            {!resultsLoading && !resultsError && (
              <span className="aptitude-count">
                {results.length} {results.length === 1 ? "Record" : "Records"}
              </span>
            )}
            <button
              type="button"
              className="aptitude-refresh-icon-btn"
              onClick={() => void refreshResults()}
              disabled={resultsLoading}
              aria-label="Refresh result history"
              title="Refresh result history"
            >
              <RefreshCw
                size={14}
                className={resultsLoading ? "aptitude-spin" : ""}
              />
            </button>
          </div>
        </div>

        {resultsLoading && results.length === 0 ? (
          <div className="aptitude-state-box" role="status">
            <Loader2 size={20} className="aptitude-spin" />
            <span>Loading your result history...</span>
          </div>
        ) : resultsError ? (
          <div className="aptitude-alert aptitude-alert-error" role="alert">
            <AlertCircle size={18} />
            <div className="aptitude-alert-body">
              <strong>Failed to load result history</strong>
              <p>{resultsError}</p>
            </div>
            <button
              type="button"
              className="aptitude-retry-btn"
              onClick={() => void refreshResults()}
              disabled={resultsLoading}
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="aptitude-state-box aptitude-state-empty">
            <History size={22} />
            <p>
              No aptitude results recorded yet. Once you complete a test, your score
              summary and completion date will appear here.
            </p>
          </div>
        ) : (
          <div className="aptitude-history-list">
            {results.map((result, idx) => {
              const legacy = isLegacyResult(result);
              const visual = getCategoryVisualMeta(result.category, idx);
              const hasCounts =
                result.correctAnswers !== null &&
                result.correctAnswers !== undefined &&
                result.totalQuestions !== null &&
                result.totalQuestions !== undefined;

              return (
                <article
                  key={
                    result.resultId ??
                    `${result.testId}-${result.completedAt}-${idx}`
                  }
                  className="aptitude-history-card"
                >
                  <div className="aptitude-history-main">
                    <div className="aptitude-history-badges">
                      <span className={`aptitude-category-pill ${visual.color}`}>
                        {result.category || "Aptitude"}
                      </span>
                      {legacy ? (
                        <span className="aptitude-record-badge legacy">
                          Legacy Record
                        </span>
                      ) : (
                        <span className="aptitude-record-badge attempt">
                          Attempt Recorded
                        </span>
                      )}
                    </div>

                    <h3>{result.testTitle || "Aptitude Test"}</h3>

                    <div className="aptitude-history-meta">
                      <span>
                        <CheckCircle2 size={14} />
                        {hasCounts
                          ? `${result.correctAnswers} / ${result.totalQuestions} correct`
                          : "Question count unavailable"}
                      </span>
                      <span>
                        <Calendar size={14} />
                        {formatCompletedDate(result.completedAt)}
                      </span>
                    </div>

                    {legacy && (
                      <p className="aptitude-legacy-note">
                        Summary result imported from prior records; question-level
                        review is not available.
                      </p>
                    )}
                  </div>

                  <div className="aptitude-history-score">
                    <span>Score</span>
                    <strong>{formatPercentage(result.score)}</strong>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

function AptitudeTests() {
  const { user, userLoading } = useAuth();
  const userId = user?.userId ?? null;
  const workspaceKey = hasValidUserId(userId)
    ? String(userId)
    : userLoading
      ? "loading"
      : "guest";

  return (
    <AptitudeTestsWorkspace
      key={workspaceKey}
      userId={userId}
      userLoading={userLoading}
    />
  );
}

export default AptitudeTests;
