import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";

import QuestionFeedbackCard from "./QuestionFeedbackCard.jsx";

function InterviewResults({ session, formatDateTime, onBackToHub }) {
  const questions = Array.isArray(session?.questions) ? session.questions : [];
  const hasOverallScore =
    session?.overallScore !== null && session?.overallScore !== undefined;

  return (
    <section className="mock-result">
      <div className="mock-session-header">
        <button
          type="button"
          className="mock-back-button"
          onClick={onBackToHub}
        >
          <ArrowLeft size={17} />
          Back to Setup & History
        </button>

        <span className="mock-status-pill completed">Completed (Read-Only)</span>
      </div>

      <div className="mock-result-icon">
        <Trophy size={38} />
      </div>

      <span className="mock-eyebrow">
        SESSION #{session?.sessionId} · COMPLETED REPORT
      </span>

      <h1>
        {session?.jobRole || "Mock Interview"} ·{" "}
        {session?.interviewCategory || "General"}
      </h1>

      <p>
        Difficulty: {session?.difficulty || "Not specified"} · Duration:{" "}
        {session?.durationMinutes != null
          ? `${session.durationMinutes} Minutes`
          : "Not specified"}
      </p>

      <div className="mock-result-grid">
        <div>
          <Star size={22} />
          <strong>
            {hasOverallScore
              ? `${Number(session.overallScore).toFixed(2)}%`
              : "—"}
          </strong>
          <span>Overall Score</span>
        </div>

        <div>
          <CheckCircle2 size={22} />
          <strong>
            {session?.completedQuestions ?? 0} / {session?.totalQuestions ?? questions.length}
          </strong>
          <span>Questions Answered</span>
        </div>

        <div>
          <Clock3 size={22} />
          <strong>{formatDateTime(session?.completedAt || session?.startedAt)}</strong>
          <span>{session?.completedAt ? "Completed At" : "Started At"}</span>
        </div>
      </div>

      {session?.overallFeedback && (
        <div className="mock-result-note">
          <Sparkles size={20} />
          <div>
            <strong>Overall Evaluation Summary</strong>
            <p>{session.overallFeedback}</p>
          </div>
        </div>
      )}

      <div className="mock-result-answers">
        <h2>Question-by-Question Review ({questions.length})</h2>

        {questions.length === 0 ? (
          <div className="mock-empty-state">
            <p>No question records were stored for this session.</p>
          </div>
        ) : (
          questions.map((item, idx) => {
            const displayOrder = item.questionOrder ?? idx + 1;
            const hasEvalData =
              item.answered ||
              item.feedback ||
              item.strengths ||
              item.improvements ||
              item.score !== null;

            return (
              <div
                className="mock-result-answer"
                key={item.responseId ?? displayOrder}
              >
                <div className="mock-detail-question-top">
                  <span className="mock-question-badge">
                    Question {displayOrder}
                    {item.questionType ? ` · ${item.questionType}` : ""}
                  </span>

                  <span
                    className={`mock-status-pill ${
                      item.answered ? "completed" : "pending"
                    }`}
                  >
                    {item.answered ? "Answered" : "Unanswered"}
                  </span>
                </div>

                <h4>{item.question}</h4>

                {item.answered && hasEvalData ? (
                  <QuestionFeedbackCard item={item} />
                ) : (
                  <div className="mock-unanswered-note">
                    <p>
                      No answer was submitted for this question. Unanswered
                      questions count as 0 toward the overall score.
                    </p>
                    {item.idealAnswer && (
                      <div className="mock-feedback-box ideal">
                        <span>
                          <Lightbulb size={14} />
                          Ideal Answer Guidance
                        </span>
                        <p>{item.idealAnswer}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <button
        type="button"
        className="mock-start-button mock-restart-button"
        onClick={onBackToHub}
      >
        <RotateCcw size={17} />
        Back to Setup & History
      </button>
    </section>
  );
}

export default InterviewResults;
