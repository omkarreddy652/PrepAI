import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  Clock3,
  History,
  ListChecks,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  Video,
} from "lucide-react";

import { normalizeApiError } from "./api/client.js";
import {
  createMockInterviewSession,
  getMockInterviewHistory,
  getMockInterviewSessionDetails,
} from "./api/mockInterviewApi.js";
import ActiveInterviewSession from "./components/interview/ActiveInterviewSession.jsx";
import InterviewResults from "./components/interview/InterviewResults.jsx";
import "./MockInterview.css";

const ALLOWED_CATEGORIES = ["Technical", "HR", "Behavioral", "Mixed"];
const ALLOWED_DIFFICULTIES = ["Easy", "Medium", "Hard"];
const PRESET_ROLES = [
  "Java Developer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
  "Data Analyst",
];
const DURATION_OPTIONS = [10, 15, 20, 30];
const QUESTION_COUNT_OPTIONS = [1, 2, 3, 5, 7, 10];

function formatDateTime(value) {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatStatusLabel(status) {
  if (!status) {
    return "Unknown";
  }
  if (status.toUpperCase() === "COMPLETED") {
    return "Completed";
  }
  if (status.toUpperCase() === "IN_PROGRESS") {
    return "In Progress";
  }
  return status;
}

function MockInterview() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionParam = searchParams.get("session");

  // Setup state
  const [interviewCategory, setInterviewCategory] = useState("Technical");
  const [selectedRoleOption, setSelectedRoleOption] = useState("Java Developer");
  const [customJobRole, setCustomJobRole] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [questionCount, setQuestionCount] = useState(5);

  const [creatingSession, setCreatingSession] = useState(false);
  const [setupError, setSetupError] = useState("");

  // History state
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  // Active / completed session state
  const [activeSession, setActiveSession] = useState(null);
  const [loadingSessionId, setLoadingSessionId] = useState(null);
  const [detailError, setDetailError] = useState("");
  const [restoringSession, setRestoringSession] = useState(
    () => Boolean(sessionParam && /^\d+$/.test(sessionParam))
  );
  const loadedSessionIdRef = useRef(null);

  const effectiveJobRole =
    selectedRoleOption === "__custom__" ? customJobRole.trim() : selectedRoleOption;

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const sessions = await getMockInterviewHistory();
      setHistory(sessions);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setHistoryError(normalized.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getMockInterviewHistory()
      .then((sessions) => {
        if (active) {
          setHistory(sessions);
          setHistoryError("");
        }
      })
      .catch((error) => {
        if (active) {
          const normalized = normalizeApiError(error);
          setHistoryError(normalized.message);
        }
      })
      .finally(() => {
        if (active) {
          setHistoryLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Restore session from ?session=<id> on mount/reload or browser navigation
  useEffect(() => {
    if (!sessionParam) {
      loadedSessionIdRef.current = null;
      return undefined;
    }

    if (!/^\d+$/.test(sessionParam)) {
      return undefined;
    }

    const targetSessionId = Number(sessionParam);
    if (loadedSessionIdRef.current === targetSessionId) {
      return undefined;
    }

    let active = true;

    getMockInterviewSessionDetails(targetSessionId)
      .then((details) => {
        if (active) {
          loadedSessionIdRef.current = details.sessionId;
          setActiveSession(details);
          setDetailError("");
        }
      })
      .catch((error) => {
        if (active) {
          loadedSessionIdRef.current = null;
          const normalized = normalizeApiError(error);
          setDetailError(normalized.message);
          setSearchParams({}, { replace: true });
        }
      })
      .finally(() => {
        if (active) {
          setRestoringSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, [sessionParam, setSearchParams]);

  const stats = useMemo(() => {
    const completedSessions = history.filter(
      (s) => String(s.status || "").toUpperCase() === "COMPLETED"
    );
    const inProgressCount = history.filter(
      (s) => String(s.status || "").toUpperCase() !== "COMPLETED"
    ).length;

    const scoredSessions = completedSessions.filter(
      (s) => s.overallScore !== null && s.overallScore !== undefined && !Number.isNaN(Number(s.overallScore))
    );

    const avgScore =
      scoredSessions.length > 0
        ? (
            scoredSessions.reduce((acc, s) => acc + Number(s.overallScore), 0) /
            scoredSessions.length
          ).toFixed(1)
        : null;

    const totalMinutes = history.reduce(
      (acc, s) => acc + (typeof s.durationMinutes === "number" ? s.durationMinutes : 0),
      0
    );

    return {
      totalCount: history.length,
      completedCount: completedSessions.length,
      inProgressCount,
      avgScore,
      totalMinutes,
    };
  }, [history]);

  const validateSetup = () => {
    if (!ALLOWED_CATEGORIES.includes(interviewCategory)) {
      return "Please select a valid interview category (Technical, HR, Behavioral, or Mixed).";
    }
    if (!effectiveJobRole) {
      return "Please provide a target job role.";
    }
    if (effectiveJobRole.length > 150) {
      return "Job role must not exceed 150 characters.";
    }
    if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
      return "Please select a valid difficulty level (Easy, Medium, or Hard).";
    }
    const parsedDuration = Number(durationMinutes);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 5 || parsedDuration > 120) {
      return "Duration must be between 5 and 120 minutes.";
    }
    const parsedCount = Number(questionCount);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 10) {
      return "Number of questions must be between 1 and 10.";
    }
    return "";
  };

  const handleCreateSession = async (event) => {
    event.preventDefault();
    if (creatingSession) {
      return;
    }

    const validationError = validateSetup();
    if (validationError) {
      setSetupError(validationError);
      return;
    }

    setSetupError("");
    setDetailError("");
    setCreatingSession(true);

    try {
      const created = await createMockInterviewSession({
        interviewCategory,
        jobRole: effectiveJobRole,
        difficulty,
        durationMinutes: Number(durationMinutes),
        questionCount: Number(questionCount),
      });

      loadedSessionIdRef.current = created.sessionId;
      setActiveSession(created);
      setRestoringSession(false);
      setSearchParams({ session: String(created.sessionId) });
      setHistory((prev) => [
        created,
        ...prev.filter((item) => item.sessionId !== created.sessionId),
      ]);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSetupError(normalized.message);
    } finally {
      setCreatingSession(false);
    }
  };

  const handleOpenSession = async (sessionId) => {
    if (loadingSessionId !== null) {
      return;
    }
    setDetailError("");
    setLoadingSessionId(sessionId);

    try {
      const details = await getMockInterviewSessionDetails(sessionId);
      loadedSessionIdRef.current = details.sessionId;
      setActiveSession(details);
      setRestoringSession(false);
      setSearchParams({ session: String(details.sessionId) });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setDetailError(normalized.message);
    } finally {
      setLoadingSessionId(null);
    }
  };

  const syncSessionIntoHistory = useCallback((updatedSession) => {
    setHistory((prev) => {
      const exists = prev.some((item) => item.sessionId === updatedSession.sessionId);
      if (!exists) {
        return [updatedSession, ...prev];
      }
      return prev.map((item) =>
        item.sessionId === updatedSession.sessionId
          ? { ...item, ...updatedSession }
          : item
      );
    });
  }, []);

  const handleSessionUpdated = useCallback(
    (updatedSession) => {
      loadedSessionIdRef.current = updatedSession.sessionId;
      setActiveSession(updatedSession);
      syncSessionIntoHistory(updatedSession);
    },
    [syncSessionIntoHistory]
  );

  const handleSessionCompleted = useCallback(
    (completedSession) => {
      loadedSessionIdRef.current = completedSession.sessionId;
      setActiveSession(completedSession);
      syncSessionIntoHistory(completedSession);
    },
    [syncSessionIntoHistory]
  );

  const handleBackToHub = () => {
    loadedSessionIdRef.current = null;
    setActiveSession(null);
    setRestoringSession(false);
    setDetailError("");
    setSearchParams({});
    loadHistory();
  };

  const visibleSession = sessionParam ? activeSession : null;
  const isRestoringView =
    !visibleSession &&
    Boolean(sessionParam && /^\d+$/.test(sessionParam)) &&
    restoringSession;

  return (
    <div className="mock-page">
      <main className="mock-content">
        {isRestoringView ? (
          <section className="mock-session-detail-card">
            <div className="mock-empty-state">
              <Loader2 size={26} className="mock-spin" />
              <strong>Restoring interview session...</strong>
              <p>Loading your saved questions and progress from the server.</p>
            </div>
          </section>
        ) : !visibleSession ? (
          <>
            {/* PAGE HEADING */}
            <section className="mock-heading">
              <div>
                <span className="mock-eyebrow">PRACTICE WITH AI</span>
                <h1>AI Mock Interview</h1>
                <p>
                  Configure role-based mock interviews powered by Gemini AI and review your session history.
                </p>
              </div>

              <div className="mock-heading-badge">
                <Sparkles size={18} />
                Gemini AI Interview Engine
              </div>
            </section>

            {/* REAL SESSION STATISTICS */}
            <section className="mock-stats">
              <div className="mock-stat-card">
                <div className="mock-stat-icon purple">
                  <Video size={20} />
                </div>
                <span>Completed Interviews</span>
                <strong>{stats.completedCount}</strong>
                <small>{stats.totalCount} total sessions</small>
              </div>

              <div className="mock-stat-card">
                <div className="mock-stat-icon blue">
                  <Star size={20} />
                </div>
                <span>Average Score</span>
                <strong>{stats.avgScore !== null ? `${stats.avgScore}%` : "—"}</strong>
                <small>
                  {stats.avgScore !== null ? "Across completed sessions" : "Complete a session to score"}
                </small>
              </div>

              <div className="mock-stat-card">
                <div className="mock-stat-icon green">
                  <Clock3 size={20} />
                </div>
                <span>Planned Practice</span>
                <strong>{stats.totalMinutes > 0 ? `${stats.totalMinutes}m` : "0m"}</strong>
                <small>Across recorded sessions</small>
              </div>

              <div className="mock-stat-card">
                <div className="mock-stat-icon orange">
                  <Trophy size={20} />
                </div>
                <span>In-Progress Sessions</span>
                <strong>{stats.inProgressCount}</strong>
                <small>Available in history below</small>
              </div>
            </section>

            {/* MAIN SETUP CONFIGURATION */}
            <section className="mock-setup-grid">
              <form className="mock-setup-card" onSubmit={handleCreateSession} noValidate>
                <div className="mock-section-title">
                  <div>
                    <h2>Configure Your Interview</h2>
                    <p>Customize your session parameters to generate tailored questions.</p>
                  </div>

                  <div className="setup-title-icon">
                    <BriefcaseBusiness size={21} />
                  </div>
                </div>

                <div className="mock-form-grid">
                  <div className="mock-field">
                    <label htmlFor="interviewCategory">Interview Category</label>
                    <select
                      id="interviewCategory"
                      value={interviewCategory}
                      onChange={(event) => {
                        setInterviewCategory(event.target.value);
                        setSetupError("");
                      }}
                      disabled={creatingSession}
                    >
                      <option value="Technical">Technical</option>
                      <option value="HR">HR</option>
                      <option value="Behavioral">Behavioral</option>
                      <option value="Mixed">Mixed</option>
                    </select>
                  </div>

                  <div className="mock-field">
                    <label htmlFor="jobRole">Target Job Role</label>
                    <select
                      id="jobRole"
                      value={selectedRoleOption}
                      onChange={(event) => {
                        setSelectedRoleOption(event.target.value);
                        setSetupError("");
                      }}
                      disabled={creatingSession}
                    >
                      {PRESET_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                      <option value="__custom__">Custom Role...</option>
                    </select>
                  </div>

                  {selectedRoleOption === "__custom__" && (
                    <div className="mock-field mock-field-full">
                      <label htmlFor="customJobRole">Custom Job Role</label>
                      <input
                        id="customJobRole"
                        type="text"
                        maxLength={150}
                        placeholder="e.g., Spring Boot Backend Engineer"
                        value={customJobRole}
                        onChange={(event) => {
                          setCustomJobRole(event.target.value);
                          setSetupError("");
                        }}
                        disabled={creatingSession}
                      />
                    </div>
                  )}

                  <div className="mock-field">
                    <label htmlFor="difficulty">Difficulty Level</label>
                    <select
                      id="difficulty"
                      value={difficulty}
                      onChange={(event) => {
                        setDifficulty(event.target.value);
                        setSetupError("");
                      }}
                      disabled={creatingSession}
                    >
                      {ALLOWED_DIFFICULTIES.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mock-field">
                    <label htmlFor="durationMinutes">Duration (Minutes)</label>
                    <select
                      id="durationMinutes"
                      value={durationMinutes}
                      onChange={(event) => {
                        setDurationMinutes(Number(event.target.value));
                        setSetupError("");
                      }}
                      disabled={creatingSession}
                    >
                      {DURATION_OPTIONS.map((mins) => (
                        <option key={mins} value={mins}>
                          {mins} Minutes
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mock-field">
                    <label htmlFor="questionCount">Number of Questions</label>
                    <select
                      id="questionCount"
                      value={questionCount}
                      onChange={(event) => {
                        setQuestionCount(Number(event.target.value));
                        setSetupError("");
                      }}
                      disabled={creatingSession}
                    >
                      {QUESTION_COUNT_OPTIONS.map((count) => (
                        <option key={count} value={count}>
                          {count} {count === 1 ? "Question" : "Questions"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mock-session-summary">
                  <div>
                    <span>Selected Interview</span>
                    <strong>
                      {interviewCategory} · {difficulty}
                    </strong>
                  </div>

                  <div>
                    <span>Target Role</span>
                    <strong>{effectiveJobRole || "Not specified"}</strong>
                  </div>

                  <div>
                    <span>Scope</span>
                    <strong>
                      {questionCount} {questionCount === 1 ? "Question" : "Questions"} · {durationMinutes}m
                    </strong>
                  </div>
                </div>

                {setupError && (
                  <div className="mock-alert mock-alert-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{setupError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="mock-start-button"
                  disabled={creatingSession}
                >
                  {creatingSession ? (
                    <>
                      <Loader2 size={17} className="mock-spin" />
                      Generating Questions...
                    </>
                  ) : (
                    <>
                      <Play size={17} />
                      Generate & Start Interview
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

                <p className="mock-disclaimer">
                  <CheckCircle2 size={14} />
                  Questions are generated dynamically on the server using Gemini AI.
                </p>
              </form>

              {/* RIGHT INFORMATION */}
              <aside className="mock-info-card">
                <div className="mock-ai-avatar">
                  <Bot size={34} />
                  <span />
                </div>

                <h2>Meet Your AI Interviewer</h2>

                <p>
                  Practice with dynamic interview sessions tailored to your target role, category, and difficulty level.
                </p>

                <div className="mock-benefit">
                  <CheckCircle2 size={17} />
                  Role-specific Gemini questions
                </div>

                <div className="mock-benefit">
                  <CheckCircle2 size={17} />
                  Configurable question count (1–10)
                </div>

                <div className="mock-benefit">
                  <CheckCircle2 size={17} />
                  Persisted session history & review
                </div>

                <div className="mock-info-note">
                  <Sparkles size={17} />
                  <span>
                    Ideal answers remain hidden until questions are answered or the session is completed.
                  </span>
                </div>
              </aside>
            </section>

            {/* INTERVIEW HISTORY */}
            <section className="mock-history-card">
              <div className="mock-history-header">
                <div className="mock-history-title">
                  <div className="setup-title-icon">
                    <History size={20} />
                  </div>
                  <div>
                    <h2>Interview History</h2>
                    <p>Review your previous and in-progress mock interview sessions.</p>
                  </div>
                </div>

                <button
                  type="button"
                  className="mock-refresh-button"
                  onClick={loadHistory}
                  disabled={historyLoading}
                >
                  <RefreshCw size={15} className={historyLoading ? "mock-spin" : ""} />
                  Refresh
                </button>
              </div>

              {detailError && (
                <div className="mock-alert mock-alert-error" role="alert">
                  <AlertCircle size={16} />
                  <span>{detailError}</span>
                </div>
              )}

              {historyLoading ? (
                <div className="mock-empty-state">
                  <Loader2 size={24} className="mock-spin" />
                  <p>Loading your interview history...</p>
                </div>
              ) : historyError ? (
                <div className="mock-alert mock-alert-error" role="alert">
                  <AlertCircle size={16} />
                  <span>{historyError}</span>
                </div>
              ) : history.length === 0 ? (
                <div className="mock-empty-state">
                  <ListChecks size={28} />
                  <strong>No mock interviews yet</strong>
                  <p>Configure and generate your first AI mock interview above to get started.</p>
                </div>
              ) : (
                <div className="mock-history-list">
                  {history.map((session) => {
                    const isCompleted =
                      String(session.status || "").toUpperCase() === "COMPLETED";
                    const hasScore =
                      session.overallScore !== null &&
                      session.overallScore !== undefined;
                    const isOpening = loadingSessionId === session.sessionId;

                    return (
                      <article key={session.sessionId} className="mock-history-item">
                        <div className="mock-history-main">
                          <div className="mock-history-top">
                            <strong>{session.jobRole || "General Interview"}</strong>
                            <span
                              className={`mock-status-pill ${
                                isCompleted ? "completed" : "in-progress"
                              }`}
                            >
                              {formatStatusLabel(session.status)}
                            </span>
                          </div>

                          <div className="mock-history-meta">
                            <span>{session.interviewCategory || "General"}</span>
                            <span>·</span>
                            <span>{session.difficulty || "Standard"}</span>
                            <span>·</span>
                            <span>
                              {session.completedQuestions ?? 0}/
                              {session.totalQuestions ?? "—"} answered
                            </span>
                            {session.durationMinutes != null && (
                              <>
                                <span>·</span>
                                <span>{session.durationMinutes} min</span>
                              </>
                            )}
                          </div>

                          <div className="mock-history-date">
                            <CalendarClock size={13} />
                            <span>Started: {formatDateTime(session.startedAt)}</span>
                          </div>
                        </div>

                        <div className="mock-history-actions">
                          <div className="mock-history-score">
                            <span>Score</span>
                            <strong>
                              {hasScore ? `${Number(session.overallScore).toFixed(2)}%` : "—"}
                            </strong>
                          </div>

                          <button
                            type="button"
                            className="mock-view-session-button"
                            onClick={() => handleOpenSession(session.sessionId)}
                            disabled={loadingSessionId !== null}
                          >
                            {isOpening ? (
                              <>
                                <Loader2 size={14} className="mock-spin" />
                                Opening...
                              </>
                            ) : (
                              <>
                                {isCompleted ? "View Results" : "Resume Interview"}
                                <ArrowRight size={14} />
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
          </>
        ) : String(visibleSession.status || "").toUpperCase() === "COMPLETED" ? (
          <InterviewResults
            session={visibleSession}
            formatDateTime={formatDateTime}
            onBackToHub={handleBackToHub}
          />
        ) : (
          <ActiveInterviewSession
            key={visibleSession.sessionId}
            session={visibleSession}
            onSessionUpdated={handleSessionUpdated}
            onSessionCompleted={handleSessionCompleted}
            onBackToHub={handleBackToHub}
          />
        )}
      </main>
    </div>
  );
}

export default MockInterview;
