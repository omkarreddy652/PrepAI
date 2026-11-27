
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Code2,
  Brain,
  Mic,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Search,
  ChevronDown,
  Play,
  Send,
  CheckCircle2,
  Clock3,
  Flame,
  Trophy,
  Target,
  BookOpen,
  Terminal,
  RotateCcw,
} from "lucide-react";

import "./CodingPractice.css";

const problems = [
  {
    id: 1,
    title: "Two Sum",
    difficulty: "Easy",
    topic: "Arrays",
    acceptance: "48.2%",
    description:
      "Given an array of integers nums and an integer target, return the indices of the two numbers such that they add up to target.",
    input: "nums = [2, 7, 11, 15], target = 9",
    output: "[0, 1]",
    explanation:
      "Because nums[0] + nums[1] == 9, we return [0, 1].",
    starter: `import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Write your solution here

        return new int[]{};
    }
}`,
  },
  {
    id: 2,
    title: "Reverse a String",
    difficulty: "Easy",
    topic: "Strings",
    acceptance: "72.5%",
    description:
      "Write a program to reverse the given string and return the reversed result.",
    input: 's = "hello"',
    output: '"olleh"',
    explanation: "The reversed form of hello is olleh.",
    starter: `class Solution {
    public String reverseString(String s) {
        // Write your solution here

        return "";
    }
}`,
  },
  {
    id: 3,
    title: "Valid Parentheses",
    difficulty: "Medium",
    topic: "Stack",
    acceptance: "41.8%",
    description:
      "Given a string containing brackets, determine whether the input string is valid. Every opening bracket must be closed by the same type of bracket in the correct order.",
    input: 's = "()[]{}"',
    output: "true",
    explanation: "Every opening bracket is correctly closed.",
    starter: `import java.util.*;

class Solution {
    public boolean isValid(String s) {
        // Write your solution here

        return false;
    }
}`,
  },
  {
    id: 4,
    title: "Maximum Subarray",
    difficulty: "Medium",
    topic: "Dynamic Programming",
    acceptance: "50.1%",
    description:
      "Given an integer array nums, find the contiguous subarray with the largest sum and return its sum.",
    input: "nums = [-2,1,-3,4,-1,2,1,-5,4]",
    output: "6",
    explanation: "The subarray [4,-1,2,1] has the largest sum of 6.",
    starter: `class Solution {
    public int maxSubArray(int[] nums) {
        // Write your solution here

        return 0;
    }
}`,
  },
  {
    id: 5,
    title: "Merge Two Sorted Arrays",
    difficulty: "Easy",
    topic: "Arrays",
    acceptance: "65.4%",
    description:
      "Given two sorted integer arrays, merge them into a single sorted array.",
    input: "a = [1, 3, 5], b = [2, 4, 6]",
    output: "[1, 2, 3, 4, 5, 6]",
    explanation: "The elements from both arrays are merged in ascending order.",
    starter: `import java.util.*;

class Solution {
    public int[] mergeArrays(int[] a, int[] b) {
        // Write your solution here

        return new int[]{};
    }
}`,
  },
  {
    id: 6,
    title: "Binary Search",
    difficulty: "Hard",
    topic: "Searching",
    acceptance: "35.7%",
    description:
      "Implement binary search on a sorted array. Return the index of the target element, or -1 if it is not present.",
    input: "nums = [-1, 0, 3, 5, 9, 12], target = 9",
    output: "4",
    explanation: "The target value 9 is located at index 4.",
    starter: `class Solution {
    public int search(int[] nums, int target) {
        // Write your solution here

        return -1;
    }
}`,
  },
];

const languages = ["Java", "Python", "C++"];

function CodingPractice() {
  const [selectedProblem, setSelectedProblem] = useState(problems[0]);
  const [difficulty, setDifficulty] = useState("All");
  const [topic, setTopic] = useState("All");
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("Java");
  const [code, setCode] = useState(problems[0].starter);
  const [activeTab, setActiveTab] = useState("Description");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState("");
  const [solvedIds] = useState([1, 2]);

  const filteredProblems = useMemo(() => {
    return problems.filter((problem) => {
      const matchesDifficulty =
        difficulty === "All" || problem.difficulty === difficulty;

      const matchesTopic = topic === "All" || problem.topic === topic;

      const matchesSearch = problem.title
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesDifficulty && matchesTopic && matchesSearch;
    });
  }, [difficulty, topic, search]);

  const selectProblem = (problem) => {
    setSelectedProblem(problem);
    setCode(problem.starter);
    setOutput("");
    setStatus("");
    setActiveTab("Description");
  };

  const changeLanguage = (newLanguage) => {
    setLanguage(newLanguage);

    const templates = {
      Java: `import java.util.*;

class Solution {
    public int solution() {
        // Write your solution here

        return 0;
    }
}`,
      Python: `class Solution:
    def solution(self):
        # Write your solution here

        return 0`,
      "C++": `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    int solution() {
        // Write your solution here

        return 0;
    }
};`,
    };

    setCode(templates[newLanguage]);
    setOutput("");
    setStatus("");
  };

  const runCode = () => {
    setActiveTab("Test Cases");
    setStatus("demo");
    setOutput(
      "Demo execution only.\n\nYour code editor is ready. Connect the code execution service to run real test cases."
    );
  };

  const submitCode = () => {
    setActiveTab("Test Cases");
    setStatus("submitted");
    setOutput(
      "Demo submission received.\n\nActual code evaluation and test-case results will be available after backend integration."
    );
  };

  const resetCode = () => {
    setCode(selectedProblem.starter);
    setOutput("");
    setStatus("");
  };

  return (
    <div className="coding-layout">
      <aside className="coding-sidebar">
        <Link to="/dashboard" className="coding-brand">
          <div className="coding-brand-logo">P</div>
          <div>
            <strong>PrepAI</strong>
            <span>Interview Preparation</span>
          </div>
        </Link>

        <div className="coding-nav-label">MAIN MENU</div>

        <nav className="coding-nav">
          <Link to="/dashboard">
            <LayoutDashboard size={18} />
            Dashboard
          </Link>
          <Link to="/resume">
            <FileText size={18} />
            Resume & ATS
          </Link>
          <Link to="/coding" className="active">
            <Code2 size={18} />
            Coding Practice
          </Link>
          <a href="#aptitude" onClick={(e) => e.preventDefault()}>
            <Brain size={18} />
            Aptitude Tests
          </a>
          <a href="#interview" onClick={(e) => e.preventDefault()}>
            <Mic size={18} />
            AI Mock Interview
          </a>
          <a href="#performance" onClick={(e) => e.preventDefault()}>
            <ChartNoAxesCombined size={18} />
            Performance
          </a>
        </nav>

        <div className="coding-nav-label preferences-label">
          PREFERENCES
        </div>

        <nav className="coding-nav">
          <a href="#settings" onClick={(e) => e.preventDefault()}>
            <Settings size={18} />
            Settings
          </a>
        </nav>

        <div className="coding-sidebar-bottom">
          <div className="coding-sidebar-promo">
            <Trophy size={22} />
            <strong>Your next opportunity awaits!</strong>
            <span>Keep practicing and get ready for your dream job.</span>
          </div>

          <div className="coding-account">
            <div className="coding-account-avatar">O</div>
            <div>
              <strong>Student Account</strong>
              <span>Final Year Student</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="coding-main">
        <header className="coding-topbar">
          <div className="coding-breadcrumb">
            Pages <span>/</span> <strong>Coding Practice</strong>
          </div>

          <div className="coding-topbar-actions">
            <div className="coding-search-top">
              <Search size={15} />
              <input placeholder="Search anything..." />
            </div>
            <button type="button" aria-label="Notifications">
              <Bell size={19} />
            </button>
            <div className="coding-top-avatar">O</div>
          </div>
        </header>

        <section className="coding-content">
          <div className="coding-page-heading">
            <div>
              <span className="coding-eyebrow">PRACTICE & IMPROVE</span>
              <h1>Coding Practice</h1>
              <p>
                Strengthen your programming skills with hands-on coding
                challenges.
              </p>
            </div>

            <div className="coding-streak">
              <Flame size={19} />
              <div>
                <strong>7 Days</strong>
                <span>Practice streak</span>
              </div>
            </div>
          </div>

          <div className="coding-stats-grid">
            <div className="coding-stat-card">
              <div className="coding-stat-icon purple">
                <Code2 size={20} />
              </div>
              <span>Problems Solved</span>
              <strong>{solvedIds.length + 22}</strong>
              <small>+3 this week</small>
            </div>

            <div className="coding-stat-card">
              <div className="coding-stat-icon blue">
                <Target size={20} />
              </div>
              <span>Accuracy</span>
              <strong>78%</strong>
              <small>+5% this month</small>
            </div>

            <div className="coding-stat-card">
              <div className="coding-stat-icon green">
                <Trophy size={20} />
              </div>
              <span>Current Rank</span>
              <strong>#124</strong>
              <small>Among learners</small>
            </div>

            <div className="coding-stat-card">
              <div className="coding-stat-icon orange">
                <Clock3 size={20} />
              </div>
              <span>Practice Time</span>
              <strong>18h</strong>
              <small>This month</small>
            </div>
          </div>

          <div className="coding-workspace">
            <section className="coding-problem-panel">
              <div className="coding-section-heading">
                <div>
                  <h2>Practice Problems</h2>
                  <p>Choose a challenge to start solving.</p>
                </div>
                <span>{filteredProblems.length} Problems</span>
              </div>

              <div className="coding-filter-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search problems..."
                />
              </div>

              <div className="coding-filter-row">
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  aria-label="Filter by difficulty"
                >
                  <option value="All">All levels</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>

                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  aria-label="Filter by topic"
                >
                  <option value="All">All topics</option>
                  <option value="Arrays">Arrays</option>
                  <option value="Strings">Strings</option>
                  <option value="Stack">Stack</option>
                  <option value="Dynamic Programming">
                    Dynamic Programming
                  </option>
                  <option value="Searching">Searching</option>
                </select>
              </div>

              <div className="coding-problem-list">
                {filteredProblems.map((problem) => (
                  <button
                    type="button"
                    key={problem.id}
                    className={`coding-problem-item ${
                      selectedProblem.id === problem.id ? "selected" : ""
                    }`}
                    onClick={() => selectProblem(problem)}
                  >
                    <div className="problem-item-top">
                      <strong>{problem.id}. {problem.title}</strong>
                      {solvedIds.includes(problem.id) && (
                        <CheckCircle2 size={16} className="problem-solved" />
                      )}
                    </div>

                    <div className="problem-item-bottom">
                      <span className={`difficulty ${problem.difficulty.toLowerCase()}`}>
                        {problem.difficulty}
                      </span>
                      <span>{problem.topic}</span>
                    </div>
                  </button>
                ))}

                {filteredProblems.length === 0 && (
                  <div className="coding-empty">
                    No problems match your search.
                  </div>
                )}
              </div>
            </section>

            <section className="coding-editor-panel">
              <div className="coding-selected-heading">
                <div>
                  <span className="coding-eyebrow">SELECTED CHALLENGE</span>
                  <h2>{selectedProblem.title}</h2>
                </div>

                <span className={`difficulty ${selectedProblem.difficulty.toLowerCase()}`}>
                  {selectedProblem.difficulty}
                </span>
              </div>

              <div className="coding-tabs">
                <button
                  type="button"
                  className={activeTab === "Description" ? "active" : ""}
                  onClick={() => setActiveTab("Description")}
                >
                  <BookOpen size={15} /> Description
                </button>
                <button
                  type="button"
                  className={activeTab === "Test Cases" ? "active" : ""}
                  onClick={() => setActiveTab("Test Cases")}
                >
                  <Terminal size={15} /> Test Cases
                </button>
              </div>

              {activeTab === "Description" ? (
                <div className="coding-description">
                  <p>{selectedProblem.description}</p>

                  <h3>Example</h3>
                  <div className="coding-example">
                    <strong>Input</strong>
                    <code>{selectedProblem.input}</code>
                    <strong>Output</strong>
                    <code>{selectedProblem.output}</code>
                    <strong>Explanation</strong>
                    <p>{selectedProblem.explanation}</p>
                  </div>

                  <div className="coding-topic-label">
                    Topic: {selectedProblem.topic}
                  </div>
                </div>
              ) : (
                <div className="coding-output-panel">
                  <h3>Execution Results</h3>
                  {output ? (
                    <pre>{output}</pre>
                  ) : (
                    <p>
                      No execution results yet. Select Run Code to see the
                      demo output.
                    </p>
                  )}
                  {status === "demo" && (
                    <span className="demo-status">Demo execution</span>
                  )}
                  {status === "submitted" && (
                    <span className="demo-status">Demo submission</span>
                  )}
                </div>
              )}

              <div className="coding-editor-heading">
                <div>
                  <Terminal size={17} />
                  <strong>Code Editor</strong>
                </div>

                <div className="coding-language-control">
                  <select
                    value={language}
                    onChange={(e) => changeLanguage(e.target.value)}
                    aria-label="Programming language"
                  >
                    {languages.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} />
                </div>
              </div>

              <div className="coding-editor">
                <div className="editor-gutter">
                  {code.split("\n").map((_, index) => (
                    <span key={index}>{index + 1}</span>
                  ))}
                </div>
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck="false"
                  aria-label="Code editor"
                  autoCapitalize="off"
                  autoComplete="off"
                />
              </div>

              <div className="coding-editor-footer">
                <button
                  type="button"
                  className="reset-code-button"
                  onClick={resetCode}
                >
                  <RotateCcw size={14} />
                  Reset
                </button>

                <div className="coding-run-actions">
                  <button
                    type="button"
                    className="run-code-button"
                    onClick={runCode}
                  >
                    <Play size={14} />
                    Run Code
                  </button>

                  <button
                    type="button"
                    className="submit-code-button"
                    onClick={submitCode}
                  >
                    <Send size={14} />
                    Submit
                  </button>
                </div>
              </div>

              <div className="coding-demo-note">
                <CheckCircle2 size={14} />
                Interactive editor preview · Real execution will be connected
                later.
              </div>
            </section>
          </div>

          <div className="coding-bottom-note">
            <Trophy size={17} />
            <div>
              <strong>Consistency is the key to success!</strong>
              <span>
                Solve problems regularly to improve your coding confidence.
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default CodingPractice;
