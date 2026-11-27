
import { useState } from "react";
import {
  Activity,
  Award,
  Brain,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Code2,
  FileText,
  Flame,
  Lightbulb,
  Target,
  TrendingUp,
  Trophy,
  Clock3,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";

import "./Performance.css";

const weeklyData = [
  { day: "Mon", score: 48, hours: 1.5 },
  { day: "Tue", score: 56, hours: 2 },
  { day: "Wed", score: 52, hours: 1.8 },
  { day: "Thu", score: 68, hours: 2.5 },
  { day: "Fri", score: 64, hours: 2 },
  { day: "Sat", score: 78, hours: 3 },
  { day: "Sun", score: 86, hours: 2.8 },
];

const moduleData = [
  { name: "Resume & ATS", score: 85, color: "#8057ee" },
  { name: "Coding", score: 72, color: "#4d91f5" },
  { name: "Aptitude", score: 78, color: "#22b58a" },
  { name: "Mock Interview", score: 64, color: "#f4a044" },
];

const activities = [
  {
    title: "Coding Practice",
    detail: "Solved 3 programming problems",
    time: "Today, 10:30 AM",
    icon: Code2,
    color: "purple",
  },
  {
    title: "Aptitude Assessment",
    detail: "Completed Quantitative Aptitude test",
    time: "Yesterday, 4:15 PM",
    icon: Brain,
    color: "blue",
  },
  {
    title: "Resume Analysis",
    detail: "Achieved an ATS score of 85%",
    time: "Yesterday, 11:00 AM",
    icon: FileText,
    color: "green",
  },
  {
    title: "AI Mock Interview",
    detail: "Completed a technical interview session",
    time: "Nov 3, 2:30 PM",
    icon: Activity,
    color: "orange",
  },
];

function Performance() {
  const [period, setPeriod] = useState("This Week");

  const stats = [
    {
      title: "Overall Performance",
      value: "78.5%",
      change: "+8.5% this month",
      icon: Target,
      color: "purple",
    },
    {
      title: "Coding Accuracy",
      value: "82%",
      change: "+5.2% this month",
      icon: Code2,
      color: "blue",
    },
    {
      title: "Practice Streak",
      value: "7 Days",
      change: "Personal best: 12 days",
      icon: Flame,
      color: "orange",
    },
    {
      title: "Total Practice Time",
      value: "32.5h",
      change: "+6.5 hours this week",
      icon: Clock3,
      color: "green",
    },
  ];

  return (
    <div className="performance-page">
      <header className="performance-topbar">
        <div className="performance-breadcrumb">
          <span>Pages</span>
          <span>/</span>
          <strong>Performance Analytics</strong>
        </div>

        <div className="performance-top-actions">
          <span className="performance-assistant">
            <Activity size={16} />
            Performance Insights
          </span>
          <div className="performance-avatar">O</div>
        </div>
      </header>

      <main className="performance-content">
        <section className="performance-heading">
          <div>
            <span className="performance-eyebrow">
              TRACK YOUR GROWTH
            </span>
            <h1>Performance Analytics</h1>
            <p>
              Monitor your preparation journey and discover
              opportunities to improve your skills.
            </p>
          </div>

          <div className="performance-period">
            <CalendarDays size={17} />
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              aria-label="Select performance period"
            >
              <option>This Week</option>
              <option>This Month</option>
              <option>Last 3 Months</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </section>

        <section className="performance-stats">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <article className="performance-stat-card" key={item.title}>
                <div className={`performance-stat-icon ${item.color}`}>
                  <Icon size={21} />
                </div>
                <p>{item.title}</p>
                <h2>{item.value}</h2>
                <span>{item.change}</span>
              </article>
            );
          })}
        </section>

        <section className="performance-chart-grid">
          <article className="performance-panel performance-main-chart">
            <div className="performance-panel-heading">
              <div>
                <h3>Performance Overview</h3>
                <p>Your preparation progress over time</p>
              </div>
              <span className="performance-chart-label">
                {period}
              </span>
            </div>

            <div className="performance-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={weeklyData}
                  margin={{ top: 12, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="performanceGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#7957ed"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor="#7957ed"
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e9eaf2"
                  />

                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8993aa", fontSize: 12 }}
                    dy={10}
                  />

                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8993aa", fontSize: 12 }}
                  />

                  <Tooltip />

                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#7957ed"
                    strokeWidth={3}
                    fill="url(#performanceGradient)"
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="performance-chart-footer">
              <span>
                <i className="performance-legend-dot" />
                Performance score
              </span>
              <strong>Weekly progress</strong>
            </div>
          </article>

          <article className="performance-panel module-progress-panel">
            <div className="performance-panel-heading">
              <div>
                <h3>Module-wise Progress</h3>
                <p>Performance across preparation modules</p>
              </div>
            </div>

            <div className="module-progress-list">
              {moduleData.map((module) => (
                <div className="module-progress-item" key={module.name}>
                  <div className="module-progress-info">
                    <span>{module.name}</span>
                    <strong>{module.score}%</strong>
                  </div>

                  <div className="module-progress-track">
                    <div
                      className="module-progress-fill"
                      style={{
                        width: `${module.score}%`,
                        backgroundColor: module.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="module-progress-note">
              <TrendingUp size={17} />
              <span>Keep practicing to improve your scores.</span>
            </div>
          </article>
        </section>

        <section className="performance-lower-grid">
          <article className="performance-panel practice-chart-panel">
            <div className="performance-panel-heading">
              <div>
                <h3>Practice Activity</h3>
                <p>Daily hours spent on preparation</p>
              </div>
              <span className="performance-chart-label">
                Hours / Day
              </span>
            </div>

            <div className="performance-chart practice-bar-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyData}
                  margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e9eaf2"
                  />

                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8993aa", fontSize: 12 }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8993aa", fontSize: 12 }}
                  />

                  <Tooltip />

                  <Bar
                    dataKey="hours"
                    fill="#8057ee"
                    radius={[6, 6, 0, 0]}
                    barSize={30}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="performance-panel strengths-panel">
            <div className="performance-panel-heading">
              <div>
                <h3>Strengths & Improvements</h3>
                <p>Areas to focus on next</p>
              </div>
              <Lightbulb size={21} color="#8057ee" />
            </div>

            <div className="strength-item">
              <div className="strength-icon positive">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <strong>Strong Areas</strong>
                <p>Resume optimization and coding fundamentals</p>
              </div>
            </div>

            <div className="strength-item">
              <div className="strength-icon improve">
                <TrendingUp size={18} />
              </div>
              <div>
                <strong>Needs Improvement</strong>
                <p>Technical interview communication and reasoning</p>
              </div>
            </div>

            <div className="strength-recommendation">
              <Award size={19} />
              <div>
                <strong>Your next goal</strong>
                <p>Reach an overall performance score of 85%.</p>
              </div>
            </div>
          </article>
        </section>

        <section className="performance-panel activity-panel">
          <div className="performance-panel-heading">
            <div>
              <h3>Recent Activities</h3>
              <p>Your latest preparation activities</p>
            </div>
            <span className="performance-activity-count">
              4 Activities
            </span>
          </div>

          <div className="performance-activity-list">
            {activities.map((activity) => {
              const Icon = activity.icon;

              return (
                <div className="performance-activity" key={activity.title}>
                  <div className={`activity-icon ${activity.color}`}>
                    <Icon size={19} />
                  </div>

                  <div className="activity-details">
                    <strong>{activity.title}</strong>
                    <p>{activity.detail}</p>
                  </div>

                  <span className="activity-time">
                    {activity.time}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="performance-bottom-note">
          <div className="performance-note-icon">
            <Trophy size={21} />
          </div>
          <div>
            <strong>Consistency is the key to success!</strong>
            <p>
              Set small goals, practice regularly, and keep moving
              towards your dream career.
            </p>
          </div>
        </div>

        <p className="performance-demo-disclaimer">
          Sample analytics data for frontend demonstration.
          Actual performance metrics will be connected to the backend later.
        </p>
      </main>
    </div>
  );
}

export default Performance;
