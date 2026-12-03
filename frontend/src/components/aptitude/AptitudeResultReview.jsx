import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HelpCircle,
  Trophy,
  XCircle,
} from "lucide-react";

import {
  classifyReviewQuestion,
  getQuestionOptions,
} from "../../utils/aptitudeAttempt.js";
import {
  formatCompletedDate,
  formatPercentage,
} from "../../utils/aptitudeCatalog.js";

function AptitudeResultReview({ submissionResult, onBackToCatalog }) {
  const [filterMode, setFilterMode] = useState("all"); // all | correct | incorrect | unanswered
  const [selectedBreakdownIndex, setSelectedBreakdownIndex] = useState(0);

  const breakdown = useMemo(
    () =>
      Array.isArray(submissionResult?.questionBreakdown)
        ? submissionResult.questionBreakdown.map((item, idx) => ({
            ...item,
            originalIndex: idx,
            reviewMeta: classifyReviewQuestion(item),
          }))
        : [],
    [submissionResult]
  );

  const counts = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;

    breakdown.forEach((item) => {
      if (item.reviewMeta.status === "correct") correct += 1;
      else if (item.reviewMeta.status === "unanswered") unanswered += 1;
      else incorrect += 1;
    });

    return {
      all: breakdown.length,
      correct,
      incorrect,
      unanswered,
    };
  }, [breakdown]);

  const filteredBreakdown = useMemo(() => {
    if (filterMode === "all") {
      return breakdown;
    }
    return breakdown.filter((item) => item.reviewMeta.status === filterMode);
  }, [breakdown, filterMode]);

  const safeIndex =
    filteredBreakdown.length > 0
      ? Math.min(Math.max(0, selectedBreakdownIndex), filteredBreakdown.length - 1)
      : 0;
  const activeItem =
    filteredBreakdown.length > 0 ? filteredBreakdown[safeIndex] : null;
  const activeOptions = getQuestionOptions(activeItem);

  const totalQuestions = Number(
    submissionResult?.totalQuestions ?? breakdown.length ?? 0
  );
  const correctAnswers = Number(submissionResult?.correctAnswers ?? 0);
  const answeredQuestions =
    submissionResult?.answeredQuestions !== null &&
    submissionResult?.answeredQuestions !== undefined
      ? Number(submissionResult.answeredQuestions)
      : counts.correct + counts.incorrect;
  const unansweredTotal = Math.max(0, totalQuestions - answeredQuestions);

  const handleChangeFilter = (nextFilter) => {
    setFilterMode(nextFilter);
    setSelectedBreakdownIndex(0);
  };

  return (
    <main className="aptitude-content">
      <div className="aptitude-review-shell">
        <header className="aptitude-runner-header">
          <div className="aptitude-runner-title-group">
            <div className="aptitude-runner-eyebrow-row">
              <span className="aptitude-eyebrow">SUBMISSION REVIEW · READ ONLY</span>
              {submissionResult?.category && (
                <span className="aptitude-category-pill purple">
                  {submissionResult.category}
                </span>
              )}
              {submissionResult?.timedOut ? (
                <span className="aptitude-record-badge legacy">
                  Timed Auto-Submit
                </span>
              ) : (
                <span className="aptitude-record-badge attempt">
                  Manual Submission
                </span>
              )}
            </div>
            <h1>{submissionResult?.testTitle || "Aptitude Result"}</h1>
            <p>
              {submissionResult?.message ||
                "Your attempt has been scored by the server."}
            </p>
          </div>

          <button
            type="button"
            className="aptitude-leave-btn"
            onClick={onBackToCatalog}
          >
            <ArrowLeft size={15} />
            Back to Catalog & History
          </button>
        </header>

        <section
          className="aptitude-stats"
          aria-label="Submitted aptitude result summary"
        >
          <div className="aptitude-stat-card">
            <div className="aptitude-stat-icon purple">
              <Trophy size={19} />
            </div>
            <span>Score Percentage</span>
            <strong>{formatPercentage(submissionResult?.score)}</strong>
            <small>Server-calculated grade</small>
          </div>

          <div className="aptitude-stat-card">
            <div className="aptitude-stat-icon green">
              <CheckCircle2 size={19} />
            </div>
            <span>Correct Answers</span>
            <strong>
              {correctAnswers} / {totalQuestions}
            </strong>
            <small>Exact server count</small>
          </div>

          <div className="aptitude-stat-card">
            <div className="aptitude-stat-icon blue">
              <Award size={19} />
            </div>
            <span>Answered vs Unanswered</span>
            <strong>
              {answeredQuestions} / {totalQuestions}
            </strong>
            <small>{unansweredTotal} unanswered</small>
          </div>

          <div className="aptitude-stat-card">
            <div className="aptitude-stat-icon orange">
              <Clock3 size={19} />
            </div>
            <span>Completed At</span>
            <strong className="aptitude-stat-date">
              {formatCompletedDate(submissionResult?.completedAt)}
            </strong>
            <small>Result ID #{submissionResult?.resultId ?? "—"}</small>
          </div>
        </section>

        {breakdown.length === 0 ? (
          <div className="aptitude-state-box aptitude-state-empty">
            <p>
              This completed result has been recorded in your result history, and
              question-level review details are unavailable in this summary view.
            </p>
          </div>
        ) : (
          <>
            <section
              className="aptitude-runner-progress-card"
              aria-label="Question breakdown navigation"
            >
              <div className="aptitude-review-filter-bar">
                <button
                  type="button"
                  className={`aptitude-review-filter-btn ${
                    filterMode === "all" ? "active" : ""
                  }`}
                  onClick={() => handleChangeFilter("all")}
                >
                  All ({counts.all})
                </button>
                <button
                  type="button"
                  className={`aptitude-review-filter-btn ${
                    filterMode === "correct" ? "active" : ""
                  }`}
                  onClick={() => handleChangeFilter("correct")}
                >
                  Correct ({counts.correct})
                </button>
                <button
                  type="button"
                  className={`aptitude-review-filter-btn ${
                    filterMode === "incorrect" ? "active" : ""
                  }`}
                  onClick={() => handleChangeFilter("incorrect")}
                >
                  Incorrect ({counts.incorrect})
                </button>
                <button
                  type="button"
                  className={`aptitude-review-filter-btn ${
                    filterMode === "unanswered" ? "active" : ""
                  }`}
                  onClick={() => handleChangeFilter("unanswered")}
                >
                  Unanswered ({counts.unanswered})
                </button>
              </div>

              {filteredBreakdown.length > 0 && (
                <nav
                  className="aptitude-question-palette"
                  aria-label="Review question navigator"
                >
                  {filteredBreakdown.map((item, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={item.questionId ?? item.originalIndex}
                        type="button"
                        className={`aptitude-palette-item review-${
                          item.reviewMeta.status
                        } ${isCurrent ? "current" : ""}`}
                        onClick={() => setSelectedBreakdownIndex(idx)}
                        aria-current={isCurrent ? "step" : undefined}
                        aria-label={`Review Question ${item.originalIndex + 1} (${
                          item.reviewMeta.status
                        })`}
                      >
                        {item.originalIndex + 1}
                      </button>
                    );
                  })}
                </nav>
              )}
            </section>

            {activeItem ? (
              <section className="aptitude-question-card" aria-live="polite">
                <div className="aptitude-question-card-top">
                  <span className="aptitude-eyebrow">
                    QUESTION {activeItem.originalIndex + 1} OF {totalQuestions}
                  </span>

                  {activeItem.reviewMeta.status === "correct" ? (
                    <span className="aptitude-review-badge correct">
                      <CheckCircle2 size={14} /> Correct
                    </span>
                  ) : activeItem.reviewMeta.status === "unanswered" ? (
                    <span className="aptitude-review-badge unanswered">
                      <HelpCircle size={14} /> Unanswered
                    </span>
                  ) : (
                    <span className="aptitude-review-badge incorrect">
                      <XCircle size={14} /> Incorrect
                    </span>
                  )}
                </div>

                <h2 className="aptitude-question-prompt">
                  {activeItem.questionText}
                </h2>

                <div className="aptitude-review-answers-summary">
                  <span>
                    <strong>Your Answer:</strong>{" "}
                    {activeItem.reviewMeta.selectedAnswer
                      ? `Option ${activeItem.reviewMeta.selectedAnswer}`
                      : "Not answered (counted incorrect)"}
                  </span>
                  <span>
                    <strong>Correct Answer:</strong>{" "}
                    {activeItem.reviewMeta.correctAnswer
                      ? `Option ${activeItem.reviewMeta.correctAnswer}`
                      : "Unavailable"}
                  </span>
                </div>

                <div className="aptitude-review-options">
                  {activeOptions.map((option) => {
                    const isCorrectOpt =
                      activeItem.reviewMeta.correctAnswer === option.key;
                    const isSelectedWrong =
                      activeItem.reviewMeta.selectedAnswer === option.key &&
                      !isCorrectOpt;

                    return (
                      <div
                        key={option.key}
                        className={`aptitude-review-option ${
                          isCorrectOpt
                            ? "correct"
                            : isSelectedWrong
                              ? "incorrect"
                              : ""
                        }`}
                      >
                        <span className="aptitude-option-key">{option.key}</span>
                        <span className="aptitude-option-text">{option.text}</span>
                        {isCorrectOpt && (
                          <span className="aptitude-option-tag correct">
                            Correct Answer
                          </span>
                        )}
                        {isSelectedWrong && (
                          <span className="aptitude-option-tag incorrect">
                            Your Choice
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="aptitude-explanation-box">
                  <strong>Explanation</strong>
                  <p>
                    {activeItem.reviewMeta.explanation ||
                      "No explanation provided for this question."}
                  </p>
                </div>

                <footer className="aptitude-runner-footer">
                  <button
                    type="button"
                    className="aptitude-previous"
                    disabled={safeIndex === 0}
                    onClick={() => setSelectedBreakdownIndex(safeIndex - 1)}
                  >
                    <ChevronLeft size={16} />
                    Previous Question
                  </button>

                  <span className="aptitude-runner-footer-hint">
                    Viewing {safeIndex + 1} of {filteredBreakdown.length} in this
                    filter
                  </span>

                  <button
                    type="button"
                    className="aptitude-next"
                    disabled={safeIndex >= filteredBreakdown.length - 1}
                    onClick={() => setSelectedBreakdownIndex(safeIndex + 1)}
                  >
                    Next Question
                    <ChevronRight size={16} />
                  </button>
                </footer>
              </section>
            ) : (
              <div className="aptitude-state-box aptitude-state-empty">
                <p>No questions match the selected filter.</p>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default AptitudeResultReview;
