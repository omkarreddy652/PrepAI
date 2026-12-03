import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Brain,
  ChevronDown,
  Clock,
  Code2,
  FileText,
  Flame,
  Info,
  Loader2,
  Mic,
  RefreshCw,
  Target,
  Trophy,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  DEFAULT_ANALYTICS_PERIOD,
  getAnalyticsOverview,
  normalizeApiError,
} from "./api/analyticsApi.js";
import { useAuth } from "./context/authContext.js";
import {
  ANALYTICS_PERIOD_OPTIONS,
  buildActivityTrendSeries,
  buildCodingBreakdownSeries,
  buildModuleComparisonSeries,
  extractOverallScoreSummary,
  formatActivityStatus,
  formatActivityTimestamp,
  formatModuleLabel,
  formatOutOf100,
  formatPeriodLabel,
  formatPercentage,
} from "./utils/analytics.js";
import {
  buildDashboardStatCards,
  getModuleDetailSubtitle,
  hasDashboardActivity,
} from "./utils/dashboard.js";
import "./App.css";

const STAT_ICONS = {
  overall: Target,
  coding: Code2,
  streak: Flame,
  aptitude: Trophy,
};

const MODULE_COLORS = {
  resume: "purple",
  coding: "blue",
  aptitude: "green",
  mockInterview: "orange",
};

function getActivityMeta(moduleName) {
  switch (moduleName) {
    case "CODING":
      return { icon: Code2, color: "green" };
    case "APTITUDE":
      return { icon: Brain, color: "blue" };
    case "MOCK_INTERVIEW":
      return { icon: Mic, color: "orange" };
    case "RESUME_UPLOAD":
    case "RESUME_ANALYSIS":
    default:
      return { icon: FileText, color: "purple" };
  }
}

function getRecommendationMeta(moduleName) {
  switch (moduleName) {
    case "CODING":
      return { icon: Code2, color: "purple" };
    case "MOCK_INTERVIEW":
      return { icon: Mic, color: "blue" };
    case "APTITUDE":
      return { icon: Brain, color: "orange" };
    case "RESUME":
    default:
      return { icon: FileText, color: "green" };
  }
}

function DashboardActivityTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  return (
    <div className="dashboard-chart-tooltip">
      <strong>{point.label}</strong>
      <span>Activities: {point.activityCount}</span>
      <span>Coding submissions: {point.codingSubmissions}</span>
      <span>Aptitude tests: {point.aptitudeTests}</span>
      <span>Mock interviews: {point.mockInterviews}</span>
      <span>Resume events: {point.resumeEvents}</span>
      <span>Daily avg score: {formatOutOf100(point.averageScore)}</span>
    </div>
  );
}

function DashboardWorkspace({ user }) {
  const navigate = useNavigate();
  const [period, setPeriod] = useState(DEFAULT_ANALYTICS_PERIOD);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "Student";

  useEffect(() => {
    isMountedRef.current = true;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    getAnalyticsOverview(DEFAULT_ANALYTICS_PERIOD)
      .then((data) => {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setOverview(data);
        setError("");
      })
      .catch((err) => {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          setLoading(false);
        }
      });

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchOverviewForPeriod = useCallback((targetPeriod) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError("");

    getAnalyticsOverview(targetPeriod)
      .then((data) => {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setOverview(data);
        setError("");
      })
      .catch((err) => {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }
        setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          setLoading(false);
        }
      });
  }, []);

  const handlePeriodChange = useCallback(
    (nextPeriod) => {
      setPeriod(nextPeriod);
      fetchOverviewForPeriod(nextPeriod);
    },
    [fetchOverviewForPeriod]
  );

  const retryFetch = useCallback(() => {
    fetchOverviewForPeriod(period);
  }, [fetchOverviewForPeriod, period]);

  const periodAlignedOverview =
    overview && overview.period === period ? overview : null;
  const activeOverview = periodAlignedOverview || (!error ? overview : null);

  const statCards = useMemo(
    () => buildDashboardStatCards(activeOverview, period),
    [activeOverview, period]
  );

  const overallSummary = useMemo(
    () => extractOverallScoreSummary(activeOverview),
    [activeOverview]
  );

  const trendSeries = useMemo(
    () => buildActivityTrendSeries(periodAlignedOverview?.trends),
    [periodAlignedOverview]
  );

  const moduleSeries = useMemo(
    () => buildModuleComparisonSeries(activeOverview?.moduleProgress),
    [activeOverview]
  );

  const codingDifficultySeries = useMemo(
    () => buildCodingBreakdownSeries(activeOverview?.codingByDifficulty),
    [activeOverview]
  );

  const codingCategorySeries = useMemo(
    () => buildCodingBreakdownSeries(activeOverview?.codingByCategory),
    [activeOverview]
  );

  const recentActivity = useMemo(
    () =>
      Array.isArray(activeOverview?.recentActivity)
        ? activeOverview.recentActivity
        : [],
    [activeOverview]
  );

  const recommendations = useMemo(
    () =>
      Array.isArray(activeOverview?.recommendations)
        ? activeOverview.recommendations
        : [],
    [activeOverview]
  );

  const hasAnyActivity = useMemo(
    () => hasDashboardActivity(activeOverview),
    [activeOverview]
  );

  const periodActivityTotal = useMemo(
    () => trendSeries.reduce((sum, item) => sum + item.activityCount, 0),
    [trendSeries]
  );

  const resumeSummary = activeOverview?.resume || {};
  const mockSummary = activeOverview?.mockInterview || {};

  return (
    <main className="dashboard-content">
      <div className="welcome-section">
        <div>
          <span className="eyebrow">STUDENT OVERVIEW</span>
          <h1>Welcome back, {firstName}!</h1>
          <p>
            Cumulative progress across your PrepAI modules. The selected period (
            <strong>{formatPeriodLabel(period)}</strong>) filters trend buckets and active
            days.
          </p>
        </div>

        <div className="dashboard-header-controls">
          <div className="date-filter dashboard-period-control">
            <Clock size={16} />
            <select
              value={period}
              aria-label="Select analytics period"
              onChange={(event) => handlePeriodChange(event.target.value)}
            >
              {ANALYTICS_PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </div>

          <button
            type="button"
            className="small-filter dashboard-refresh-btn"
            onClick={retryFetch}
            disabled={loading}
            aria-label="Refresh dashboard analytics"
            title="Refresh analytics"
          >
            <RefreshCw size={14} className={loading ? "dashboard-spin" : ""} />
          </button>
        </div>
      </div>

      {error && (
        <div className="dashboard-alert dashboard-alert-error" role="alert">
          <AlertCircle size={17} />
          <div className="dashboard-alert-text">
            <strong>Failed to load analytics overview</strong>
            <p>{error}</p>
          </div>
          <button type="button" className="dashboard-retry-btn" onClick={retryFetch}>
            Retry
          </button>
        </div>
      )}

      {loading && !activeOverview ? (
        <div className="dashboard-loading-box" role="status">
          <Loader2 size={22} className="dashboard-spin" />
          <span>Loading your preparation analytics...</span>
        </div>
      ) : error && !activeOverview ? (
        <div className="dashboard-empty-box" role="region" aria-label="Analytics unavailable">
          <p>Analytics could not be loaded right now. Use Retry above to try again.</p>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            {statCards.map((stat) => {
              const Icon = STAT_ICONS[stat.key] || Target;
              return (
                <button
                  type="button"
                  className="stat-card stat-card-button"
                  key={stat.key}
                  onClick={() => navigate(stat.route)}
                >
                  <div className="stat-card-top">
                    <div className={`stat-icon ${stat.color}`}>
                      <Icon size={21} />
                    </div>
                    <span
                      className={`stat-change ${
                        stat.badgeTone === "neutral" ? "neutral" : ""
                      }`}
                    >
                      {stat.badge}
                    </span>
                  </div>

                  <p>{stat.label}</p>

                  <h2>
                    {stat.value}
                    {stat.suffix ? <span>{stat.suffix}</span> : null}
                  </h2>

                  <div className="stat-footer">
                    <span>{stat.footer}</span>
                    <ArrowUpRight size={15} />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="dashboard-secondary-strip">
            <div className="dashboard-mini-pill">
              <Mic size={15} />
              <span>
                Mock Interviews:{" "}
                <strong>
                  {mockSummary.completedSessions ?? 0} completed
                </strong>{" "}
                · Avg {formatOutOf100(mockSummary.averageScore)}
              </span>
            </div>
            <div className="dashboard-mini-pill">
              <FileText size={15} />
              <span>
                Resume & ATS:{" "}
                <strong>
                  Latest {formatOutOf100(resumeSummary.latestAtsScore)}
                </strong>{" "}
                · {resumeSummary.totalAnalyses ?? 0}{" "}
                {resumeSummary.totalAnalyses === 1 ? "analysis" : "analyses"} across{" "}
                {resumeSummary.totalResumes ?? 0}{" "}
                {resumeSummary.totalResumes === 1 ? "PDF" : "PDFs"}
              </span>
            </div>
          </div>

          <div className="dashboard-grid">
            <section className="content-card performance-card">
              <div className="card-heading">
                <div>
                  <h3>Activity Trend ({formatPeriodLabel(period)})</h3>
                  <p>
                    Daily completed activities across coding, aptitude, mock interviews,
                    and resume events
                  </p>
                </div>

                <span className="small-filter dashboard-period-badge">
                  {loading ? "Updating..." : `${periodActivityTotal} events`}
                </span>
              </div>

              {loading && !periodAlignedOverview ? (
                <div className="dashboard-chart-empty" role="status">
                  <Loader2 size={18} className="dashboard-spin" />
                  <span>Loading {formatPeriodLabel(period)} trend buckets...</span>
                </div>
              ) : !hasAnyActivity ? (
                <div className="dashboard-chart-empty">
                  <p>
                    No activity recorded yet. Complete a coding problem, aptitude test,
                    mock interview, or resume check to see your activity trend.
                  </p>
                </div>
              ) : trendSeries.length === 0 ? (
                <div className="dashboard-chart-empty">
                  <p>No activity buckets available for this period.</p>
                </div>
              ) : (
                <div
                  className="dashboard-chart-wrap"
                  role="img"
                  aria-label={`Activity trend chart for ${formatPeriodLabel(period)} showing ${periodActivityTotal} total events`}
                >
                  <ResponsiveContainer width="100%" height={220} minWidth={0}>
                    <AreaChart
                      data={trendSeries}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="dashboardActivityFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#7961e9" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#7961e9" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--prepai-chart-grid)" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        minTickGap={22}
                        interval="preserveStartEnd"
                        tick={{ fill: "var(--prepai-chart-tick)", fontSize: 10 }}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--prepai-chart-tick)", fontSize: 10 }}
                      />
                      <Tooltip content={<DashboardActivityTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="activityCount"
                        stroke="#7961e9"
                        strokeWidth={2.5}
                        fill="url(#dashboardActivityFill)"
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="chart-legend">
                <span>
                  <i /> Completed events per day ({formatPeriodLabel(period)})
                </span>
                <strong>
                  {periodAlignedOverview
                    ? `${periodAlignedOverview.periodStartDate} to ${periodAlignedOverview.periodEndDate}`
                    : "Period window"}
                </strong>
              </div>
            </section>

            <section className="content-card preparation-card">
              <div className="card-heading">
                <div>
                  <h3>Preparation Progress</h3>
                  <p>Cumulative module-wise metrics</p>
                </div>
              </div>

              {moduleSeries.length === 0 ? (
                <p className="dashboard-muted-text">
                  Module progress data is not available yet.
                </p>
              ) : (
                moduleSeries.map((item) => {
                  const color = MODULE_COLORS[item.moduleKey] || "purple";
                  return (
                    <div className="progress-item" key={item.moduleKey || item.label}>
                      <div className="progress-label">
                        <strong>{item.label}</strong>
                        <span>{item.hasScore ? formatPercentage(item.score) : "—"}</span>
                      </div>

                      <div className="progress-track">
                        <div
                          className={`progress-fill ${color}`}
                          style={{ width: `${item.hasScore ? item.score : 0}%` }}
                        />
                      </div>

                      <small className="dashboard-progress-detail">
                        {getModuleDetailSubtitle(item.moduleKey, activeOverview)}
                      </small>
                    </div>
                  );
                })
              )}

              <button
                type="button"
                className="view-progress"
                onClick={() => navigate("/performance")}
              >
                View detailed progress <ArrowUpRight size={15} />
              </button>
            </section>
          </div>

          {Number(activeOverview?.coding?.totalSubmissions ?? 0) > 0 &&
            (codingDifficultySeries.length > 0 || codingCategorySeries.length > 0) && (
            <section
              className="content-card dashboard-breakdown-card"
              aria-label="Coding practice breakdown"
            >
              <div className="card-heading">
                <div>
                  <h3>Coding Problem Breakdown</h3>
                  <p>Distinct attempted and solved problems across the coding catalog</p>
                </div>
                <button
                  type="button"
                  className="view-all"
                  onClick={() => navigate("/coding")}
                >
                  Open Coding Practice
                </button>
              </div>

              <div className="dashboard-breakdown-grid">
                <div>
                  <h4 className="dashboard-subheading">By Difficulty</h4>
                  <div className="dashboard-chip-list">
                    {codingDifficultySeries.map((row) => (
                      <div className="dashboard-breakdown-row" key={row.label}>
                        <span>{row.label}</span>
                        <strong>
                          {row.solvedQuestions}/{row.totalAvailable} solved
                        </strong>
                        <small>{row.attemptedQuestions} attempted</small>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="dashboard-subheading">By Topic</h4>
                  <div className="dashboard-chip-list">
                    {codingCategorySeries.map((row) => (
                      <div className="dashboard-breakdown-row" key={row.label}>
                        <span>{row.label}</span>
                        <strong>
                          {row.solvedQuestions}/{row.totalAvailable} solved
                        </strong>
                        <small>{row.attemptedQuestions} attempted</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          <div className="bottom-grid">
            <section className="content-card activity-card">
              <div className="card-heading">
                <div>
                  <h3>Recent Activity</h3>
                  <p>Your latest recorded PrepAI events (newest first)</p>
                </div>

                <button
                  type="button"
                  className="view-all"
                  onClick={() => navigate("/performance")}
                >
                  View All
                </button>
              </div>

              {recentActivity.length === 0 ? (
                <div className="dashboard-inline-empty">
                  <p>
                    No activity recorded yet. Start with a coding problem, aptitude test,
                    mock interview, or PDF resume upload.
                  </p>
                </div>
              ) : (
                recentActivity.slice(0, 8).map((activity, index) => {
                  const meta = getActivityMeta(activity.module);
                  const Icon = meta.icon;

                  return (
                    <button
                      type="button"
                      className="activity-item activity-item-button"
                      key={`${activity.module}-${activity.timestamp}-${index}`}
                      onClick={() => navigate(activity.route || "/dashboard")}
                    >
                      <div className={`activity-icon ${meta.color}`}>
                        <Icon size={19} />
                      </div>

                      <div className="activity-details">
                        <strong>{activity.title}</strong>
                        <span>
                          {formatModuleLabel(activity.module)} · {activity.subtitle}
                        </span>
                        <small>{formatActivityTimestamp(activity.timestamp)}</small>
                      </div>

                      <strong className="activity-result">
                        {formatActivityStatus(activity.statusOrScore)}
                      </strong>
                    </button>
                  );
                })
              )}
            </section>

            <section className="content-card recommendation-card">
              <div className="card-heading">
                <div>
                  <h3>Recommended for You</h3>
                  <p>
                    {hasAnyActivity
                      ? "Next steps based on your recorded PrepAI gaps"
                      : "Start your preparation across PrepAI modules"}
                  </p>
                </div>
              </div>

              {recommendations.length === 0 ? (
                <div className="dashboard-inline-empty">
                  <p>
                    You have active progress across every PrepAI module. Keep practicing
                    to maintain your streak!
                  </p>
                </div>
              ) : (
                recommendations.map((rec) => {
                  const meta = getRecommendationMeta(rec.module);
                  const Icon = meta.icon;

                  return (
                    <button
                      type="button"
                      className="recommendation recommendation-button"
                      key={rec.key}
                      onClick={() => navigate(rec.route || "/dashboard")}
                    >
                      <div className={`recommendation-icon ${meta.color}`}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <strong>{rec.title}</strong>
                        <span>{rec.description}</span>
                      </div>
                      <ArrowUpRight size={17} />
                    </button>
                  );
                })
              )}
            </section>
          </div>

          {overallSummary.disclaimer && (
            <div className="dashboard-disclaimer" role="note">
              <Info size={15} />
              <span>{overallSummary.disclaimer}</span>
            </div>
          )}
        </>
      )}

      <footer className="dashboard-footer">
        <span>© 2026 PrepAI · Preparation Analytics Dashboard</span>
        <span>Learn. Practice. Succeed.</span>
      </footer>
    </main>
  );
}

function Dashboard() {
  const { user, userLoading } = useAuth();
  const key = user?.userId != null ? String(user.userId) : userLoading ? "loading" : "guest";
  return <DashboardWorkspace key={key} user={user} />;
}

export default Dashboard;
