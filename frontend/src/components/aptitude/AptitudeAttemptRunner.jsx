import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HelpCircle,
  Loader2,
  Send,
} from "lucide-react";

import {
  computeSubmissionConfirmationCounts,
  formatCountdown,
  getQuestionOptions,
} from "../../utils/aptitudeAttempt.js";

function AptitudeAttemptRunner({
  attempt,
  currentIndex,
  answers,
  remainingSeconds,
  isTimeUp,
  submitting,
  submissionStatusText,
  submissionError,
  recoveryNotice,
  onDismissRecoveryNotice,
  onDismissSubmissionError,
  onSelectAnswer,
  onNavigate,
  onSubmitManual,
  onRetryTimeout,
  onConfirmLeave,
}) {
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  useEffect(() => {
    if (!showLeaveConfirm && !showSubmitConfirm) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowLeaveConfirm(false);
        setShowSubmitConfirm(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showLeaveConfirm, showSubmitConfirm]);

  const questions = Array.isArray(attempt?.questions) ? attempt.questions : [];
  const { totalQuestions, answeredCount, unansweredCount } =
    computeSubmissionConfirmationCounts(questions, answers);

  const safeIndex =
    totalQuestions > 0
      ? Math.min(Math.max(0, currentIndex), totalQuestions - 1)
      : 0;
  const currentQuestion = totalQuestions > 0 ? questions[safeIndex] : null;
  const currentOptions = getQuestionOptions(currentQuestion);

  const progressPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const currentSelectedOption = currentQuestion
    ? answers?.[String(currentQuestion.questionId)] ?? null
    : null;

  const timerTone = isTimeUp
    ? "expired"
    : remainingSeconds <= 60
      ? "warning"
      : "normal";

  const interactionLocked = isTimeUp || submitting;

  const handleLeaveRequest = () => {
    if (submitting) {
      return;
    }
    if (isTimeUp) {
      onConfirmLeave();
      return;
    }
    setShowLeaveConfirm(true);
  };

  const handleOpenSubmitConfirm = () => {
    if (interactionLocked) {
      return;
    }
    setShowSubmitConfirm(true);
  };

  const handleConfirmManualSubmit = () => {
    if (interactionLocked || answeredCount === 0) {
      return;
    }
    setShowSubmitConfirm(false);
    onSubmitManual();
  };

  return (
    <main className="aptitude-content">
      <div className="aptitude-runner-shell">
        <header className="aptitude-runner-header">
          <div className="aptitude-runner-title-group">
            <div className="aptitude-runner-eyebrow-row">
              <span className="aptitude-eyebrow">ACTIVE APTITUDE ATTEMPT</span>
              {attempt?.category && (
                <span className="aptitude-category-pill purple">
                  {attempt.category}
                </span>
              )}
            </div>
            <h1>{attempt?.title || "Aptitude Assessment"}</h1>
            <p>
              Select an option for each question. Your answers and current question
              are preserved in this browser session while the server timer runs.
            </p>
          </div>

          <div className="aptitude-runner-controls">
            <div
              className={`aptitude-timer-pill ${timerTone}`}
              role="timer"
              aria-live="polite"
            >
              <Clock3 size={17} />
              <div>
                <span>{isTimeUp ? "Time Expired" : "Time Remaining"}</span>
                <strong>{formatCountdown(remainingSeconds)}</strong>
              </div>
            </div>

            <button
              type="button"
              className="aptitude-leave-btn"
              disabled={submitting}
              onClick={handleLeaveRequest}
            >
              <ArrowLeft size={15} />
              {isTimeUp ? "Back to Catalog" : "Leave Attempt"}
            </button>
          </div>
        </header>

        {recoveryNotice && (
          <div className="aptitude-info-banner" role="status">
            <span>{recoveryNotice}</span>
            <button
              type="button"
              className="aptitude-banner-dismiss"
              onClick={onDismissRecoveryNotice}
            >
              Dismiss
            </button>
          </div>
        )}

        {submitting && (
          <div className="aptitude-info-banner" role="status">
            <span className="aptitude-inline-status">
              <Loader2 size={15} className="aptitude-spin" />
              {submissionStatusText || "Submitting your attempt to the server..."}
            </span>
          </div>
        )}

        {submissionError && (
          <div className="aptitude-alert aptitude-alert-error" role="alert">
            <AlertCircle size={18} />
            <div className="aptitude-alert-body">
              <strong>Submission notice</strong>
              <p>{submissionError}</p>
            </div>
            {isTimeUp && !submitting && typeof onRetryTimeout === "function" && (
              <button
                type="button"
                className="aptitude-retry-btn"
                onClick={onRetryTimeout}
              >
                Retry Status / Submit
              </button>
            )}
            <button
              type="button"
              className="aptitude-banner-dismiss"
              onClick={onDismissSubmissionError}
            >
              Dismiss
            </button>
          </div>
        )}

        {isTimeUp && !submitting && (
          <div className="aptitude-expired-banner" role="alert">
            <AlertTriangle size={19} />
            <div>
              <strong>Time Expired — Answers Locked</strong>
              <p>
                The server deadline has been reached and further answer edits are
                disabled. Timeout submission is handled automatically with the
                server.
              </p>
            </div>
          </div>
        )}

        <section
          className="aptitude-runner-progress-card"
          aria-label="Attempt progress"
        >
          <div className="aptitude-runner-progress-top">
            <span>
              Question {totalQuestions > 0 ? safeIndex + 1 : 0} of {totalQuestions}
            </span>
            <div className="aptitude-runner-counts">
              <span className="answered">
                <CheckCircle2 size={14} /> {answeredCount} Answered
              </span>
              <span className="unanswered">
                <HelpCircle size={14} /> {unansweredCount} Unanswered
              </span>
            </div>
          </div>

          <div className="aptitude-runner-progress-track">
            <div style={{ width: `${progressPercent}%` }} />
          </div>

          {totalQuestions > 0 && (
            <nav
              className="aptitude-question-palette"
              aria-label="Question navigator"
            >
              {questions.map((question, index) => {
                const isAnswered = Boolean(answers?.[String(question.questionId)]);
                const isCurrent = index === safeIndex;
                return (
                  <button
                    key={question.questionId ?? index}
                    type="button"
                    disabled={submitting}
                    className={`aptitude-palette-item ${
                      isCurrent ? "current" : ""
                    } ${isAnswered ? "answered" : "unanswered"}`}
                    onClick={() => onNavigate(index)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Question ${index + 1} (${
                      isAnswered ? "Answered" : "Unanswered"
                    })`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </nav>
          )}
        </section>

        {currentQuestion ? (
          <section className="aptitude-question-card">
            <div className="aptitude-question-card-top">
              <span className="aptitude-eyebrow">
                QUESTION {safeIndex + 1} OF {totalQuestions}
              </span>
              <span
                className={`aptitude-question-status ${
                  currentSelectedOption ? "answered" : "unanswered"
                }`}
              >
                {currentSelectedOption
                  ? `Selected: Option ${currentSelectedOption}`
                  : "Unanswered"}
              </span>
            </div>

            <h2 className="aptitude-question-prompt">
              {currentQuestion.questionText}
            </h2>

            <div
              className="aptitude-options"
              role="radiogroup"
              aria-label="Answer choices"
            >
              {currentOptions.map((option) => {
                const isChosen = currentSelectedOption === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={isChosen}
                    disabled={interactionLocked}
                    className={`aptitude-option-btn ${isChosen ? "chosen" : ""}`}
                    onClick={() => {
                      if (!interactionLocked) {
                        onSelectAnswer(currentQuestion.questionId, option.key);
                      }
                    }}
                  >
                    <span className="aptitude-option-key">{option.key}</span>
                    <span className="aptitude-option-text">{option.text}</span>
                    {isChosen && <CheckCircle2 size={17} />}
                  </button>
                );
              })}
            </div>

            <footer className="aptitude-runner-footer">
              <button
                type="button"
                className="aptitude-previous"
                disabled={submitting || safeIndex === 0}
                onClick={() => onNavigate(safeIndex - 1)}
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <div className="aptitude-runner-footer-actions">
                <button
                  type="button"
                  className="aptitude-previous"
                  disabled={submitting || safeIndex >= totalQuestions - 1}
                  onClick={() => onNavigate(safeIndex + 1)}
                >
                  Next
                  <ChevronRight size={16} />
                </button>

                <button
                  type="button"
                  className="aptitude-next aptitude-submit-btn"
                  disabled={interactionLocked}
                  onClick={handleOpenSubmitConfirm}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="aptitude-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Submit Test
                    </>
                  )}
                </button>
              </div>
            </footer>
          </section>
        ) : (
          <div className="aptitude-state-box">
            <p>No questions were returned for this attempt.</p>
          </div>
        )}
      </div>

      {showSubmitConfirm && !interactionLocked && (
        <div className="aptitude-modal-backdrop">
          <section
            className="aptitude-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aptitude-submit-title"
          >
            <h2 id="aptitude-submit-title">Submit aptitude test?</h2>
            <div className="aptitude-submit-summary">
              <div>
                <span>Answered</span>
                <strong>{answeredCount}</strong>
              </div>
              <div>
                <span>Unanswered</span>
                <strong>{unansweredCount}</strong>
              </div>
              <div>
                <span>Total Questions</span>
                <strong>{totalQuestions}</strong>
              </div>
            </div>
            {answeredCount === 0 ? (
              <p>
                You have answered 0 questions. Please answer at least 1 question
                before submitting manually.
              </p>
            ) : unansweredCount > 0 ? (
              <p>
                You still have {unansweredCount} unanswered{" "}
                {unansweredCount === 1 ? "question" : "questions"}. Unanswered
                questions will be counted as incorrect by the server. Submit now?
              </p>
            ) : (
              <p>
                All {totalQuestions} questions are answered. Once submitted, answers
                cannot be changed.
              </p>
            )}
            <div className="aptitude-confirm-actions">
              <button
                type="button"
                className="aptitude-previous"
                autoFocus
                onClick={() => setShowSubmitConfirm(false)}
              >
                Continue Test
              </button>
              <button
                type="button"
                className="aptitude-next"
                disabled={answeredCount === 0}
                onClick={handleConfirmManualSubmit}
              >
                Confirm Submit
              </button>
            </div>
          </section>
        </div>
      )}

      {showLeaveConfirm && !interactionLocked && (
        <div className="aptitude-modal-backdrop">
          <section
            className="aptitude-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aptitude-leave-title"
          >
            <h2 id="aptitude-leave-title">Leave active aptitude attempt?</h2>
            <p>
              Your attempt timer continues running on the server. Leaving now will
              return you to the test catalog and clear your locally saved attempt
              state from this browser session.
            </p>
            <div className="aptitude-confirm-actions">
              <button
                type="button"
                className="aptitude-previous"
                autoFocus
                onClick={() => setShowLeaveConfirm(false)}
              >
                Stay in Attempt
              </button>
              <button
                type="button"
                className="aptitude-danger-btn"
                onClick={() => {
                  setShowLeaveConfirm(false);
                  onConfirmLeave();
                }}
              >
                Leave Attempt
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default AptitudeAttemptRunner;
