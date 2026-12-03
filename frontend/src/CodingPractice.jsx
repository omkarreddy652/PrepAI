import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Code2,
  History,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Send,
  Target,
  Terminal,
  Trophy,
  XCircle,
  RotateCcw,
} from "lucide-react";

import { normalizeApiError } from "./api/client.js";
import {
  getCodingQuestionById,
  getCodingQuestions,
  getCodingVisibleTestCases,
  getMyCodingSubmissions,
  runCodingCode,
  submitCodingCode,
} from "./api/codingApi.js";
import "./CodingPractice.css";

const SUPPORTED_LANGUAGES = ["Python", "Java", "C", "C++"];
const MAX_SOURCE_CODE_LENGTH = 50000;
const MAX_CUSTOM_INPUT_LENGTH = 10000;

const LANGUAGE_TEMPLATES = {
  Python: `import sys


def solve():
    data = sys.stdin.read().strip()
    # Read from stdin and print the final answer to stdout
    if data:
        print(data)


if __name__ == "__main__":
    solve()
`,
  Java: `import java.io.BufferedReader;
import java.io.InputStreamReader;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // Read input from stdin and print the final answer to stdout
        String line = br.readLine();
        if (line != null) {
            System.out.println(line.trim());
        }
    }
}
`,
  C: `#include <stdio.h>

int main(void) {
    // Read input from stdin and print the final answer to stdout
    return 0;
}
`,
  "C++": `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Read input from cin and print the final answer to cout
    return 0;
}
`,
};

function getTemplateForLanguage(language) {
  return LANGUAGE_TEMPLATES[language] || LANGUAGE_TEMPLATES.Python;
}

function formatLanguageLabel(value) {
  if (!value) {
    return "—";
  }
  const lower = String(value).trim().toLowerCase();
  if (lower === "python") return "Python";
  if (lower === "java") return "Java";
  if (lower === "c") return "C";
  if (lower === "c++") return "C++";
  return value;
}

function getStatusBadgeClass(status) {
  const normalized = String(status || "").trim().toLowerCase();
  if (normalized === "accepted") return "accepted";
  if (normalized === "wrong answer") return "wrong-answer";
  if (
    normalized === "compilation error" ||
    normalized === "runtime error" ||
    normalized === "time limit exceeded" ||
    normalized === "execution error"
  ) {
    return "error";
  }
  return "pending";
}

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

function formatExecutionTime(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) {
    return "—";
  }
  return `${Number(seconds).toFixed(3)}s`;
}

function CodingPractice() {
  const [questions, setQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [questionsError, setQuestionsError] = useState("");

  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [detailState, setDetailState] = useState({
    questionId: null,
    detail: null,
    visibleTestCases: [],
    error: "",
  });
  const [detailRetryNonce, setDetailRetryNonce] = useState(0);

  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(true);
  const [submissionsError, setSubmissionsError] = useState("");
  const [historyFilter, setHistoryFilter] = useState("current"); // "current" | "all"

  const [difficulty, setDifficulty] = useState("All");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  const [language, setLanguage] = useState("Python");
  const [drafts, setDrafts] = useState({});
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState("");

  const [activeTab, setActiveTab] = useState("Description"); // "Description" | "Output" | "Submissions"
  const [runningCode, setRunningCode] = useState(false);
  const [submittingCode, setSubmittingCode] = useState(false);
  const [executionMode, setExecutionMode] = useState(null); // "run" | "submit"
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [executionError, setExecutionError] = useState("");

  useEffect(() => {
    let active = true;

    getCodingQuestions()
      .then((list) => {
        if (!active) return;
        setQuestions(list);
        setQuestionsError("");
        if (list.length > 0) {
          setSelectedQuestionId((prev) =>
            prev !== null && list.some((q) => q.questionId === prev)
              ? prev
              : list[0].questionId
          );
        }
      })
      .catch((error) => {
        if (!active) return;
        setQuestionsError(normalizeApiError(error).message);
      })
      .finally(() => {
        if (active) {
          setQuestionsLoading(false);
        }
      });

    getMyCodingSubmissions()
      .then((list) => {
        if (!active) return;
        setSubmissions(list);
        setSubmissionsError("");
      })
      .catch((error) => {
        if (!active) return;
        setSubmissionsError(normalizeApiError(error).message);
      })
      .finally(() => {
        if (active) {
          setSubmissionsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (selectedQuestionId === null) {
      return undefined;
    }

    let active = true;

    Promise.all([
      getCodingQuestionById(selectedQuestionId),
      getCodingVisibleTestCases(selectedQuestionId),
    ])
      .then(([detail, visibleCases]) => {
        if (!active) return;
        setDetailState({
          questionId: selectedQuestionId,
          detail,
          visibleTestCases: visibleCases,
          error: "",
        });
      })
      .catch((error) => {
        if (!active) return;
        setDetailState({
          questionId: selectedQuestionId,
          detail: null,
          visibleTestCases: [],
          error: normalizeApiError(error).message,
        });
      });

    return () => {
      active = false;
    };
  }, [selectedQuestionId, detailRetryNonce]);

  const reloadQuestions = useCallback(async () => {
    setQuestionsLoading(true);
    setQuestionsError("");
    try {
      const list = await getCodingQuestions();
      setQuestions(list);
      if (list.length > 0) {
        setSelectedQuestionId((prev) =>
          prev !== null && list.some((q) => q.questionId === prev)
            ? prev
            : list[0].questionId
        );
      }
    } catch (error) {
      setQuestionsError(normalizeApiError(error).message);
    } finally {
      setQuestionsLoading(false);
    }
  }, []);

  const reloadSubmissions = useCallback(async () => {
    setSubmissionsLoading(true);
    setSubmissionsError("");
    try {
      const list = await getMyCodingSubmissions();
      setSubmissions(list);
    } catch (error) {
      setSubmissionsError(normalizeApiError(error).message);
    } finally {
      setSubmissionsLoading(false);
    }
  }, []);

  const questionLookup = useMemo(() => {
    const map = new Map();
    questions.forEach((q) => map.set(q.questionId, q));
    return map;
  }, [questions]);

  const categories = useMemo(() => {
    const set = new Set();
    questions.forEach((q) => {
      if (q.category && q.category.trim()) {
        set.add(q.category.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const qSearch = search.trim().toLowerCase();
    return questions.filter((item) => {
      const matchesDifficulty =
        difficulty === "All" ||
        String(item.difficulty || "").toLowerCase() === difficulty.toLowerCase();

      const itemCat = (item.category || "").trim();
      const matchesCategory = category === "All" || itemCat === category;

      const matchesSearch =
        !qSearch ||
        String(item.title || "").toLowerCase().includes(qSearch) ||
        itemCat.toLowerCase().includes(qSearch);

      return matchesDifficulty && matchesCategory && matchesSearch;
    });
  }, [questions, difficulty, category, search]);

  const stats = useMemo(() => {
    const solvedIds = new Set();
    const attemptedIds = new Set();
    let acceptedCount = 0;

    submissions.forEach((sub) => {
      if (sub.questionId != null) {
        attemptedIds.add(sub.questionId);
      }
      if (String(sub.executionStatus || "").trim().toLowerCase() === "accepted") {
        acceptedCount += 1;
        if (sub.questionId != null) {
          solvedIds.add(sub.questionId);
        }
      }
    });

    const totalQuestions = questions.length;
    const totalSubmissions = submissions.length;
    const acceptanceRate =
      totalSubmissions > 0 ? Math.round((acceptedCount / totalSubmissions) * 100) : null;
    const latestSubmission = submissions[0] || null;

    return {
      solvedIds,
      attemptedCount: attemptedIds.size,
      solvedCount: solvedIds.size,
      totalQuestions,
      acceptedCount,
      totalSubmissions,
      acceptanceRate,
      latestSubmission,
    };
  }, [questions.length, submissions]);

  const selectedSummary =
    selectedQuestionId !== null ? questionLookup.get(selectedQuestionId) || null : null;

  const activeQuestion =
    detailState.questionId === selectedQuestionId && detailState.detail
      ? detailState.detail
      : selectedSummary;

  const isDetailLoading =
    selectedQuestionId !== null && detailState.questionId !== selectedQuestionId;

  const visibleTestCases =
    detailState.questionId === selectedQuestionId ? detailState.visibleTestCases : [];

  const detailError =
    detailState.questionId === selectedQuestionId ? detailState.error : "";

  const draftKey = selectedQuestionId !== null ? `${selectedQuestionId}:${language}` : null;
  const currentCode =
    draftKey && Object.prototype.hasOwnProperty.call(drafts, draftKey)
      ? drafts[draftKey]
      : getTemplateForLanguage(language);

  const isExecuting = runningCode || submittingCode;

  const displayedSubmissions = useMemo(() => {
    if (historyFilter === "current" && selectedQuestionId !== null) {
      return submissions.filter((s) => s.questionId === selectedQuestionId);
    }
    return submissions;
  }, [submissions, historyFilter, selectedQuestionId]);

  const handleSelectQuestion = (questionId) => {
    if (isExecuting || questionId === selectedQuestionId) {
      return;
    }
    setSelectedQuestionId(questionId);
    setRunResult(null);
    setSubmitResult(null);
    setExecutionError("");
    setExecutionMode(null);
    setActiveTab("Description");
  };

  const handleCodeChange = (event) => {
    if (!draftKey || isExecuting) {
      return;
    }
    const nextValue = event.target.value;
    setDrafts((prev) => ({
      ...prev,
      [draftKey]: nextValue,
    }));
    if (executionError) {
      setExecutionError("");
    }
  };

  const handleLanguageChange = (event) => {
    if (isExecuting) {
      return;
    }
    setLanguage(event.target.value);
    setExecutionError("");
  };

  const handleResetCode = () => {
    if (!draftKey || isExecuting) {
      return;
    }
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[draftKey];
      return next;
    });
    setRunResult(null);
    setSubmitResult(null);
    setExecutionError("");
    setExecutionMode(null);
  };

  const validateBeforeExecution = () => {
    if (selectedQuestionId === null) {
      return "Please select a coding question first.";
    }
    if (!currentCode.trim()) {
      return "Source code cannot be empty.";
    }
    if (currentCode.length > MAX_SOURCE_CODE_LENGTH) {
      return `Source code cannot exceed ${MAX_SOURCE_CODE_LENGTH.toLocaleString()} characters.`;
    }
    if (useCustomInput && customInput.length > MAX_CUSTOM_INPUT_LENGTH) {
      return `Custom input cannot exceed ${MAX_CUSTOM_INPUT_LENGTH.toLocaleString()} characters.`;
    }
    return "";
  };

  const handleRunCode = async () => {
    if (isExecuting) {
      return;
    }
    const validationError = validateBeforeExecution();
    if (validationError) {
      setExecutionError(validationError);
      setActiveTab("Output");
      return;
    }

    setRunningCode(true);
    setExecutionMode("run");
    setExecutionError("");
    setRunResult(null);
    setSubmitResult(null);
    setActiveTab("Output");

    try {
      const result = await runCodingCode(selectedQuestionId, {
        programmingLanguage: language,
        sourceCode: currentCode,
        customInput: useCustomInput ? customInput : undefined,
      });
      setRunResult(result);
    } catch (error) {
      setExecutionError(normalizeApiError(error).message);
    } finally {
      setRunningCode(false);
    }
  };

  const handleSubmitCode = async () => {
    if (isExecuting) {
      return;
    }
    const validationError = validateBeforeExecution();
    if (validationError) {
      setExecutionError(validationError);
      setActiveTab("Output");
      return;
    }

    setSubmittingCode(true);
    setExecutionMode("submit");
    setExecutionError("");
    setRunResult(null);
    setSubmitResult(null);
    setActiveTab("Output");

    try {
      const result = await submitCodingCode(selectedQuestionId, {
        programmingLanguage: language,
        sourceCode: currentCode,
      });
      setSubmitResult(result);
      setSubmissions((prev) => [
        result,
        ...prev.filter((item) => item.submissionId !== result.submissionId),
      ]);
    } catch (error) {
      setExecutionError(normalizeApiError(error).message);
      // Sync history silently in case the backend recorded an Execution Error submission.
      getMyCodingSubmissions()
        .then((list) => setSubmissions(list))
        .catch(() => {});
    } finally {
      setSubmittingCode(false);
    }
  };

  return (
    <main className="coding-content">
      <div className="coding-page-heading">
        <div>
          <span className="coding-eyebrow">PRACTICE & IMPROVE</span>
          <h1>Coding Practice</h1>
          <p>
            Solve standalone stdin/stdout programming problems, run visible test cases, and track your Judge0 submissions.
          </p>
        </div>

        <div className="coding-streak">
          <Trophy size={20} />
          <div>
            <strong>
              {stats.solvedCount} / {stats.totalQuestions} Solved
            </strong>
            <span>{stats.totalSubmissions} total submissions</span>
          </div>
        </div>
      </div>

      {/* DERIVED STATS */}
      <div className="coding-stats-grid">
        <article className="coding-stat-card">
          <div className="coding-stat-icon purple">
            <Code2 size={19} />
          </div>
          <span>Problems Solved</span>
          <strong>
            {stats.solvedCount} / {stats.totalQuestions}
          </strong>
          <small>
            {stats.totalQuestions > 0
              ? `${Math.round((stats.solvedCount / stats.totalQuestions) * 100)}% completed`
              : "No questions loaded"}
          </small>
        </article>

        <article className="coding-stat-card">
          <div className="coding-stat-icon green">
            <CheckCircle2 size={19} />
          </div>
          <span>Acceptance Rate</span>
          <strong>{stats.acceptanceRate !== null ? `${stats.acceptanceRate}%` : "—"}</strong>
          <small>
            {stats.totalSubmissions > 0
              ? `${stats.acceptedCount} accepted of ${stats.totalSubmissions}`
              : "Submit a solution to measure"}
          </small>
        </article>

        <article className="coding-stat-card">
          <div className="coding-stat-icon blue">
            <Target size={19} />
          </div>
          <span>Total Submissions</span>
          <strong>{stats.totalSubmissions}</strong>
          <small>{stats.attemptedCount} questions attempted</small>
        </article>

        <article className="coding-stat-card">
          <div className="coding-stat-icon orange">
            <Clock3 size={19} />
          </div>
          <span>Latest Submission</span>
          <strong className="coding-stat-compact">
            {stats.latestSubmission?.executionStatus || "—"}
          </strong>
          <small>
            {stats.latestSubmission
              ? formatDateTime(stats.latestSubmission.submittedAt)
              : "No submissions yet"}
          </small>
        </article>
      </div>

      <div className="coding-workspace">
        {/* LEFT PROBLEM LIST PANEL */}
        <section className="coding-problem-panel">
          <div className="coding-section-heading">
            <div>
              <h2>Coding Problems</h2>
              <p>Select a problem to inspect and solve</p>
            </div>
            <span>{filteredQuestions.length} Problems</span>
          </div>

          <div className="coding-filter-search">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search problems or category..."
              aria-label="Search coding problems or category"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="coding-filter-row">
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              aria-label="Filter by difficulty"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {questionsLoading ? (
            <div className="coding-state-box">
              <Loader2 size={20} className="coding-spin" />
              <span>Loading coding questions...</span>
            </div>
          ) : questionsError ? (
            <div className="coding-alert coding-alert-error" role="alert">
              <AlertCircle size={16} />
              <div>
                <p>{questionsError}</p>
                <button
                  type="button"
                  className="coding-retry-btn"
                  onClick={reloadQuestions}
                >
                  <RefreshCw size={13} />
                  Retry
                </button>
              </div>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="coding-empty">
              {questions.length === 0
                ? "No coding questions are currently available."
                : "No problems match your current filters."}
            </div>
          ) : (
            <div className="coding-problem-list">
              {filteredQuestions.map((problem) => {
                const isSelected = selectedQuestionId === problem.questionId;
                const isSolved = stats.solvedIds.has(problem.questionId);
                return (
                  <button
                    type="button"
                    key={problem.questionId}
                    className={`coding-problem-item ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectQuestion(problem.questionId)}
                    disabled={isExecuting}
                  >
                    <div className="problem-item-top">
                      <strong>
                        {problem.questionId}. {problem.title}
                      </strong>
                      {isSolved && (
                        <CheckCircle2
                          size={16}
                          className="problem-solved"
                          aria-label="Solved"
                        />
                      )}
                    </div>

                    <div className="problem-item-bottom">
                      <span
                        className={`difficulty ${String(problem.difficulty || "medium").toLowerCase()}`}
                      >
                        {problem.difficulty || "Standard"}
                      </span>
                      <span>{problem.category || "General"}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* RIGHT QUESTION DETAIL + EDITOR + EXECUTION + HISTORY PANEL */}
        <section className="coding-editor-panel">
          {!activeQuestion && questionsLoading ? (
            <div className="coding-state-box">
              <Loader2 size={22} className="coding-spin" />
              <span>Loading workspace...</span>
            </div>
          ) : !activeQuestion ? (
            <div className="coding-empty">
              Select a problem from the list to view its details and begin coding.
            </div>
          ) : (
            <>
              <div className="coding-selected-heading">
                <div>
                  <span className="coding-eyebrow">
                    CHALLENGE #{activeQuestion.questionId}
                    {activeQuestion.category ? ` · ${activeQuestion.category.toUpperCase()}` : ""}
                  </span>
                  <h2>{activeQuestion.title}</h2>
                </div>

                <div className="coding-heading-badges">
                  {stats.solvedIds.has(activeQuestion.questionId) && (
                    <span className="coding-solved-badge">
                      <CheckCircle2 size={13} />
                      Solved
                    </span>
                  )}
                  <span
                    className={`difficulty ${String(activeQuestion.difficulty || "medium").toLowerCase()}`}
                  >
                    {activeQuestion.difficulty}
                  </span>
                </div>
              </div>

              <div className="coding-tabs" role="tablist" aria-label="Problem details and execution tabs">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "Description"}
                  className={activeTab === "Description" ? "active" : ""}
                  onClick={() => setActiveTab("Description")}
                >
                  <BookOpen size={15} /> Description
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "Output"}
                  className={activeTab === "Output" ? "active" : ""}
                  onClick={() => setActiveTab("Output")}
                >
                  <Terminal size={15} /> Execution & Tests
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "Submissions"}
                  className={activeTab === "Submissions" ? "active" : ""}
                  onClick={() => setActiveTab("Submissions")}
                >
                  <History size={15} /> Submissions ({submissions.length})
                </button>
              </div>

              {activeTab === "Description" && (
                <div className="coding-description">
                  {isDetailLoading && (
                    <div className="coding-inline-loading">
                      <Loader2 size={14} className="coding-spin" />
                      <span>Loading problem details and visible test cases...</span>
                    </div>
                  )}

                  {detailError && (
                    <div className="coding-alert coding-alert-error" role="alert">
                      <AlertCircle size={16} />
                      <div>
                        <p>{detailError}</p>
                        <button
                          type="button"
                          className="coding-retry-btn"
                          onClick={() => setDetailRetryNonce((n) => n + 1)}
                        >
                          <RefreshCw size={13} />
                          Retry
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="coding-description-text">{activeQuestion.description}</p>

                  {(activeQuestion.inputFormat || activeQuestion.outputFormat) && (
                    <div className="coding-io-grid">
                      {activeQuestion.inputFormat && (
                        <div className="coding-io-box">
                          <strong>Input Format</strong>
                          <p>{activeQuestion.inputFormat}</p>
                        </div>
                      )}
                      {activeQuestion.outputFormat && (
                        <div className="coding-io-box">
                          <strong>Output Format</strong>
                          <p>{activeQuestion.outputFormat}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeQuestion.constraints && (
                    <div className="coding-constraints-box">
                      <strong>Constraints</strong>
                      <p>{activeQuestion.constraints}</p>
                    </div>
                  )}

                  {(activeQuestion.sampleInput || activeQuestion.sampleOutput) && (
                    <>
                      <h3>Sample Example</h3>
                      <div className="coding-example">
                        {activeQuestion.sampleInput != null && (
                          <>
                            <strong>Sample Input (stdin)</strong>
                            <code>{activeQuestion.sampleInput}</code>
                          </>
                        )}
                        {activeQuestion.sampleOutput != null && (
                          <>
                            <strong>Sample Output (stdout)</strong>
                            <code>{activeQuestion.sampleOutput}</code>
                          </>
                        )}
                      </div>
                    </>
                  )}

                  <div className="coding-visible-cases-section">
                    <h3>Visible Test Cases ({visibleTestCases.length})</h3>
                    {isDetailLoading && visibleTestCases.length === 0 ? (
                      <p className="coding-muted-note">Loading visible test cases...</p>
                    ) : visibleTestCases.length === 0 ? (
                      <p className="coding-muted-note">
                        No visible test cases returned. Use the sample example or custom input to test your code.
                      </p>
                    ) : (
                      <div className="coding-visible-cases-grid">
                        {visibleTestCases.map((tc, index) => (
                          <div className="coding-visible-case-card" key={tc.testCaseId ?? index}>
                            <span className="coding-case-title">Visible Case #{index + 1}</span>
                            <div className="coding-case-pair">
                              <div>
                                <small>Input</small>
                                <code>{tc.input}</code>
                              </div>
                              <div>
                                <small>Expected Output</small>
                                <code>{tc.expectedOutput}</code>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "Output" && (
                <div className="coding-output-panel">
                  <h3>
                    {executionMode === "submit"
                      ? "Submission Evaluation"
                      : "Run Output & Visible Test Results"}
                  </h3>

                  {isExecuting && (
                    <div className="coding-state-box">
                      <Loader2 size={20} className="coding-spin" />
                      <span>
                        {submittingCode
                          ? "Evaluating your submission against all test cases..."
                          : "Running your code against visible test cases..."}
                      </span>
                    </div>
                  )}

                  {executionError && (
                    <div className="coding-alert coding-alert-error" role="alert">
                      <AlertCircle size={16} />
                      <div>
                        <p>{executionError}</p>
                        <button
                          type="button"
                          className="coding-retry-btn"
                          onClick={executionMode === "submit" ? handleSubmitCode : handleRunCode}
                          disabled={isExecuting}
                        >
                          <RefreshCw size={13} />
                          Retry {executionMode === "submit" ? "Submit" : "Run Code"}
                        </button>
                      </div>
                    </div>
                  )}

                  {!isExecuting && !executionError && !runResult && !submitResult && (
                    <p>
                      Click <strong>Run Code</strong> to test against visible test cases (or custom input), or click <strong>Submit</strong> to evaluate your solution across all test cases and record it in your submission history.
                    </p>
                  )}

                  {runResult && (
                    <div className="coding-result-card">
                      <div className="coding-result-header">
                        <span
                          className={`coding-status-badge ${getStatusBadgeClass(runResult.executionStatus)}`}
                        >
                          {runResult.executionStatus}
                        </span>
                        <div className="coding-result-meta">
                          {runResult.customInputUsed ? (
                            <span>Custom Input Run</span>
                          ) : (
                            <span>
                              Visible Cases: {runResult.passedTestCases ?? 0} /{" "}
                              {runResult.totalTestCases ?? 0} Passed
                            </span>
                          )}
                          <span>Time: {formatExecutionTime(runResult.executionTime)}</span>
                        </div>
                      </div>

                      {runResult.diagnostics && (
                        <div className="coding-diag-block">
                          <strong>Diagnostics</strong>
                          <pre>{runResult.diagnostics}</pre>
                        </div>
                      )}

                      {runResult.compileOutput && (
                        <div className="coding-diag-block error">
                          <strong>Compilation Output</strong>
                          <pre>{runResult.compileOutput}</pre>
                        </div>
                      )}

                      {runResult.stderr && (
                        <div className="coding-diag-block error">
                          <strong>Standard Error (stderr)</strong>
                          <pre>{runResult.stderr}</pre>
                        </div>
                      )}

                      {runResult.customInputUsed && (
                        <div className="coding-diag-block">
                          <strong>Standard Output (stdout)</strong>
                          <pre>{runResult.stdout ? runResult.stdout : "(empty output)"}</pre>
                        </div>
                      )}

                      {Array.isArray(runResult.testCaseResults) &&
                        runResult.testCaseResults.length > 0 && (
                          <div className="coding-run-cases">
                            <strong>Visible Test Case Results</strong>
                            {runResult.testCaseResults.map((item, idx) => (
                              <div
                                key={item.testCaseId ?? idx}
                                className={`coding-run-case-item ${item.passed ? "passed" : "failed"}`}
                              >
                                <div className="coding-run-case-top">
                                  <span>
                                    {item.passed ? (
                                      <CheckCircle2 size={14} />
                                    ) : (
                                      <XCircle size={14} />
                                    )}
                                    Case #{idx + 1} · {item.status}
                                  </span>
                                  <small>{formatExecutionTime(item.executionTime)}</small>
                                </div>
                                <div className="coding-run-case-grid">
                                  <div>
                                    <small>Input</small>
                                    <code>{item.input}</code>
                                  </div>
                                  <div>
                                    <small>Expected</small>
                                    <code>{item.expectedOutput}</code>
                                  </div>
                                  <div>
                                    <small>Actual Output</small>
                                    <code>{item.actualOutput || "(empty)"}</code>
                                  </div>
                                </div>
                                {item.stderr && (
                                  <pre className="coding-case-stderr">{item.stderr}</pre>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  )}

                  {submitResult && (
                    <div className="coding-result-card">
                      <div className="coding-result-header">
                        <span
                          className={`coding-status-badge ${getStatusBadgeClass(submitResult.executionStatus)}`}
                        >
                          {submitResult.executionStatus}
                        </span>
                        <div className="coding-result-meta">
                          <span>Submission #{submitResult.submissionId}</span>
                          <span>
                            Test Cases: {submitResult.passedTestCases ?? "—"} /{" "}
                            {submitResult.totalTestCases ?? "—"} Passed
                          </span>
                          <span>Time: {formatExecutionTime(submitResult.executionTime)}</span>
                        </div>
                      </div>

                      {submitResult.diagnostics && (
                        <div className="coding-diag-block">
                          <strong>Evaluation Diagnostics</strong>
                          <pre>{submitResult.diagnostics}</pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "Submissions" && (
                <div className="coding-submissions-panel">
                  <div className="coding-submissions-toolbar">
                    <div className="coding-history-filter-pills">
                      <button
                        type="button"
                        className={historyFilter === "current" ? "active" : ""}
                        onClick={() => setHistoryFilter("current")}
                      >
                        This Question
                      </button>
                      <button
                        type="button"
                        className={historyFilter === "all" ? "active" : ""}
                        onClick={() => setHistoryFilter("all")}
                      >
                        All Questions ({submissions.length})
                      </button>
                    </div>

                    <button
                      type="button"
                      className="coding-retry-btn"
                      onClick={reloadSubmissions}
                      disabled={submissionsLoading}
                    >
                      <RefreshCw size={13} className={submissionsLoading ? "coding-spin" : ""} />
                      Refresh
                    </button>
                  </div>

                  {submissionsLoading ? (
                    <div className="coding-state-box">
                      <Loader2 size={18} className="coding-spin" />
                      <span>Loading your submissions...</span>
                    </div>
                  ) : submissionsError ? (
                    <div className="coding-alert coding-alert-error" role="alert">
                      <AlertCircle size={16} />
                      <div>
                        <p>{submissionsError}</p>
                        <button
                          type="button"
                          className="coding-retry-btn"
                          onClick={reloadSubmissions}
                        >
                          <RefreshCw size={13} />
                          Retry
                        </button>
                      </div>
                    </div>
                  ) : displayedSubmissions.length === 0 ? (
                    <div className="coding-empty">
                      {historyFilter === "current"
                        ? "You have not submitted a solution for this problem yet."
                        : "No coding submissions recorded for your account yet."}
                    </div>
                  ) : (
                    <div className="coding-history-list">
                      {displayedSubmissions.map((sub) => {
                        const qInfo = questionLookup.get(sub.questionId);
                        const hasCounts =
                          sub.passedTestCases !== null &&
                          sub.passedTestCases !== undefined &&
                          sub.totalTestCases !== null &&
                          sub.totalTestCases !== undefined;

                        return (
                          <article key={sub.submissionId} className="coding-history-item">
                            <div className="coding-history-top">
                              <div>
                                <strong>
                                  #{sub.submissionId} ·{" "}
                                  {qInfo ? qInfo.title : `Question #${sub.questionId}`}
                                </strong>
                                <span className="coding-history-meta">
                                  {formatLanguageLabel(sub.programmingLanguage)} ·{" "}
                                  {hasCounts
                                    ? `${sub.passedTestCases}/${sub.totalTestCases} passed`
                                    : "Legacy record"}{" "}
                                  · {formatExecutionTime(sub.executionTime)} ·{" "}
                                  {formatDateTime(sub.submittedAt)}
                                </span>
                              </div>

                              <span
                                className={`coding-status-badge ${getStatusBadgeClass(sub.executionStatus)}`}
                              >
                                {sub.executionStatus || "Unknown"}
                              </span>
                            </div>

                            {sub.diagnostics && (
                              <pre className="coding-history-diag">{sub.diagnostics}</pre>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* CODE EDITOR HEADER */}
              <div className="coding-editor-heading">
                <div>
                  <Terminal size={17} />
                  <strong>Standalone stdin/stdout Editor</strong>
                </div>

                <div className="coding-editor-controls">
                  <span className="coding-char-count">
                    {currentCode.length.toLocaleString()} /{" "}
                    {MAX_SOURCE_CODE_LENGTH.toLocaleString()} chars
                  </span>

                  <div className="coding-language-control">
                    <select
                      value={language}
                      onChange={handleLanguageChange}
                      aria-label="Programming language"
                      disabled={isExecuting}
                    >
                      {SUPPORTED_LANGUAGES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={13} />
                  </div>
                </div>
              </div>

              <div className="coding-editor">
                <div className="editor-gutter" aria-hidden="true">
                  {currentCode.split("\n").map((_, index) => (
                    <span key={index}>{index + 1}</span>
                  ))}
                </div>
                <textarea
                  value={currentCode}
                  onChange={handleCodeChange}
                  spellCheck="false"
                  aria-label="Code editor"
                  autoCapitalize="off"
                  autoComplete="off"
                  maxLength={MAX_SOURCE_CODE_LENGTH}
                  disabled={isExecuting}
                />
              </div>

              {/* OPTIONAL CUSTOM INPUT */}
              <div className="coding-custom-input-section">
                <label className="coding-custom-input-toggle">
                  <input
                    type="checkbox"
                    checked={useCustomInput}
                    onChange={(event) => setUseCustomInput(event.target.checked)}
                    disabled={isExecuting}
                  />
                  <span>Run with custom stdin input instead of visible test cases</span>
                </label>

                {useCustomInput && (
                  <textarea
                    className="coding-custom-input-box"
                    aria-label="Custom stdin input"
                    rows={3}
                    value={customInput}
                    onChange={(event) => setCustomInput(event.target.value)}
                    placeholder="Enter custom stdin input for Run Code..."
                    maxLength={MAX_CUSTOM_INPUT_LENGTH}
                    disabled={isExecuting}
                  />
                )}
              </div>

              <div className="coding-editor-footer">
                <button
                  type="button"
                  className="reset-code-button"
                  onClick={handleResetCode}
                  disabled={isExecuting}
                >
                  <RotateCcw size={14} />
                  Reset Template
                </button>

                <div className="coding-run-actions">
                  <button
                    type="button"
                    className="run-code-button"
                    onClick={handleRunCode}
                    disabled={isExecuting || !currentCode.trim()}
                  >
                    {runningCode ? (
                      <>
                        <Loader2 size={14} className="coding-spin" />
                        Running...
                      </>
                    ) : (
                      <>
                        <Play size={14} />
                        Run Code
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="submit-code-button"
                    onClick={handleSubmitCode}
                    disabled={isExecuting || !currentCode.trim()}
                  >
                    {submittingCode ? (
                      <>
                        <Loader2 size={14} className="coding-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        Submit
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="coding-demo-note">
                <CheckCircle2 size={14} />
                Run Code tests only visible test cases (or custom input). Submit evaluates all test cases including hidden checks and records your private submission.
              </div>
            </>
          )}
        </section>
      </div>

      <div className="coding-bottom-note">
        <Trophy size={17} />
        <div>
          <strong>Standalone Execution Tip</strong>
          <span>
            Ensure your {language} program reads input from standard input (stdin) and writes only the expected output to standard output (stdout).
          </span>
        </div>
      </div>
    </main>
  );
}

export default CodingPractice;
