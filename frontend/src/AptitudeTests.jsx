
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Code2,
  Brain,
  Mic,
  ChartNoAxesColumnIncreasing,
  Settings,
  Trophy,
  Search,
  Bell,
  Clock3,
  CircleHelp,
  CheckCircle2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Target,
  BookOpen,
  X,
} from "lucide-react";

import "./AptitudeTests.css";

const tests = [
  {
    id: 1,
    title: "Quantitative Aptitude",
    category: "Quantitative",
    description: "Practice numerical ability, arithmetic, percentages and problem solving.",
    questions: 20,
    duration: 30,
    difficulty: "Medium",
    icon: Target,
    color: "purple",
  },
  {
    id: 2,
    title: "Logical Reasoning",
    category: "Reasoning",
    description: "Improve analytical thinking, patterns, puzzles and logical deductions.",
    questions: 15,
    duration: 25,
    difficulty: "Medium",
    icon: Brain,
    color: "blue",
  },
  {
    id: 3,
    title: "Verbal Ability",
    category: "Verbal",
    description: "Test grammar, vocabulary, sentence correction and reading comprehension.",
    questions: 20,
    duration: 25,
    difficulty: "Easy",
    icon: BookOpen,
    color: "green",
  },
  {
    id: 4,
    title: "Numerical Ability Challenge",
    category: "Quantitative",
    description: "Solve challenging questions on ratios, averages and time-based problems.",
    questions: 25,
    duration: 35,
    difficulty: "Hard",
    icon: GraduationCap,
    color: "orange",
  },
  {
    id: 5,
    title: "Analytical Reasoning",
    category: "Reasoning",
    description: "Practice arrangements, sequences, coding-decoding and data interpretation.",
    questions: 20,
    duration: 30,
    difficulty: "Medium",
    icon: Brain,
    color: "blue",
  },
  {
    id: 6,
    title: "English Communication",
    category: "Verbal",
    description: "Assess your English language skills and communication fundamentals.",
    questions: 15,
    duration: 20,
    difficulty: "Easy",
    icon: BookOpen,
    color: "green",
  },
];

const sampleQuestions = [
  {
    question: "A number is increased by 20% and then decreased by 20%. What is the net percentage change?",
    options: ["No change", "4% decrease", "4% increase", "2% decrease"],
    answer: 1,
    explanation: "Assume the original number is 100. After a 20% increase it becomes 120. A 20% decrease gives 96, which is a 4% decrease.",
  },
  {
    question: "Find the next number in the series: 2, 6, 12, 20, 30, ?",
    options: ["36", "40", "42", "44"],
    answer: 2,
    explanation: "The differences are 4, 6, 8, 10. The next difference is 12, so 30 + 12 = 42.",
  },
  {
    question: "If 5 workers complete a task in 12 days, how many days will 10 workers take at the same rate?",
    options: ["4 days", "5 days", "6 days", "8 days"],
    answer: 2,
    explanation: "Total work is 5 × 12 = 60 worker-days. For 10 workers, 60 ÷ 10 = 6 days.",
  },
  {
    question: "Choose the word closest in meaning to 'Abundant'.",
    options: ["Rare", "Plentiful", "Limited", "Weak"],
    answer: 1,
    explanation: "Abundant means existing in large quantities. Plentiful is its closest synonym.",
  },
  {
    question: "All roses are flowers. Some flowers fade quickly. Which statement must be true?",
    options: [
      "All roses fade quickly",
      "Some roses fade quickly",
      "All roses are flowers",
      "No flowers are roses",
    ],
    answer: 2,
    explanation: "The only statement guaranteed by the information is that all roses are flowers.",
  },
];

function AptitudeTests() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [selectedTest, setSelectedTest] = useState(tests[0]);
  const [activeTest, setActiveTest] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const filteredTests = useMemo(() => {
    return tests.filter((test) => {
      const matchesSearch = test.title.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "All" || test.category === category;
      const matchesDifficulty = difficulty === "All" || test.difficulty === difficulty;

      return matchesSearch && matchesCategory && matchesDifficulty;
    });
  }, [search, category, difficulty]);

  const startTest = () => {
    setCurrentQuestion(0);
    setAnswers({});
    setSubmitted(false);
    setActiveTest(true);
  };

  const chooseAnswer = (index) => {
    setAnswers((previous) => ({
      ...previous,
      [currentQuestion]: index,
    }));
  };

  const finishTest = () => {
    setSubmitted(true);
  };

  const score = sampleQuestions.reduce((total, question, index) => {
    return total + (answers[index] === question.answer ? 1 : 0);
  }, 0);

  const closeTest = () => {
    setActiveTest(false);
    setSubmitted(false);
  };

  return (
    <div className="aptitude-layout">
      <aside className="aptitude-sidebar">
        <Link to="/dashboard" className="aptitude-brand">
          <div className="aptitude-brand-logo">P</div>
          <div>
            <strong>PrepAI</strong>
            <span>Interview Preparation</span>
          </div>
        </Link>

        <p className="aptitude-nav-label">MAIN MENU</p>

        <nav className="aptitude-nav">
          <Link to="/dashboard"><LayoutDashboard size={17} />Dashboard</Link>
          <Link to="/resume"><FileText size={17} />Resume & ATS</Link>
          <Link to="/coding"><Code2 size={17} />Coding Practice</Link>
          <Link to="/aptitude" className="active"><Brain size={17} />Aptitude Tests</Link>
          <Link to="#"><Mic size={17} />AI Mock Interview</Link>
          <Link to="#"><ChartNoAxesColumnIncreasing size={17} />Performance</Link>
        </nav>

        <p className="aptitude-nav-label aptitude-preferences">PREFERENCES</p>
        <nav className="aptitude-nav">
          <Link to="#"><Settings size={17} />Settings</Link>
        </nav>

        <div className="aptitude-sidebar-bottom">
          <div className="aptitude-promo">
            <Trophy size={22} />
            <strong>Your next opportunity awaits!</strong>
            <span>Practice regularly and improve your placement readiness.</span>
          </div>

          <div className="aptitude-account">
            <div className="aptitude-account-avatar">O</div>
            <div>
              <strong>Student Account</strong>
              <span>Final Year Student</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="aptitude-main">
        <header className="aptitude-topbar">
          <div className="aptitude-breadcrumb">
            Pages <span>/</span> <strong>Aptitude Tests</strong>
          </div>

          <div className="aptitude-top-actions">
            <div className="aptitude-search-top">
              <Search size={15} />
              <input placeholder="Search anything..." />
            </div>
            <button type="button" aria-label="Notifications"><Bell size={18} /></button>
            <div className="aptitude-top-avatar">O</div>
          </div>
        </header>

        <div className="aptitude-content">
          <section className="aptitude-heading">
            <div>
              <span className="aptitude-eyebrow">TEST YOUR KNOWLEDGE</span>
              <h1>Aptitude Tests</h1>
              <p>Strengthen your aptitude skills and prepare confidently for placement assessments.</p>
            </div>
            <div className="aptitude-readiness">
              <Target size={21} />
              <div><strong>Placement Ready</strong><span>Keep improving every day</span></div>
            </div>
          </section>

          <section className="aptitude-stats">
            <div className="aptitude-stat-card">
              <div className="aptitude-stat-icon purple"><Brain size={19} /></div>
              <span>Tests Completed</span>
              <strong>12</strong>
              <small>+3 this week</small>
            </div>
            <div className="aptitude-stat-card">
              <div className="aptitude-stat-icon blue"><Target size={19} /></div>
              <span>Average Score</span>
              <strong>78%</strong>
              <small>+5% this month</small>
            </div>
            <div className="aptitude-stat-card">
              <div className="aptitude-stat-icon green"><CheckCircle2 size={19} /></div>
              <span>Questions Solved</span>
              <strong>240</strong>
              <small>Across all categories</small>
            </div>
            <div className="aptitude-stat-card">
              <div className="aptitude-stat-icon orange"><Clock3 size={19} /></div>
              <span>Practice Time</span>
              <strong>8.5h</strong>
              <small>This month</small>
            </div>
          </section>

          <section className="aptitude-category-section">
            <div className="aptitude-section-heading">
              <div>
                <h2>Explore Categories</h2>
                <p>Choose an area to focus on your preparation.</p>
              </div>
            </div>

            <div className="aptitude-category-grid">
              {[
                { name: "Quantitative", count: "2 Tests", icon: Target, color: "purple" },
                { name: "Reasoning", count: "2 Tests", icon: Brain, color: "blue" },
                { name: "Verbal", count: "2 Tests", icon: BookOpen, color: "green" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.name}
                    className={`aptitude-category-card ${category === item.name ? "selected" : ""}`}
                    onClick={() => setCategory(category === item.name ? "All" : item.name)}
                  >
                    <div className={`aptitude-category-icon ${item.color}`}><Icon size={21} /></div>
                    <div><strong>{item.name}</strong><span>{item.count}</span></div>
                    <ArrowRight size={17} />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="aptitude-test-section">
            <div className="aptitude-section-heading">
              <div>
                <h2>Available Practice Tests</h2>
                <p>Select a test and start improving your skills.</p>
              </div>
              <span className="aptitude-count">{filteredTests.length} Tests</span>
            </div>

            <div className="aptitude-filters">
              <div className="aptitude-filter-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tests..."
                />
              </div>

              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="All">All Categories</option>
                <option value="Quantitative">Quantitative</option>
                <option value="Reasoning">Reasoning</option>
                <option value="Verbal">Verbal</option>
              </select>

              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
                <option value="All">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="aptitude-test-grid">
              {filteredTests.map((test) => {
                const Icon = test.icon;
                return (
                  <article
                    key={test.id}
                    className={`aptitude-test-card ${selectedTest.id === test.id ? "selected" : ""}`}
                  >
                    <div className="aptitude-test-card-top">
                      <div className={`aptitude-test-icon ${test.color}`}><Icon size={21} /></div>
                      <span className={`aptitude-difficulty ${test.difficulty.toLowerCase()}`}>{test.difficulty}</span>
                    </div>
                    <h3>{test.title}</h3>
                    <p>{test.description}</p>
                    <div className="aptitude-test-meta">
                      <span><CircleHelp size={14} />{test.questions} Questions</span>
                      <span><Clock3 size={14} />{test.duration} min</span>
                    </div>
                    <div className="aptitude-test-actions">
                      <button type="button" className="aptitude-view-button" onClick={() => setSelectedTest(test)}>
                        View Details
                      </button>
                      <button type="button" className="aptitude-start-button" onClick={() => { setSelectedTest(test); startTest(); }}>
                        Start Test <ArrowRight size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredTests.length === 0 && (
              <div className="aptitude-no-results">No tests found. Try another search or filter.</div>
            )}
          </section>

          <section className="aptitude-selected-panel">
            <div className="aptitude-selected-icon"><GraduationCap size={23} /></div>
            <div>
              <span>SELECTED TEST</span>
              <h3>{selectedTest.title}</h3>
              <p>{selectedTest.description} This practice test contains {selectedTest.questions} questions and has a duration of {selectedTest.duration} minutes.</p>
            </div>
            <button type="button" onClick={startTest}>Start Practice <ArrowRight size={16} /></button>
          </section>
        </div>
      </main>

      {activeTest && (
        <div className="aptitude-modal-backdrop">
          <section className="aptitude-quiz-modal">
            <header className="aptitude-quiz-header">
              <div>
                <span>PREPAI PRACTICE SESSION</span>
                <h2>{selectedTest.title}</h2>
              </div>
              <button type="button" onClick={closeTest} aria-label="Close test"><X size={20} /></button>
            </header>

            {!submitted ? (
              <>
                <div className="aptitude-quiz-progress">
                  <span>Question {currentQuestion + 1} of {sampleQuestions.length}</span>
                  <span>{Math.round(((currentQuestion + 1) / sampleQuestions.length) * 100)}% completed</span>
                  <div><div style={{ width: `${((currentQuestion + 1) / sampleQuestions.length) * 100}%` }} /></div>
                </div>

                <div className="aptitude-question-content">
                  <span>QUESTION {currentQuestion + 1}</span>
                  <h3>{sampleQuestions[currentQuestion].question}</h3>

                  <div className="aptitude-options">
                    {sampleQuestions[currentQuestion].options.map((option, index) => (
                      <button
                        type="button"
                        key={option}
                        className={answers[currentQuestion] === index ? "chosen" : ""}
                        onClick={() => chooseAnswer(index)}
                      >
                        <span>{String.fromCharCode(65 + index)}</span>
                        {option}
                        {answers[currentQuestion] === index && <CheckCircle2 size={17} />}
                      </button>
                    ))}
                  </div>
                </div>

                <footer className="aptitude-quiz-footer">
                  <button
                    type="button"
                    className="aptitude-previous"
                    disabled={currentQuestion === 0}
                    onClick={() => setCurrentQuestion((value) => value - 1)}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>

                  {currentQuestion < sampleQuestions.length - 1 ? (
                    <button
                      type="button"
                      className="aptitude-next"
                      onClick={() => setCurrentQuestion((value) => value + 1)}
                    >
                      Next Question <ChevronRight size={16} />
                    </button>
                  ) : (
                    <button type="button" className="aptitude-next" onClick={finishTest}>
                      Submit Test <CheckCircle2 size={16} />
                    </button>
                  )}
                </footer>
              </>
            ) : (
              <div className="aptitude-result">
                <div className="aptitude-result-icon"><Trophy size={30} /></div>
                <span>TEST COMPLETED</span>
                <h2>{score} / {sampleQuestions.length}</h2>
                <p>You answered {score} questions correctly in this sample practice session.</p>
                <div className="aptitude-result-review">
                  {sampleQuestions.map((question, index) => (
                    <div key={index}>
                      <strong>Question {index + 1}: {answers[index] === question.answer ? "Correct" : "Incorrect"}</strong>
                      <p>{question.explanation}</p>
                    </div>
                  ))}
                </div>
                <button type="button" className="aptitude-next" onClick={closeTest}>Back to Tests</button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default AptitudeTests;
