
import { useState } from "react";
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
  UploadCloud,
  FileCheck2,
  Target,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowUpRight,
  X,
} from "lucide-react";

import "./ResumeATS.css";


const navigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Resume & ATS", path: "/resume", icon: FileText },
  { label: "Coding Practice", path: "#", icon: Code2 },
  { label: "Aptitude Tests", path: "#", icon: Brain },
  { label: "AI Mock Interview", path: "#", icon: Mic },
  { label: "Performance", path: "#", icon: ChartNoAxesCombined },
];

const suggestions = [
  {
    title: "Add measurable achievements",
    description:
      "Include numbers and measurable results in your project descriptions.",
    tag: "High impact",
  },
  {
    title: "Improve technical keywords",
    description:
      "Include relevant skills such as Java, Spring Boot, React and SQL.",
    tag: "Recommended",
  },
  {
    title: "Strengthen your summary",
    description:
      "Write a concise professional summary highlighting your technical strengths.",
    tag: "Recommended",
  },
];

const resumeHistory = [
  {
    name: "Omkar_Reddy_Resume.pdf",
    date: "November 05, 2026",
    score: 78,
    status: "Analyzed",
  },
  {
    name: "Previous_Resume.pdf",
    date: "October 28, 2026",
    score: 69,
    status: "Analyzed",
  },
];

function ResumeATS() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState("");

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    const validExtension = /\.(pdf|doc|docx)$/i.test(file.name);

    if (!allowedTypes.includes(file.type) && !validExtension) {
      setUploadMessage("Please select a PDF, DOC or DOCX file.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadMessage("File size must be less than 5 MB.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setUploadMessage("File selected successfully. Backend analysis is pending.");
  };

  const removeFile = () => {
    setSelectedFile(null);
    setUploadMessage("");
  };

  return (
    <div className="app-layout resume-layout">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-logo">P</div>
          <div>
            <h2>PrepAI</h2>
            <span>Interview Preparation</span>
          </div>
        </div>

        <p className="menu-heading">MAIN MENU</p>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                to={item.path}
                key={item.label}
                className={`nav-link ${
                  item.label === "Resume & ATS" ? "active" : ""
                }`}
                onClick={
                  item.path === "#"
                    ? (event) => event.preventDefault()
                    : undefined
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <p className="menu-heading preferences-heading">
          PREFERENCES
        </p>

        <Link
          to="#"
          className="nav-link"
          onClick={(event) => event.preventDefault()}
        >
          <Settings size={19} />
          <span>Settings</span>
        </Link>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon">
              <Sparkles size={21} />
            </div>
            <h3>Your next opportunity awaits!</h3>
            <p>
              Improve your resume and get closer to your dream job.
            </p>
          </div>

          <div className="student-profile">
            <div className="student-avatar">O</div>
            <div>
              <strong>Student Account</strong>
              <span>Final Year Student</span>
            </div>
            <ChevronDown size={17} />
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-area">

        <header className="topbar">

          <div className="mobile-menu">
            <strong>PrepAI</strong>
          </div>

          <div className="breadcrumb">
            Pages <span>/</span> <strong>Resume & ATS</strong>
          </div>

          <div className="topbar-right">

            <div className="search-field">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </div>

            <button
              className="notification-btn"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span />
            </button>

            <div className="top-avatar">O</div>

          </div>

        </header>

        <section className="resume-content">

          {/* PAGE HEADER */}

          <div className="resume-page-heading">

            <div>
              <span className="eyebrow">RESUME OPTIMIZATION</span>

              <h1>Resume & ATS Analysis</h1>

              <p>
                Analyze your resume, improve ATS compatibility and
                get ready for your next opportunity.
              </p>
            </div>

            <div className="resume-heading-badge">
              <Sparkles size={17} />
              AI-Powered Analysis
            </div>

          </div>

          {/* UPLOAD SECTION */}

          <section className="resume-upload-card">

            <div className="resume-section-heading">
              <div>
                <h2>Upload Your Resume</h2>
                <p>
                  Upload your latest resume to check its ATS compatibility.
                </p>
              </div>

              <div className="upload-icon">
                <UploadCloud size={23} />
              </div>
            </div>

            <label
              htmlFor="resume-file"
              className="resume-dropzone"
            >

              <div className="dropzone-icon">
                <UploadCloud size={31} />
              </div>

              <h3>
                {selectedFile
                  ? selectedFile.name
                  : "Drag and drop your resume here"}
              </h3>

              <p>
                {selectedFile
                  ? "Your file is ready for submission."
                  : "or click below to browse your files"}
              </p>

              <span className="browse-button">
                Browse Files
              </span>

              <small>Supported formats: PDF, DOC, DOCX · Maximum 5 MB</small>

              <input
                id="resume-file"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                hidden
              />

            </label>

            {selectedFile && (
              <div className="selected-file">

                <div className="selected-file-icon">
                  <FileCheck2 size={21} />
                </div>

                <div className="selected-file-info">
                  <strong>{selectedFile.name}</strong>
                  <span>
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>

                <button
                  type="button"
                  className="remove-file"
                  onClick={removeFile}
                  aria-label="Remove selected file"
                >
                  <X size={18} />
                </button>

              </div>
            )}

            {uploadMessage && (
              <p className="upload-message" role="status">
                {uploadMessage}
              </p>
            )}

            <div className="upload-actions">
              <span>
                <CheckCircle2 size={15} />
                Your resume data is handled securely.
              </span>

              <button
                type="button"
                className="analyze-button"
                disabled={!selectedFile}
                onClick={() =>
                  setUploadMessage(
                    "File is ready. Connect the backend to start ATS analysis."
                  )
                }
              >
                Analyze Resume
                <ArrowUpRight size={17} />
              </button>
            </div>

          </section>

          {/* ATS OVERVIEW */}

          <div className="resume-section-title">
            <div>
              <h2>Latest ATS Analysis</h2>
              <p>Sample analysis dashboard for your latest resume.</p>
            </div>

            <span className="sample-data-label">DEMO DATA</span>
          </div>

          <div className="ats-overview-grid">

            <section className="ats-score-card">

              <div>
                <span className="ats-card-label">
                  Overall ATS Score
                </span>

                <div className="score-circle">
                  <div className="score-circle-inner">
                    <strong>78</strong>
                    <span>/100</span>
                  </div>
                </div>

                <div className="score-status">
                  <TrendingUp size={16} />
                  Good compatibility
                </div>

                <p>
                  Your resume has a good foundation. A few improvements
                  can increase its compatibility.
                </p>
              </div>

            </section>

            <section className="ats-metric-card">

              <div className="ats-metric-icon purple">
                <Target size={22} />
              </div>

              <span>Keyword Match</span>
              <h3>82%</h3>

              <div className="metric-progress">
                <div style={{ width: "82%" }} />
              </div>

              <small>Good keyword coverage</small>

            </section>

            <section className="ats-metric-card">

              <div className="ats-metric-icon blue">
                <FileCheck2 size={22} />
              </div>

              <span>Formatting Score</span>
              <h3>90%</h3>

              <div className="metric-progress blue-progress">
                <div style={{ width: "90%" }} />
              </div>

              <small>Clean resume structure</small>

            </section>

            <section className="ats-metric-card">

              <div className="ats-metric-icon green">
                <CheckCircle2 size={22} />
              </div>

              <span>Skills Match</span>
              <h3>75%</h3>

              <div className="metric-progress green-progress">
                <div style={{ width: "75%" }} />
              </div>

              <small>Room for improvement</small>

            </section>

          </div>

          {/* ANALYSIS DETAILS */}

          <div className="resume-analysis-grid">

            <section className="resume-panel">

              <div className="panel-heading">
                <div>
                  <h2>Skills Analysis</h2>
                  <p>Technical skills identified in your resume.</p>
                </div>
              </div>

              <div className="skills-group">
                <h3>
                  <CheckCircle2 size={17} />
                  Matched Skills
                </h3>

                <div className="skill-tags matched">
                  <span>Java</span>
                  <span>React</span>
                  <span>Spring Boot</span>
                  <span>MySQL</span>
                  <span>JavaScript</span>
                  <span>HTML</span>
                </div>
              </div>

              <div className="skills-group">
                <h3>
                  <AlertCircle size={17} />
                  Suggested Keywords
                </h3>

                <div className="skill-tags missing">
                  <span>REST API</span>
                  <span>Data Structures</span>
                  <span>Git</span>
                  <span>Problem Solving</span>
                </div>
              </div>

            </section>

            <section className="resume-panel">

              <div className="panel-heading">
                <div>
                  <h2>Resume Section Analysis</h2>
                  <p>Overview of important resume sections.</p>
                </div>
              </div>

              {[
                { label: "Contact Information", value: "Complete", type: "good" },
                { label: "Professional Summary", value: "Needs improvement", type: "warning" },
                { label: "Education", value: "Complete", type: "good" },
                { label: "Technical Skills", value: "Complete", type: "good" },
                { label: "Projects & Experience", value: "Needs improvement", type: "warning" },
              ].map((item) => (
                <div className="section-analysis-item" key={item.label}>
                  <span>{item.label}</span>

                  <strong className={item.type}>
                    {item.type === "good"
                      ? <CheckCircle2 size={14} />
                      : <AlertCircle size={14} />}
                    {item.value}
                  </strong>
                </div>
              ))}

            </section>

          </div>

          {/* AI SUGGESTIONS */}

          <section className="resume-panel suggestions-panel">

            <div className="panel-heading">
              <div>
                <h2>
                  <Sparkles size={19} />
                  AI Improvement Suggestions
                </h2>

                <p>
                  Recommended actions to strengthen your resume.
                </p>
              </div>

              <span className="suggestion-count">3 Suggestions</span>
            </div>

            <div className="suggestions-grid">

              {suggestions.map((item, index) => (
                <div className="suggestion-card" key={item.title}>

                  <div className="suggestion-number">
                    0{index + 1}
                  </div>

                  <span>{item.tag}</span>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                </div>
              ))}

            </div>

          </section>

          {/* RESUME HISTORY */}

          <section className="resume-panel history-panel">

            <div className="panel-heading">
              <div>
                <h2>Resume History</h2>
                <p>Previously uploaded resumes and their scores.</p>
              </div>

              <button type="button" className="history-view-button">
                View All
              </button>
            </div>

            <div className="history-table-wrapper">

              <table className="resume-history-table">

                <thead>
                  <tr>
                    <th>Resume Name</th>
                    <th>Upload Date</th>
                    <th>ATS Score</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {resumeHistory.map((resume) => (
                    <tr key={resume.name}>

                      <td>
                        <div className="history-file-name">
                          <FileText size={19} />
                          {resume.name}
                        </div>
                      </td>

                      <td>{resume.date}</td>

                      <td>
                        <strong className="history-score">
                          {resume.score}/100
                        </strong>
                      </td>

                      <td>
                        <span className="history-status">
                          <CheckCircle2 size={14} />
                          {resume.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="history-action"
                          aria-label={`Download ${resume.name}`}
                          title="Download placeholder"
                          onClick={() =>
                            window.alert(
                              "Download will be available after backend integration."
                            )
                          }
                        >
                          <Download size={17} />
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>

            </div>

          </section>

          <footer className="dashboard-footer">
            <span>
              © 2026 PrepAI · AI-Powered Interview Preparation Platform
            </span>
            <span>Learn. Practice. Succeed.</span>
          </footer>

        </section>

      </main>

    </div>
  );
}

export default ResumeATS;
