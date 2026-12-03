import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";

import { normalizeApiError } from "../../api/client.js";
import {
  completeMockInterviewSession,
  getMockInterviewQuestionFeedback,
  getMockInterviewSessionDetails,
  submitMockInterviewAnswer,
} from "../../api/mockInterviewApi.js";
import QuestionFeedbackCard from "./QuestionFeedbackCard.jsx";

const MAX_ANSWER_LENGTH = 10000;

function draftStorageKey(sessionId, questionOrder) {
  return `prepai_mock_draft_${sessionId}_${questionOrder}`;
}

function positionStorageKey(sessionId) {
  return `prepai_mock_pos_${sessionId}`;
}

function readStorageItem(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageItem(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function removeStorageItem(key) {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function clearSessionStorageForInterview(sessionId, questions) {
  removeStorageItem(positionStorageKey(sessionId));
  questions.forEach((q, idx) => {
    const order = q.questionOrder ?? idx + 1;
    removeStorageItem(draftStorageKey(sessionId, order));
  });
}

function getQuestionKey(question, idx) {
  if (question.questionOrder !== null && question.questionOrder !== undefined) {
    return `order-${question.questionOrder}`;
  }
  if (question.responseId !== null && question.responseId !== undefined) {
    return `resp-${question.responseId}`;
  }
  return `idx-${idx}`;
}

function resolveDeadlineMs(startedAt, durationMinutes) {
  if (!startedAt || typeof durationMinutes !== "number" || durationMinutes <= 0) {
    return null;
  }
  const startMs = new Date(startedAt).getTime();
  if (Number.isNaN(startMs)) {
    return null;
  }
  return startMs + durationMinutes * 60 * 1000;
}

function computeRemainingSeconds(deadlineMs) {
  if (deadlineMs === null) {
    return null;
  }
  return Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
}

function formatTimer(seconds) {
  if (seconds === null || seconds === undefined) {
    return "Untimed";
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function resolveInitialKey(questions, sessionId) {
  if (questions.length === 0) {
    return null;
  }
  const savedKey = readStorageItem(positionStorageKey(sessionId));
  if (savedKey && questions.some((q, idx) => getQuestionKey(q, idx) === savedKey)) {
    return savedKey;
  }
  const firstUnansweredIdx = questions.findIndex((q) => !q.answered);
  if (firstUnansweredIdx >= 0) {
    return getQuestionKey(questions[firstUnansweredIdx], firstUnansweredIdx);
  }
  return getQuestionKey(questions[0], 0);
}

function loadInitialDrafts(sessionId, questions) {
  const initial = {};
  questions.forEach((q, idx) => {
    if (!q.answered && q.questionOrder != null) {
      const saved = readStorageItem(draftStorageKey(sessionId, q.questionOrder));
      if (saved) {
        initial[getQuestionKey(q, idx)] = saved;
      }
    }
  });
  return initial;
}

function ActiveInterviewSession({
  session,
  onSessionUpdated,
  onSessionCompleted,
  onBackToHub,
}) {
  const questions = useMemo(
    () => (Array.isArray(session.questions) ? session.questions : []),
    [session.questions]
  );

  const deadlineMs = useMemo(
    () => resolveDeadlineMs(session.startedAt, session.durationMinutes),
    [session.startedAt, session.durationMinutes]
  );

  const [selectedKey, setSelectedKey] = useState(() =>
    resolveInitialKey(questions, session.sessionId)
  );
  const [drafts, setDrafts] = useState(() =>
    loadInitialDrafts(session.sessionId, questions)
  );
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    computeRemainingSeconds(deadlineMs)
  );

  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [completingSession, setCompletingSession] = useState(false);
  const [fetchingFeedback, setFetchingFeedback] = useState(false);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [actionError, setActionError] = useState("");
  const [conflictNotice, setConflictNotice] = useState("");

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(q.answered)).length,
    [questions]
  );
  const totalCount = session?.totalQuestions ?? questions.length;

  const submittingRef = useRef(false);
  const completingRef = useRef(false);
  const answeredCountRef = useRef(answeredCount);
  const autoCompleteTriggeredRef = useRef(
    deadlineMs !== null && computeRemainingSeconds(deadlineMs) === 0
  );

  useEffect(() => {
    answeredCountRef.current = answeredCount;
  }, [answeredCount]);

  useEffect(() => {
    if (selectedKey) {
      writeStorageItem(positionStorageKey(session.sessionId), selectedKey);
    }
  }, [selectedKey, session.sessionId]);

  const currentIndex = useMemo(() => {
    if (questions.length === 0) {
      return -1;
    }
    const found = questions.findIndex((q, idx) => getQuestionKey(q, idx) === selectedKey);
    return found >= 0 ? found : 0;
  }, [questions, selectedKey]);

  const currentQuestion = currentIndex >= 0 ? questions[currentIndex] : null;
  const currentKey = currentQuestion ? getQuestionKey(currentQuestion, currentIndex) : "";
  const currentDraft = currentKey ? drafts[currentKey] ?? "" : "";

  const executeCompleteSession = async () => {
    if (completingRef.current) {
      return;
    }
    completingRef.current = true;
    setCompletingSession(true);
    setShowCompleteConfirm(false);
    setActionError("");
    setConflictNotice("");

    try {
      const completed = await completeMockInterviewSession(session.sessionId);
      clearSessionStorageForInterview(session.sessionId, questions);
      onSessionCompleted(completed);
    } catch (error) {
      const status = error?.response?.status;
      const normalized = normalizeApiError(error);

      if (status === 409) {
        try {
          const refreshed = await getMockInterviewSessionDetails(session.sessionId);
          if (String(refreshed.status || "").toUpperCase() === "COMPLETED") {
            clearSessionStorageForInterview(session.sessionId, questions);
            onSessionCompleted(refreshed);
            return;
          }
          onSessionUpdated(refreshed);
          setConflictNotice(
            normalized.message || "Session state changed. Refreshed latest progress."
          );
        } catch {
          setActionError(normalized.message);
        }
      } else {
        setActionError(normalized.message);
      }
    } finally {
      completingRef.current = false;
      setCompletingSession(false);
    }
  };

  const executeCompleteRef = useRef(executeCompleteSession);
  useEffect(() => {
    executeCompleteRef.current = executeCompleteSession;
  });

  useEffect(() => {
    if (deadlineMs === null) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      const next = computeRemainingSeconds(deadlineMs);
      setRemainingSeconds(next);

      if (next === 0 && !autoCompleteTriggeredRef.current) {
        if (!submittingRef.current) {
          autoCompleteTriggeredRef.current = true;
          if (answeredCountRef.current >= 1) {
            executeCompleteRef.current();
          }
        }
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [deadlineMs]);

  const handleDraftChange = (event) => {
    if (!currentQuestion || currentQuestion.answered || currentQuestion.questionOrder == null) {
      return;
    }
    const nextValue = event.target.value;
    setDrafts((prev) => ({
      ...prev,
      [currentKey]: nextValue,
    }));
    writeStorageItem(
      draftStorageKey(session.sessionId, currentQuestion.questionOrder),
      nextValue
    );
    if (actionError) {
      setActionError("");
    }
  };

  const handleSelectQuestion = (idx) => {
    if (submittingAnswer || completingSession) {
      return;
    }
    setActionError("");
    setConflictNotice("");
    setShowCompleteConfirm(false);
    setSelectedKey(getQuestionKey(questions[idx], idx));
  };

  const handleSubmitAnswer = async (event) => {
    event.preventDefault();
    if (!currentQuestion || currentQuestion.answered || submittingRef.current || completingRef.current) {
      return;
    }
    if (currentQuestion.questionOrder == null) {
      setActionError("This legacy question does not have a valid question order.");
      return;
    }

    const trimmed = currentDraft.trim();
    if (!trimmed) {
      setActionError("Please enter your answer before submitting.");
      return;
    }
    if (currentDraft.length > MAX_ANSWER_LENGTH) {
      setActionError(`Answer must not exceed ${MAX_ANSWER_LENGTH.toLocaleString()} characters.`);
      return;
    }

    submittingRef.current = true;
    setSubmittingAnswer(true);
    setActionError("");
    setConflictNotice("");
    setShowCompleteConfirm(false);

    let updatedCountAfterSettle = answeredCountRef.current;
    let sessionCompletedViaConflict = false;

    try {
      const evaluated = await submitMockInterviewAnswer(
        session.sessionId,
        currentQuestion.questionOrder,
        currentDraft
      );

      const updatedQuestions = questions.map((q) =>
        q.questionOrder === evaluated.questionOrder ||
        (q.responseId != null && q.responseId === evaluated.responseId)
          ? evaluated
          : q
      );

      updatedCountAfterSettle = updatedQuestions.filter((q) => Boolean(q.answered)).length;
      answeredCountRef.current = updatedCountAfterSettle;

      removeStorageItem(draftStorageKey(session.sessionId, currentQuestion.questionOrder));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[currentKey];
        return next;
      });

      onSessionUpdated({
        ...session,
        completedQuestions: updatedCountAfterSettle,
        questions: updatedQuestions,
      });
    } catch (error) {
      const status = error?.response?.status;
      const normalized = normalizeApiError(error);

      if (status === 409) {
        try {
          const refreshed = await getMockInterviewSessionDetails(session.sessionId);
          const refreshedQuestions = Array.isArray(refreshed.questions) ? refreshed.questions : [];
          updatedCountAfterSettle = refreshedQuestions.filter((q) => Boolean(q.answered)).length;
          answeredCountRef.current = updatedCountAfterSettle;

          const matched = refreshedQuestions.find(
            (q) => q.questionOrder === currentQuestion.questionOrder
          );
          if (matched?.answered) {
            removeStorageItem(draftStorageKey(session.sessionId, currentQuestion.questionOrder));
            setDrafts((prev) => {
              const next = { ...prev };
              delete next[currentKey];
              return next;
            });
          }

          if (String(refreshed.status || "").toUpperCase() === "COMPLETED") {
            sessionCompletedViaConflict = true;
            clearSessionStorageForInterview(session.sessionId, refreshedQuestions);
            onSessionCompleted(refreshed);
          } else {
            onSessionUpdated(refreshed);
            setConflictNotice(
              normalized.message ||
                "This question or session was already updated. Displaying the latest saved state."
            );
          }
        } catch {
          setActionError(normalized.message);
        }
      } else {
        // Keep draft intact on timeout / 429 / 502 / 503 / 504 / network errors for immediate retry
        setActionError(normalized.message);
      }
    } finally {
      submittingRef.current = false;
      setSubmittingAnswer(false);

      // If timer expired while this submission was pending, complete now if >= 1 answered
      if (
        !sessionCompletedViaConflict &&
        deadlineMs !== null &&
        Date.now() >= deadlineMs &&
        !autoCompleteTriggeredRef.current
      ) {
        autoCompleteTriggeredRef.current = true;
        if (updatedCountAfterSettle >= 1) {
          executeCompleteRef.current();
        }
      }
    }
  };

  const handleRefreshQuestionFeedback = async () => {
    if (
      !currentQuestion ||
      currentQuestion.questionOrder == null ||
      fetchingFeedback ||
      submittingAnswer
    ) {
      return;
    }
    setFetchingFeedback(true);
    setActionError("");
    try {
      const feedbackItem = await getMockInterviewQuestionFeedback(
        session.sessionId,
        currentQuestion.questionOrder
      );
      const updatedQuestions = questions.map((q) =>
        q.questionOrder === feedbackItem.questionOrder ? feedbackItem : q
      );
      onSessionUpdated({
        ...session,
        questions: updatedQuestions,
      });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setActionError(normalized.message);
    } finally {
      setFetchingFeedback(false);
    }
  };

  const handleCompleteClick = () => {
    if (answeredCount === 0 || submittingAnswer || completingSession) {
      return;
    }
    setActionError("");
    setConflictNotice("");
    if (answeredCount < totalCount) {
      setShowCompleteConfirm(true);
      return;
    }
    executeCompleteSession();
  };

  const progressPercentage =
    totalCount > 0 ? Math.min(100, Math.round((answeredCount / totalCount) * 100)) : 0;

  const isTimeExpired = remainingSeconds === 0;
  const isTimeWarning =
    remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= 120;

  return (
    <section className="mock-session">
      {/* HEADER BAR */}
      <div className="mock-session-header">
        <button
          type="button"
          className="mock-back-button"
          onClick={onBackToHub}
          disabled={completingSession}
        >
          <ArrowLeft size={16} />
          Back to Setup & History
        </button>

        <div className="mock-session-header-center">
          <div className="mock-live-label">
            <span />
            SESSION #{session.sessionId} · IN PROGRESS
          </div>
          <div className="mock-question-count">
            {answeredCount} of {totalCount} Answered ({progressPercentage}%)
          </div>
        </div>

        <div className="mock-session-header-right">
          <div
            className={`mock-timer-badge ${
              isTimeExpired ? "expired" : isTimeWarning ? "warning" : ""
            }`}
            aria-label="Remaining time"
          >
            <Clock3 size={15} />
            <span>
              {remainingSeconds === null
                ? "Untimed"
                : isTimeExpired
                  ? "00:00 (Time Up)"
                  : formatTimer(remainingSeconds)}
            </span>
          </div>

          <button
            type="button"
            className="mock-complete-button"
            onClick={handleCompleteClick}
            disabled={answeredCount === 0 || submittingAnswer || completingSession}
            title={
              answeredCount === 0
                ? "Submit at least 1 answer before completing"
                : "Finish session and generate overall AI evaluation"
            }
          >
            {completingSession ? (
              <>
                <Loader2 size={15} className="mock-spin" />
                Completing...
              </>
            ) : (
              <>
                <CheckCircle2 size={15} />
                Complete Interview
              </>
            )}
          </button>
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div className="mock-progress-track">
        <div style={{ width: `${progressPercentage}%` }} />
      </div>

      {/* TIME EXPIRY NOTICES */}
      {isTimeExpired && submittingAnswer && (
        <div className="mock-alert mock-alert-info" role="status">
          <Clock3 size={18} />
          <span>
            Interview time has elapsed. Waiting for your current answer evaluation to finish before completing the session...
          </span>
        </div>
      )}

      {isTimeExpired && !submittingAnswer && answeredCount === 0 && (
        <div className="mock-alert mock-alert-warning" role="status">
          <AlertCircle size={18} />
          <span>
            The interview timer has expired with 0 submitted answers. Sessions require at least 1 answered question to complete — you can submit an answer below or return to history to resume later.
          </span>
        </div>
      )}

      {isTimeExpired && !submittingAnswer && answeredCount >= 1 && !completingSession && (
        <div className="mock-alert mock-alert-warning" role="status">
          <Clock3 size={18} />
          <span>
            The scheduled duration for this session has elapsed. You may submit any remaining questions or click <strong>Complete Interview</strong> to finalize your score.
          </span>
        </div>
      )}

      {/* INLINE CONFIRMATION FOR PARTIAL COMPLETION */}
      {showCompleteConfirm && (
        <div className="mock-confirm-banner" role="alert">
          <div>
            <strong>Complete interview early?</strong>
            <p>
              You have answered {answeredCount} of {totalCount} questions. Unanswered questions count as 0 toward your final overall score, and completed interviews become read-only.
            </p>
          </div>
          <div className="mock-confirm-actions">
            <button
              type="button"
              className="mock-previous-button"
              onClick={() => setShowCompleteConfirm(false)}
              disabled={completingSession}
            >
              Continue Answering
            </button>
            <button
              type="button"
              className="mock-complete-button"
              onClick={executeCompleteSession}
              disabled={completingSession}
            >
              Confirm & Complete
            </button>
          </div>
        </div>
      )}

      {conflictNotice && (
        <div className="mock-alert mock-alert-warning" role="status">
          <RefreshCw size={18} />
          <span>{conflictNotice}</span>
        </div>
      )}

      {actionError && (
        <div className="mock-alert mock-alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {/* BODY LAYOUT */}
      <div className="mock-session-body">
        {/* LEFT PANEL: SESSION METADATA + QUESTION NAVIGATOR */}
        <aside className="mock-interviewer-panel">
          <div className="mock-large-ai-avatar">
            <Bot size={44} />
          </div>
          <h2>Gemini AI Interviewer</h2>
          <p>{session.jobRole || "Interview Candidate"}</p>

          <div className="mock-interviewer-status">
            <span />
            {submittingAnswer
              ? "Evaluating Answer..."
              : completingSession
                ? "Generating Summary..."
                : "Ready for Your Response"}
          </div>

          <div className="mock-interview-details">
            <div>
              <span>Category</span>
              <strong>{session.interviewCategory || "General"}</strong>
            </div>
            <div>
              <span>Target Role</span>
              <strong>{session.jobRole || "Not specified"}</strong>
            </div>
            <div>
              <span>Difficulty</span>
              <strong>{session.difficulty || "Not specified"}</strong>
            </div>
            <div>
              <span>Progress</span>
              <strong>
                {answeredCount} / {totalCount} Answered
              </strong>
            </div>
          </div>

          {questions.length > 0 && (
            <div className="mock-question-nav">
              <span className="mock-question-nav-label">Question Navigator</span>
              <div className="mock-question-pills">
                {questions.map((q, idx) => {
                  const isActive = idx === currentIndex;
                  const orderLabel = q.questionOrder ?? idx + 1;
                  return (
                    <button
                      key={getQuestionKey(q, idx)}
                      type="button"
                      className={`mock-question-pill ${isActive ? "active" : ""} ${
                        q.answered ? "answered" : "unanswered"
                      }`}
                      onClick={() => handleSelectQuestion(idx)}
                      disabled={submittingAnswer || completingSession}
                      title={`Question ${orderLabel} (${q.answered ? "Answered" : "Unanswered"})`}
                    >
                      <span>Q{orderLabel}</span>
                      {q.answered && <CheckCircle2 size={12} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {answeredCount === 0 && (
            <p className="mock-min-answer-hint">
              Submit at least 1 answer to enable interview completion.
            </p>
          )}
        </aside>

        {/* RIGHT PANEL: CURRENT QUESTION + ANSWER OR EVALUATION */}
        <div className="mock-question-panel">
          {!currentQuestion ? (
            <div className="mock-empty-state">
              <p>No questions were found for this session.</p>
            </div>
          ) : (
            <>
              <div className="mock-question-panel-top">
                <span className="mock-question-badge">
                  Question {currentQuestion.questionOrder ?? currentIndex + 1}
                  {currentQuestion.questionType ? ` · ${currentQuestion.questionType}` : ""}
                </span>

                <span
                  className={`mock-status-pill ${
                    currentQuestion.answered ? "completed" : "pending"
                  }`}
                >
                  {currentQuestion.answered ? "Answered & Evaluated" : "Pending Answer"}
                </span>
              </div>

              <h2>{currentQuestion.question}</h2>

              {!currentQuestion.answered ? (
                <form onSubmit={handleSubmitAnswer} noValidate>
                  <p className="mock-question-help">
                    Write a clear, structured response below. Once submitted, Gemini AI evaluates your answer and reveals detailed feedback and a reference answer.
                  </p>

                  <label htmlFor="mock-answer-input" className="mock-answer-label">
                    Your Answer
                  </label>
                  <textarea
                    id="mock-answer-input"
                    value={currentDraft}
                    onChange={handleDraftChange}
                    maxLength={MAX_ANSWER_LENGTH}
                    placeholder="Explain your approach, concepts, examples, and trade-offs..."
                    disabled={submittingAnswer || completingSession}
                    rows={7}
                  />

                  <div className="mock-answer-tools">
                    <span className="mock-char-counter">
                      {currentDraft.length.toLocaleString()} /{" "}
                      {MAX_ANSWER_LENGTH.toLocaleString()} characters
                    </span>

                    <button
                      type="submit"
                      className="mock-submit-answer-button"
                      disabled={
                        !currentDraft.trim() ||
                        submittingAnswer ||
                        completingSession ||
                        currentQuestion.questionOrder == null
                      }
                    >
                      {submittingAnswer ? (
                        <>
                          <Loader2 size={15} className="mock-spin" />
                          Evaluating with Gemini AI...
                        </>
                      ) : (
                        <>
                          <Send size={15} />
                          Submit Answer
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mock-evaluated-wrapper">
                  <QuestionFeedbackCard item={currentQuestion} />

                  {currentQuestion.score == null &&
                    !currentQuestion.feedback &&
                    currentQuestion.questionOrder != null && (
                      <div className="mock-refresh-feedback-row">
                        <button
                          type="button"
                          className="mock-previous-button"
                          onClick={handleRefreshQuestionFeedback}
                          disabled={fetchingFeedback}
                        >
                          {fetchingFeedback ? (
                            <>
                              <Loader2 size={14} className="mock-spin" />
                              Loading Feedback...
                            </>
                          ) : (
                            <>
                              <RefreshCw size={14} />
                              Load Question Feedback
                            </>
                          )}
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* SEQUENTIAL NAVIGATION FOOTER */}
              <div className="mock-question-actions">
                <button
                  type="button"
                  className="mock-previous-button"
                  onClick={() => handleSelectQuestion(currentIndex - 1)}
                  disabled={currentIndex <= 0 || submittingAnswer || completingSession}
                >
                  <ArrowLeft size={15} />
                  Previous Question
                </button>

                <div className="mock-privacy-inline">
                  <ShieldCheck size={14} />
                  <span>Saved to your private account</span>
                </div>

                <button
                  type="button"
                  className="mock-next-button"
                  onClick={() => handleSelectQuestion(currentIndex + 1)}
                  disabled={
                    currentIndex >= questions.length - 1 ||
                    submittingAnswer ||
                    completingSession
                  }
                >
                  Next Question
                  <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default ActiveInterviewSession;
