import {
  CheckCircle2,
  Lightbulb,
  MessageSquareText,
  Sparkles,
  TrendingUp,
} from "lucide-react";

function QuestionFeedbackCard({ item }) {
  if (!item) {
    return null;
  }

  const hasScore = item.score !== null && item.score !== undefined;

  return (
    <div className="mock-feedback-card">
      <div className="mock-feedback-header">
        <div className="mock-feedback-title">
          <CheckCircle2 size={17} />
          <strong>AI Evaluation</strong>
        </div>

        {hasScore && (
          <span className="mock-score-badge">
            Score: {Number(item.score).toFixed(2)} / 100
          </span>
        )}
      </div>

      {item.answer && (
        <div className="mock-feedback-section">
          <span className="mock-feedback-label">
            <MessageSquareText size={14} />
            Your Submitted Answer
          </span>
          <p>{item.answer}</p>
        </div>
      )}

      {item.feedback && (
        <div className="mock-feedback-section">
          <span className="mock-feedback-label">
            <Sparkles size={14} />
            Feedback
          </span>
          <p>{item.feedback}</p>
        </div>
      )}

      {(item.strengths || item.improvements) && (
        <div className="mock-feedback-two-col">
          {item.strengths && (
            <div className="mock-feedback-box strengths">
              <span>
                <CheckCircle2 size={14} />
                Strengths
              </span>
              <p>{item.strengths}</p>
            </div>
          )}

          {item.improvements && (
            <div className="mock-feedback-box improvements">
              <span>
                <TrendingUp size={14} />
                Areas for Improvement
              </span>
              <p>{item.improvements}</p>
            </div>
          )}
        </div>
      )}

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
  );
}

export default QuestionFeedbackCard;
