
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
  Menu,
  Flame,
  Trophy,
  Target,
  ArrowUpRight,
  Clock,
  ChevronDown,
} from "lucide-react";

import "./App.css";

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Resume & ATS", icon: FileText },
  { label: "Coding Practice", icon: Code2 },
  { label: "Aptitude Tests", icon: Brain },
  { label: "AI Mock Interview", icon: Mic },
  { label: "Performance", icon: ChartNoAxesCombined },
];

const stats = [
  {
    label: "Overall Performance",
    value: "78.5",
    suffix: "/100",
    change: "+12.5%",
    icon: Target,
    color: "purple",
  },
  {
    label: "Coding Problems",
    value: "24",
    suffix: " solved",
    change: "+8.2%",
    icon: Code2,
    color: "blue",
  },
  {
    label: "Practice Streak",
    value: "7",
    suffix: " days",
    change: "Active",
    icon: Flame,
    color: "orange",
  },
  {
    label: "Tests Completed",
    value: "12",
    suffix: " tests",
    change: "+5.4%",
    icon: Trophy,
    color: "green",
  },
];

const activities = [
  {
    title: "Resume Analysis",
    description: "ATS compatibility analysis",
    time: "Today, 10:30 AM",
    result: "86%",
    icon: FileText,
    color: "purple",
  },
  {
    title: "Aptitude Assessment",
    description: "Quantitative aptitude test",
    time: "Yesterday",
    result: "90%",
    icon: Brain,
    color: "blue",
  },
  {
    title: "Coding Practice",
    description: "Sum of Two Numbers",
    time: "Yesterday",
    result: "Completed",
    icon: Code2,
    color: "green",
  },
];

function App() {
  return (
    <div className="app-layout">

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
          {menuItems.map((item, index) => {
            const Icon = item.icon;

            return (
              <a
                href="#"
                key={item.label}
                className={`nav-link ${index === 0 ? "active" : ""}`}
                onClick={(event) => event.preventDefault()}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <p className="menu-heading preferences-heading">PREFERENCES</p>

        <a
          href="#"
          className="nav-link"
          onClick={(event) => event.preventDefault()}
        >
          <Settings size={19} />
          <span>Settings</span>
        </a>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon">
              <Trophy size={21} />
            </div>
            <h3>Your next opportunity awaits!</h3>
            <p>Keep practicing and get ready for your dream job.</p>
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

      <main className="main-area">

        <header className="topbar">
          <div className="mobile-menu">
            <Menu size={22} />
            <strong>PrepAI</strong>
          </div>

          <div className="breadcrumb">
            Pages <span>/</span> <strong>Dashboard</strong>
          </div>

          <div className="topbar-right">
            <div className="search-field">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </div>

            <button className="notification-btn" aria-label="Notifications">
              <Bell size={19} />
              <span />
            </button>

            <div className="top-avatar">O</div>
          </div>
        </header>

        <section className="dashboard-content">

          <div className="welcome-section">
            <div>
              <span className="eyebrow">STUDENT OVERVIEW</span>
              <h1>Welcome back, Omkar! 👋</h1>
              <p>
                Your journey towards your dream career starts with preparation.
                Let's make today productive.
              </p>
            </div>

            <button className="date-filter">
              <Clock size={16} />
              This Week
              <ChevronDown size={15} />
            </button>
          </div>

          <div className="stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div className="stat-card" key={stat.label}>
                  <div className="stat-card-top">
                    <div className={`stat-icon ${stat.color}`}>
                      <Icon size={21} />
                    </div>
                    <span className="stat-change">{stat.change}</span>
                  </div>

                  <p>{stat.label}</p>

                  <h2>
                    {stat.value}
                    <span>{stat.suffix}</span>
                  </h2>

                  <div className="stat-footer">
                    <span>Preparation overview</span>
                    <ArrowUpRight size={15} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="dashboard-grid">

            <section className="content-card performance-card">
              <div className="card-heading">
                <div>
                  <h3>Performance Overview</h3>
                  <p>Monitor your preparation journey</p>
                </div>

                <button className="small-filter">
                  Weekly <ChevronDown size={14} />
                </button>
              </div>

              <div className="chart-placeholder">
                <div className="chart-y-labels">
                  <span>100</span>
                  <span>75</span>
                  <span>50</span>
                  <span>25</span>
                  <span>0</span>
                </div>

                <div className="chart-area">
                  <div className="chart-grid-lines">
                    <span /><span /><span /><span /><span />
                  </div>

                  <svg
                    viewBox="0 0 600 210"
                    preserveAspectRatio="none"
                    className="performance-svg"
                  >
                    <defs>
                      <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7961e9" stopOpacity=".25" />
                        <stop offset="100%" stopColor="#7961e9" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    <path
                      d="M0 165 C65 145 75 125 120 140 S200 95 240 110 S310 65 360 95 S430 35 480 55 S550 20 600 25 L600 210 L0 210 Z"
                      fill="url(#chartFill)"
                    />

                    <path
                      d="M0 165 C65 145 75 125 120 140 S200 95 240 110 S310 65 360 95 S430 35 480 55 S550 20 600 25"
                      fill="none"
                      stroke="#7961e9"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>

                  <div className="chart-days">
                    <span>Mon</span>
                    <span>Tue</span>
                    <span>Wed</span>
                    <span>Thu</span>
                    <span>Fri</span>
                    <span>Sat</span>
                    <span>Sun</span>
                  </div>
                </div>
              </div>

              <div className="chart-legend">
                <span><i /> Performance score</span>
                <strong>Weekly progress</strong>
              </div>
            </section>

            <section className="content-card preparation-card">
              <div className="card-heading">
                <div>
                  <h3>Preparation Progress</h3>
                  <p>Module-wise overview</p>
                </div>
              </div>

              {[
                { label: "Resume & ATS", value: 85, color: "purple" },
                { label: "Coding Practice", value: 65, color: "blue" },
                { label: "Aptitude Tests", value: 72, color: "green" },
                { label: "Mock Interviews", value: 40, color: "orange" },
              ].map((item) => (
                <div className="progress-item" key={item.label}>
                  <div className="progress-label">
                    <strong>{item.label}</strong>
                    <span>{item.value}%</span>
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill ${item.color}`}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}

              <button className="view-progress">
                View detailed progress <ArrowUpRight size={15} />
              </button>
            </section>

          </div>

          <div className="bottom-grid">

            <section className="content-card activity-card">
              <div className="card-heading">
                <div>
                  <h3>Recent Activity</h3>
                  <p>Your latest learning activities</p>
                </div>

                <button className="view-all">View All</button>
              </div>

              {activities.map((activity) => {
                const Icon = activity.icon;

                return (
                  <div className="activity-item" key={activity.title}>
                    <div className={`activity-icon ${activity.color}`}>
                      <Icon size={19} />
                    </div>

                    <div className="activity-details">
                      <strong>{activity.title}</strong>
                      <span>{activity.description}</span>
                      <small>{activity.time}</small>
                    </div>

                    <strong className="activity-result">
                      {activity.result}
                    </strong>
                  </div>
                );
              })}
            </section>

            <section className="content-card recommendation-card">
              <div className="card-heading">
                <div>
                  <h3>Recommended for You</h3>
                  <p>Suggested preparation activities</p>
                </div>
              </div>

              <div className="recommendation">
                <div className="recommendation-icon purple">
                  <Code2 size={20} />
                </div>
                <div>
                  <strong>Practice Data Structures</strong>
                  <span>Strengthen problem-solving skills</span>
                </div>
                <ArrowUpRight size={17} />
              </div>

              <div className="recommendation">
                <div className="recommendation-icon blue">
                  <Mic size={20} />
                </div>
                <div>
                  <strong>Try a Mock Interview</strong>
                  <span>Improve interview confidence</span>
                </div>
                <ArrowUpRight size={17} />
              </div>

              <div className="recommendation">
                <div className="recommendation-icon green">
                  <FileText size={20} />
                </div>
                <div>
                  <strong>Optimize Your Resume</strong>
                  <span>Improve ATS compatibility</span>
                </div>
                <ArrowUpRight size={17} />
              </div>
            </section>

          </div>

          <footer className="dashboard-footer">
            <span>© 2026 PrepAI · AI-Powered Interview Preparation Platform</span>
            <span>Learn. Practice. Succeed.</span>
          </footer>

        </section>
      </main>
    </div>
  );
}

export default App;
