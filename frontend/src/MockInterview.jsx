
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Video,
} from "lucide-react";

import "./MockInterview.css";

const interviewQuestions = {
  Technical: [
    "Tell me about yourself and your technical background.",
    "Explain the difference between an interface and an abstract class in Java.",
    "What is the difference between SQL and NoSQL databases?",
    "How would you approach debugging a performance issue in an application?",
    "Describe a technical project you have worked on.",
  ],
  HR: [
    "Tell me about yourself.",
    "What are your greatest strengths?",
    "Why do you want to join our company?",
    "Describe a challenge you faced and how you handled it.",
    "Where do you see yourself in five years?",
  ],
  Mixed: [
    "Tell me about yourself and your technical background.",
    "Explain object-oriented programming concepts.",
    "Describe a challenging project you have completed.",
    "How do you handle working under pressure?",
    "Why should we hire you?",
  ],
};

function MockInterview() {
  const [interviewType, setInterviewType] = useState("Technical");
  const [jobRole, setJobRole] = useState("Java Developer");
  const [difficulty, setDifficulty] = useState("Medium");
  const [duration, setDuration] = useState("15 Minutes");

  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState([]);
  const [isRecording, setIsRecording] = useState(false);

  const questions = interviewQuestions[interviewType];

  const startInterview = () => {
    setCurrentQuestion(0);
    setAnswer("");
    setAnswers([]);
    setCompleted(false);
    setIsRecording(false);
    setStarted(true);
  };

  const saveAnswer = () => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentQuestion] = answer.trim();

    setAnswers(updatedAnswers);
    setAnswer("");

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((previous) => previous + 1);
    } else {
      setStarted(false);
      setCompleted(true);
      setIsRecording(false);
    }
  };

  const previousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion((previous) => previous - 1);
      setAnswer(answers[currentQuestion - 1] || "");
    }
  };

  const restartInterview = () => {
    setStarted(false);
    setCompleted(false);
    setCurrentQuestion(0);
    setAnswer("");
    setAnswers([]);
    setIsRecording(false);
  };

  const answeredCount = answers.filter(
    (item) => item && item.length > 0
  ).length;

  return (
    <div className="mock-page">

      {/* TOP HEADER */}

      <header className="mock-topbar">
        <div className="mock-breadcrumb">
          <span>Pages</span>
          <span>/</span>
          <strong>AI Mock Interview</strong>
        </div>

        <div className="mock-top-actions">
          <div className="mock-search">
            <Sparkles size={15} />
            <span>AI Interview Assistant</span>
          </div>
          <div className="mock-user-avatar">O</div>
        </div>
      </header>

      <main className="mock-content">

        {!started && !completed && (
          <>
            {/* PAGE HEADING */}

            <section className="mock-heading">
              <div>
                <span className="mock-eyebrow">
                  PRACTICE WITH AI
                </span>

                <h1>AI Mock Interview</h1>

                <p>
                  Build confidence and improve your interview
                  skills with personalized AI-powered practice.
                </p>
              </div>

              <div className="mock-heading-badge">
                <Sparkles size={18} />
                Smart Interview Practice
              </div>
            </section>

            {/* STATISTICS */}

            <section className="mock-stats">

              <div className="mock-stat-card">
                <div className="mock-stat-icon purple">
                  <Video size={20} />
                </div>
                <span>Interviews Completed</span>
                <strong>08</strong>
                <small>+2 this week</small>
              </div>

              <div className="mock-stat-card">
                <div className="mock-stat-icon blue">
                  <Star size={20} />
                </div>
                <span>Average Performance</span>
                <strong>82%</strong>
                <small>+5% this month</small>
              </div>

              <div className="mock-stat-card">
                <div className="mock-stat-icon green">
                  <Clock3 size={20} />
                </div>
                <span>Practice Time</span>
                <strong>4.5h</strong>
                <small>This month</small>
              </div>

              <div className="mock-stat-card">
                <div className="mock-stat-icon orange">
                  <Trophy size={20} />
                </div>
                <span>Current Level</span>
                <strong>Intermediate</strong>
                <small>Keep improving</small>
              </div>

            </section>

            {/* MAIN CONFIGURATION */}

            <section className="mock-setup-grid">

              <div className="mock-setup-card">

                <div className="mock-section-title">
                  <div>
                    <h2>Configure Your Interview</h2>
                    <p>
                      Customize your session before getting started.
                    </p>
                  </div>

                  <div className="setup-title-icon">
                    <BriefcaseBusiness size={21} />
                  </div>
                </div>

                <div className="mock-form-grid">

                  <div className="mock-field">
                    <label>Interview Type</label>

                    <select
                      value={interviewType}
                      onChange={(event) =>
                        setInterviewType(event.target.value)
                      }
                    >
                      <option value="Technical">Technical Interview</option>
                      <option value="HR">HR Interview</option>
                      <option value="Mixed">Mixed Interview</option>
                    </select>
                  </div>

                  <div className="mock-field">
                    <label>Target Job Role</label>

                    <select
                      value={jobRole}
                      onChange={(event) =>
                        setJobRole(event.target.value)
                      }
                    >
                      <option>Java Developer</option>
                      <option>Frontend Developer</option>
                      <option>Backend Developer</option>
                      <option>Full Stack Developer</option>
                      <option>Software Engineer</option>
                      <option>Data Analyst</option>
                    </select>
                  </div>

                  <div className="mock-field">
                    <label>Difficulty Level</label>

                    <select
                      value={difficulty}
                      onChange={(event) =>
                        setDifficulty(event.target.value)
                      }
                    >
                      <option>Easy</option>
                      <option>Medium</option>
                      <option>Hard</option>
                    </select>
                  </div>

                  <div className="mock-field">
                    <label>Interview Duration</label>

                    <select
                      value={duration}
                      onChange={(event) =>
                        setDuration(event.target.value)
                      }
                    >
                      <option>10 Minutes</option>
                      <option>15 Minutes</option>
                      <option>20 Minutes</option>
                      <option>30 Minutes</option>
                    </select>
                  </div>

                </div>

                <div className="mock-session-summary">
                  <div>
                    <span>Selected Interview</span>
                    <strong>{interviewType} · {difficulty}</strong>
                  </div>

                  <div>
                    <span>Questions</span>
                    <strong>{questions.length} Questions</strong>
                  </div>

                  <div>
                    <span>Duration</span>
                    <strong>{duration}</strong>
                  </div>
                </div>

                <button
                  className="mock-start-button"
                  onClick={startInterview}
                >
                  <Play size={17} />
                  Start Mock Interview
                  <ArrowRight size={17} />
                </button>

                <p className="mock-disclaimer">
                  <CheckCircle2 size={14} />
                  Practice session with sample questions.
                  AI evaluation will be connected later.
                </p>

              </div>

              {/* RIGHT INFORMATION */}

              <aside className="mock-info-card">

                <div className="mock-ai-avatar">
                  <Bot size={34} />
                  <span />
                </div>

                <h2>Meet Your AI Interviewer</h2>

                <p>
                  Practice in a comfortable environment with
                  structured interview questions designed to
                  help you prepare for real opportunities.
                </p>

                <div className="mock-benefit">
                  <CheckCircle2 size={17} />
                  Role-based questions
                </div>

                <div className="mock-benefit">
                  <CheckCircle2 size={17} />
                  Different difficulty levels
                </div>

                <div className="mock-benefit">
                  <CheckCircle2 size={17} />
                  Answer-by-answer practice
                </div>

                <div className="mock-info-note">
                  <Sparkles size={17} />
                  <span>
                    Consistent practice is the key to interview success.
                  </span>
                </div>

              </aside>

            </section>

            {/* INTERVIEW TIPS */}

            <section className="mock-tips-card">
              <div className="mock-tips-icon">
                <Sparkles size={20} />
              </div>

              <div>
                <strong>Before you begin</strong>
                <p>
                  Find a quiet place, review your projects,
                  and answer each question clearly and confidently.
                </p>
              </div>
            </section>
          </>
        )}

        {/* ACTIVE INTERVIEW */}

        {started && (
          <section className="mock-session">

            <div className="mock-session-header">
              <button
                className="mock-back-button"
                onClick={restartInterview}
              >
                <ArrowLeft size={17} />
                Exit Interview
              </button>

              <span className="mock-live-label">
                <span />
                INTERVIEW IN PROGRESS
              </span>

              <span className="mock-question-count">
                Question {currentQuestion + 1} of {questions.length}
              </span>
            </div>

            <div className="mock-progress-track">
              <div
                style={{
                  width: `${((currentQuestion + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            <div className="mock-session-body">

              <div className="mock-interviewer-panel">

                <div className="mock-large-ai-avatar">
                  <Bot size={55} />
                </div>

                <h2>AI Interviewer</h2>
                <p>Virtual Interview Assistant</p>

                <div className="mock-interviewer-status">
                  <span />
                  Ready to listen
                </div>

                <div className="mock-interview-details">
                  <div>
                    <span>Role</span>
                    <strong>{jobRole}</strong>
                  </div>
                  <div>
                    <span>Type</span>
                    <strong>{interviewType}</strong>
                  </div>
                  <div>
                    <span>Difficulty</span>
                    <strong>{difficulty}</strong>
                  </div>
                </div>

              </div>

              <div className="mock-question-panel">

                <span className="mock-eyebrow">
                  CURRENT QUESTION
                </span>

                <h2>{questions[currentQuestion]}</h2>

                <p className="mock-question-help">
                  Take a moment to think about your answer.
                  Provide clear explanations and relevant examples.
                </p>

                <label className="mock-answer-label">
                  Your Answer
                </label>

                <textarea
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Type your answer here..."
                  rows={8}
                />

                <div className="mock-answer-tools">

                  <span>
                    {answer.trim().length} characters
                  </span>

                  <button
                    className={
                      isRecording
                        ? "mock-record-button recording"
                        : "mock-record-button"
                    }
                    onClick={() => setIsRecording(!isRecording)}
                    type="button"
                  >
                    {isRecording ? (
                      <>
                        <MicOff size={16} />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic size={16} />
                        Voice Input
                      </>
                    )}
                  </button>

                </div>

                {isRecording && (
                  <div className="mock-recording-message">
                    Voice recording is a visual demo only.
                    Microphone processing is not connected yet.
                  </div>
                )}

                <div className="mock-question-actions">

                  <button
                    className="mock-previous-button"
                    onClick={previousQuestion}
                    disabled={currentQuestion === 0}
                  >
                    <ArrowLeft size={16} />
                    Previous
                  </button>

                  <button
                    className="mock-next-button"
                    onClick={saveAnswer}
                    disabled={!answer.trim()}
                  >
                    {currentQuestion === questions.length - 1
                      ? "Finish Interview"
                      : "Next Question"}

                    {currentQuestion === questions.length - 1
                      ? <CheckCircle2 size={17} />
                      : <ArrowRight size={17} />}
                  </button>

                </div>

              </div>

            </div>

          </section>
        )}

        {/* COMPLETION REPORT */}

        {completed && (
          <section className="mock-result">

            <div className="mock-result-icon">
              <Trophy size={38} />
            </div>

            <span className="mock-eyebrow">
              SESSION COMPLETED
            </span>

            <h1>Great job! Interview completed.</h1>

            <p>
              You have completed your {interviewType.toLowerCase()}
              {" "}practice session for {jobRole}.
            </p>

            <div className="mock-result-grid">

              <div>
                <CheckCircle2 size={22} />
                <strong>{answeredCount}/{questions.length}</strong>
                <span>Questions Answered</span>
              </div>

              <div>
                <Clock3 size={22} />
                <strong>{duration}</strong>
                <span>Selected Duration</span>
              </div>

              <div>
                <Star size={22} />
                <strong>Pending</strong>
                <span>AI Performance Score</span>
              </div>

            </div>

            <div className="mock-result-note">
              <Sparkles size={20} />
              <div>
                <strong>Your practice session is saved locally.</strong>
                <p>
                  Automated scoring, detailed feedback, and
                  interview history will be available after backend
                  integration.
                </p>
              </div>
            </div>

            <div className="mock-result-answers">
              <h2>Your Answers</h2>

              {questions.map((question, index) => (
                <div className="mock-result-answer" key={index}>
                  <strong>
                    {index + 1}. {question}
                  </strong>

                  <p>
                    {answers[index] || "No answer submitted."}
                  </p>
                </div>
              ))}
            </div>

            <button
              className="mock-start-button mock-restart-button"
              onClick={restartInterview}
            >
              <RotateCcw size={17} />
              Start Another Interview
            </button>

          </section>
        )}

      </main>
    </div>
  );
}

export default MockInterview;
