import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Brain,
  CalendarDays,
  ChevronDown,
  Code2,
  Compass,
  FileText,
  Flame,
  Info,
  Loader2,
  Mic,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
  buildAptitudeCategorySeries,
  buildCodingBreakdownSeries,
  buildDailyScoreTrendSeries,
  buildModuleComparisonSeries,
  extractOverallScoreSummary,
  formatActivityStatus,
  formatActivityTimestamp,
  formatModuleLabel,
  formatOutOf100,
  formatPercentage,
  formatPeriodLabel,
} from "./utils/analytics.js";
import {
  buildPerformanceKpiCards,
  buildPerformanceModuleSnapshots,
  hasPerformanceActivity,
  hasScoredTrendPoints,
} from "./utils/performance.js";
import "./Performance.css";

const KPI_ICONS = {
  overall: Target,
  coding: Code2,
  streak: Flame,
  aptitude: Brain,
};

const MODULE_COLORS = {
  resume: "#8057ee",
  coding: "#4d91f5",
  aptitude: "#22b58a",
  mockInterview: "#f4a044",
};

function getModuleIconMeta(moduleName) {
  switch (moduleName) {
    case "CODING":
    case "coding":
      return { icon: Code2, color: "blue" };
    case "APTITUDE":
    case "aptitude":
      return { icon: Brain, color: "green" };
    case "MOCK_INTERVIEW":
    case "mockInterview":
      return { icon: Mic, color: "orange" };
    case "RESUME":
    case "RESUME_UPLOAD":
    case "RESUME_ANALYSIS":
    case "resume":
    default:
      return { icon: FileText, color: "purple" };
  }
}

function ScoreTrendTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  return (
    <div className="performance-chart-tooltip">
      <strong>{point.label}</strong>
      <span>
        Daily avg score:{" "}
        {point.averageScore !== null && point.averageScore !== undefined
          ? formatOutOf100(point.averageScore)
          : "Unscored"}
      </span>
      <span>Completed events: {point.activityCount}</span>
    </div>
  );
}

function ActivityCountTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  return (
    <div className="performance-chart-tooltip">
      <strong>{point.label}</strong>
      <span>Total events: {point.activityCount}</span>
      <span>Coding: {point.codingSubmissions}</span>
      <span>Aptitude: {point.aptitudeTests}</span>
      <span>Mock Interviews: {point.mockInterviews}</span>
      <span>Resume: {point.resumeEvents}</span>
    </div>
  );
}

function CodingBreakdownTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  return (
    <div className="performance-chart-tooltip">
      <strong>{point.label}</strong>
      <span>Total available: {point.totalAvailable}</span>
      <span>Attempted: {point.attemptedQuestions}</span>
      <span>Solved: {point.solvedQuestions}</span>
    </div>
  );
}

function PerformanceWorkspace() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState(DEFAULT_ANALYTICS_PERIOD);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);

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

  const kpiCards = useMemo(
    () => buildPerformanceKpiCards(activeOverview, period),
    [activeOverview, period]
  );

  const moduleSnapshots = useMemo(
    () => buildPerformanceModuleSnapshots(activeOverview),
    [activeOverview]
  );

  const overallSummary = useMemo(
    () => extractOverallScoreSummary(activeOverview),
    [activeOverview]
  );

  const activitySeries = useMemo(
    () => buildActivityTrendSeries(periodAlignedOverview?.trends),
    [periodAlignedOverview]
  );

  const scoreSeries = useMemo(
    () => buildDailyScoreTrendSeries(periodAlignedOverview?.trends),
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

  const aptitudeCategorySeries = useMemo(
    () => buildAptitudeCategorySeries(activeOverview?.aptitudeByCategory),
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
    () => hasPerformanceActivity(activeOverview),
    [activeOverview]
  );

  const hasScoredDays = useMemo(
    () => hasScoredTrendPoints(scoreSeries),
    [scoreSeries]
  );

  const periodEventsTotal = useMemo(
    () => activitySeries.reduce((sum, item) => sum + item.activityCount, 0),
    [activitySeries]
  );

  const methodologyNotes = Array.isArray(activeOverview?.methodologyNotes)
    ? activeOverview.methodologyNotes
    : [];

  return (
    <div className="performance-page">
      <main className="performance-content">
        <section className="performance-heading">
          <div>
            <span className="performance-eyebrow">TRACK YOUR GROWTH</span>
            <h1>Performance Analytics</h1>
            <p>
              Summary KPIs and module breakdowns reflect your cumulative history. The
              selected period (<strong>{formatPeriodLabel(period)}</strong>) filters the
              daily score/activity trend charts and active days.
            </p>
          </div>

          <div className="performance-heading-controls">
            <div className="performance-period">
              <CalendarDays size={17} />
              <select
                value={period}
                onChange={(event) => handlePeriodChange(event.target.value)}
                aria-label="Select performance period"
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
              className="performance-refresh-btn"
              onClick={retryFetch}
              disabled={loading}
              aria-label="Refresh performance analytics"
              title="Refresh analytics"
            >
              <RefreshCw size={15} className={loading ? "performance-spin" : ""} />
            </button>
          </div>
        </section>

        {error && (
          <div className="performance-alert performance-alert-error" role="alert">
            <AlertCircle size={18} />
            <div className="performance-alert-text">
              <strong>Failed to load performance analytics</strong>
              <p>{error}</p>
            </div>
            <button
              type="button"
              className="performance-retry-btn"
              onClick={retryFetch}
            >
              Retry
            </button>
          </div>
        )}

        {loading && !activeOverview ? (
          <div className="performance-state-box" role="status">
            <Loader2 size={22} className="performance-spin" />
            <span>Loading your performance analytics...</span>
          </div>
        ) : error && !activeOverview ? (
          <div
            className="performance-state-box"
            role="region"
            aria-label="Performance analytics unavailable"
          >
            <p>Performance analytics are currently unavailable. Use Retry above.</p>
          </div>
        ) : (
          <>
            <section className="performance-stats" aria-label="Performance KPIs">
              {kpiCards.map((item) => {
                const Icon = KPI_ICONS[item.key] || Activity;

                return (
                  <article className="performance-stat-card" key={item.key}>
                    <div className={`performance-stat-icon ${item.color}`}>
                      <Icon size={21} />
                    </div>
                    <p>{item.title}</p>
                    <h2>{item.value}</h2>
                    <span>{item.subtitle}</span>
                  </article>
                );
              })}
            </section>

            <section
              className="performance-snapshots-grid"
              aria-label="Module performance summaries"
            >
              {moduleSnapshots.map((snapshot) => {
                const meta = getModuleIconMeta(snapshot.key);
                const Icon = meta.icon;

                return (
                  <button
                    type="button"
                    className="performance-snapshot-card"
                    key={snapshot.key}
                    onClick={() => navigate(snapshot.route)}
                  >
                    <div className="performance-snapshot-top">
                      <div className={`performance-stat-icon ${snapshot.color}`}>
                        <Icon size={18} />
                      </div>
                      <ArrowUpRight size={16} className="performance-snapshot-arrow" />
                    </div>
                    <strong>{snapshot.title}</strong>
                    <div className="performance-snapshot-metric">
                      <span>{snapshot.primaryLabel}</span>
                      <b>{snapshot.primaryValue}</b>
                    </div>
                    <small>{snapshot.secondary}</small>
                  </button>
                );
              })}
            </section>

            <section className="performance-chart-grid">
              <article className="performance-panel performance-main-chart">
                <div className="performance-panel-heading">
                  <div>
                    <h3>Daily Average Score Trend</h3>
                    <p>
                      Average score across scored assessments (aptitude, mock interviews,
                      ATS analyses); unscored days stay unplotted
                    </p>
                  </div>
                  <span className="performance-chart-label">
                    {formatPeriodLabel(period)}
                  </span>
                </div>

                {loading && !periodAlignedOverview ? (
                  <div className="performance-chart-empty" role="status">
                    <Loader2 size={20} className="performance-spin" />
                    <span>Loading {formatPeriodLabel(period)} score trend...</span>
                  </div>
                ) : !hasScoredDays ? (
                  <div className="performance-chart-empty">
                    <p>
                      No scored assessments recorded during{" "}
                      {formatPeriodLabel(period).toLowerCase()}. Complete an aptitude test,
                      mock interview, or ATS resume check to track score trends.
                    </p>
                  </div>
                ) : (
                  <div
                    className="performance-chart"
                    role="img"
                    aria-label={`Daily average score trend chart for ${formatPeriodLabel(period)}`}
                  >
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <AreaChart
                        data={scoreSeries}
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
                            <stop offset="0%" stopColor="#7957ed" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#7957ed" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="var(--prepai-chart-grid)"
                        />

                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          minTickGap={24}
                          interval="preserveStartEnd"
                          tick={{ fill: "var(--prepai-chart-tick)", fontSize: 11 }}
                          dy={10}
                        />

                        <YAxis
                          domain={[0, 100]}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "var(--prepai-chart-tick)", fontSize: 11 }}
                        />

                        <Tooltip content={<ScoreTrendTooltip />} />

                        <Area
                          type="monotone"
                          dataKey="averageScore"
                          connectNulls={false}
                          stroke="#7957ed"
                          strokeWidth={3}
                          fill="url(#performanceGradient)"
                          dot={{ r: 4, fill: "#7957ed" }}
                          activeDot={{ r: 6 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="performance-chart-footer">
                  <span>
                    <i className="performance-legend-dot" />
                    Daily assessment average (null gaps preserved)
                  </span>
                  <strong>
                    {periodAlignedOverview
                      ? `${periodAlignedOverview.periodStartDate} to ${periodAlignedOverview.periodEndDate}`
                      : formatPeriodLabel(period)}
                  </strong>
                </div>
              </article>

              <article className="performance-panel module-progress-panel">
                <div className="performance-panel-heading">
                  <div>
                    <h3>Module-wise Progress</h3>
                    <p>Cumulative comparison across preparation modules</p>
                  </div>
                </div>

                <div className="module-progress-list">
                  {moduleSeries.length === 0 ? (
                    <p className="performance-muted-text">
                      No module metrics available yet.
                    </p>
                  ) : (
                    moduleSeries.map((module) => (
                      <div
                        className="module-progress-item"
                        key={module.moduleKey || module.label}
                      >
                        <div className="module-progress-info">
                          <span>{module.label}</span>
                          <strong>
                            {module.hasScore ? formatPercentage(module.score) : "—"}
                          </strong>
                        </div>

                        <div className="module-progress-track">
                          <div
                            className="module-progress-fill"
                            style={{
                              width: `${module.hasScore ? module.score : 0}%`,
                              backgroundColor:
                                MODULE_COLORS[module.moduleKey] || "#8057ee",
                            }}
                          />
                        </div>

                        <small className="module-progress-basis">
                          {module.metricBasis}
                        </small>
                      </div>
                    ))
                  )}
                </div>

                <div className="module-progress-note">
                  <TrendingUp size={17} />
                  <span>
                    {overallSummary.scoredModulesCount > 0
                      ? `Overall score (${formatOutOf100(
                          overallSummary.overallScore
                        )}) averages ${overallSummary.scoredModulesCount} of ${
                          overallSummary.totalModules
                        } scored modules.`
                      : "Complete any scored module to establish your cumulative baseline."}
                  </span>
                </div>
              </article>
            </section>

            <section className="performance-lower-grid">
              <article className="performance-panel practice-chart-panel">
                <div className="performance-panel-heading">
                  <div>
                    <h3>Daily Activity Breakdown</h3>
                    <p>
                      Completed submissions, tests, interviews, and resume events per day
                    </p>
                  </div>
                  <span className="performance-chart-label">
                    {loading ? "Updating..." : `${periodEventsTotal} Events`}
                  </span>
                </div>

                {loading && !periodAlignedOverview ? (
                  <div className="performance-chart-empty" role="status">
                    <Loader2 size={20} className="performance-spin" />
                    <span>Loading daily activity counts...</span>
                  </div>
                ) : !hasAnyActivity ? (
                  <div className="performance-chart-empty">
                    <p>
                      No completed activity recorded yet. Your daily activity counts across
                      all modules will appear here.
                    </p>
                  </div>
                ) : activitySeries.length === 0 ? (
                  <div className="performance-chart-empty">
                    <p>No activity buckets returned for this period.</p>
                  </div>
                ) : (
                  <div
                    className="performance-chart practice-bar-chart"
                    role="img"
                    aria-label={`Daily activity breakdown chart across modules for ${formatPeriodLabel(period)}`}
                  >
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <BarChart
                        data={activitySeries}
                        margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="var(--prepai-chart-grid)"
                        />

                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          minTickGap={22}
                          interval="preserveStartEnd"
                          tick={{ fill: "var(--prepai-chart-tick)", fontSize: 11 }}
                        />

                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "var(--prepai-chart-tick)", fontSize: 11 }}
                        />

                        <Tooltip content={<ActivityCountTooltip />} />

                        <Bar
                          dataKey="codingSubmissions"
                          stackId="events"
                          fill="#4d91f5"
                          name="Coding"
                        />
                        <Bar
                          dataKey="aptitudeTests"
                          stackId="events"
                          fill="#22b58a"
                          name="Aptitude"
                        />
                        <Bar
                          dataKey="mockInterviews"
                          stackId="events"
                          fill="#f4a044"
                          name="Mock Interviews"
                        />
                        <Bar
                          dataKey="resumeEvents"
                          stackId="events"
                          fill="#8057ee"
                          radius={[4, 4, 0, 0]}
                          name="Resume"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </article>

              <article className="performance-panel strengths-panel">
                <div className="performance-panel-heading">
                  <div>
                    <h3>Recommended Next Steps</h3>
                    <p>
                      Deterministic recommendations derived from your current PrepAI gaps
                    </p>
                  </div>
                  <Compass size={21} color="#8057ee" />
                </div>

                {recommendations.length === 0 ? (
                  <div className="performance-inline-empty">
                    <p>
                      All tracked PrepAI areas show active progress. Keep practicing to
                      maintain consistency!
                    </p>
                  </div>
                ) : (
                  <div className="performance-recommendation-list">
                    {recommendations.map((rec) => {
                      const meta = getModuleIconMeta(rec.module);
                      const Icon = meta.icon;

                      return (
                        <button
                          type="button"
                          className="performance-recommendation-btn"
                          key={rec.key}
                          onClick={() => navigate(rec.route || "/dashboard")}
                        >
                          <div className={`strength-icon ${meta.color}`}>
                            <Icon size={18} />
                          </div>
                          <div className="performance-rec-body">
                            <div className="performance-rec-title-row">
                              <strong>{rec.title}</strong>
                              <span
                                className={`performance-priority-tag ${String(
                                  rec.priority || "MEDIUM"
                                ).toLowerCase()}`}
                              >
                                {rec.priority || "NEXT"}
                              </span>
                            </div>
                            <p>{rec.description}</p>
                          </div>
                          <ArrowUpRight size={16} className="performance-rec-arrow" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </article>
            </section>

            <section className="performance-breakdowns-grid">
              <article
                className="performance-panel"
                aria-label="Coding difficulty and category breakdown"
              >
                <div className="performance-panel-heading">
                  <div>
                    <h3>Coding Difficulty & Topic Breakdown</h3>
                    <p>
                      Distinct attempted and solved problems across the coding catalog
                    </p>
                  </div>
                  <button
                    type="button"
                    className="performance-link-btn"
                    onClick={() => navigate("/coding")}
                  >
                    Open Coding
                  </button>
                </div>

                {codingDifficultySeries.length === 0 ? (
                  <div className="performance-inline-empty">
                    <p>Coding catalog breakdown is currently unavailable.</p>
                  </div>
                ) : (
                  <>
                    <div
                      className="performance-subchart"
                      role="img"
                      aria-label="Coding problems attempted and solved by difficulty level"
                    >
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <BarChart
                          data={codingDifficultySeries}
                          margin={{ top: 12, right: 10, left: -18, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="var(--prepai-chart-grid)"
                          />
                          <XAxis
                            dataKey="label"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "var(--prepai-chart-tick)", fontSize: 11 }}
                          />
                          <YAxis
                            allowDecimals={false}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "var(--prepai-chart-tick)", fontSize: 11 }}
                          />
                          <Tooltip content={<CodingBreakdownTooltip />} />
                          <Bar
                            dataKey="attemptedQuestions"
                            fill="#9dbcf8"
                            radius={[4, 4, 0, 0]}
                            name="Attempted"
                          />
                          <Bar
                            dataKey="solvedQuestions"
                            fill="#4d91f5"
                            radius={[4, 4, 0, 0]}
                            name="Solved"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {codingCategorySeries.length > 0 && (
                      <div className="performance-topic-list">
                        {codingCategorySeries.map((cat) => (
                          <div className="performance-topic-row" key={cat.label}>
                            <span>{cat.label}</span>
                            <strong>
                              {cat.solvedQuestions}/{cat.totalAvailable} solved
                            </strong>
                            <small>{cat.attemptedQuestions} attempted</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </article>

              <article
                className="performance-panel"
                aria-label="Aptitude category performance"
              >
                <div className="performance-panel-heading">
                  <div>
                    <h3>Aptitude Category Performance</h3>
                    <p>Completed test averages and personal bests by category</p>
                  </div>
                  <button
                    type="button"
                    className="performance-link-btn"
                    onClick={() => navigate("/aptitude")}
                  >
                    Open Aptitude
                  </button>
                </div>

                {aptitudeCategorySeries.length === 0 ? (
                  <div className="performance-inline-empty">
                    <p>No aptitude categories found.</p>
                  </div>
                ) : (
                  <div className="performance-aptitude-list">
                    {aptitudeCategorySeries.map((cat) => (
                      <div className="performance-aptitude-item" key={cat.category}>
                        <div className="module-progress-info">
                          <span>{cat.category}</span>
                          <strong>
                            {cat.hasAttempts ? formatPercentage(cat.averageScore) : "—"}
                          </strong>
                        </div>
                        <div className="module-progress-track">
                          <div
                            className="module-progress-fill"
                            style={{
                              width: `${cat.hasAttempts ? cat.averageScore ?? 0 : 0}%`,
                              backgroundColor: "#22b58a",
                            }}
                          />
                        </div>
                        <small className="module-progress-basis">
                          {cat.hasAttempts
                            ? `${cat.completedAttempts} completed · Best ${formatPercentage(
                                cat.bestScore
                              )}`
                            : "No completed tests yet"}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </section>

            <section className="performance-panel activity-panel">
              <div className="performance-panel-heading">
                <div>
                  <h3>Recent Activities</h3>
                  <p>Your latest completed PrepAI events across all modules</p>
                </div>
                <span className="performance-activity-count">
                  {recentActivity.length}{" "}
                  {recentActivity.length === 1 ? "Activity" : "Activities"}
                </span>
              </div>

              {recentActivity.length === 0 ? (
                <div className="performance-inline-empty">
                  <p>
                    No activity recorded yet. Start a coding challenge, aptitude test,
                    mock interview, or resume analysis to build your activity log.
                  </p>
                </div>
              ) : (
                <div className="performance-activity-list">
                  {recentActivity.map((activity, index) => {
                    const meta = getModuleIconMeta(activity.module);
                    const Icon = meta.icon;

                    return (
                      <button
                        type="button"
                        className="performance-activity performance-activity-btn"
                        key={`${activity.module}-${activity.timestamp}-${index}`}
                        onClick={() => navigate(activity.route || "/performance")}
                      >
                        <div className={`activity-icon ${meta.color}`}>
                          <Icon size={19} />
                        </div>

                        <div className="activity-details">
                          <strong>{activity.title}</strong>
                          <p>
                            {formatModuleLabel(activity.module)} · {activity.subtitle}
                          </p>
                        </div>

                        <span className="performance-activity-result">
                          {formatActivityStatus(activity.statusOrScore)}
                        </span>

                        <span className="activity-time">
                          {formatActivityTimestamp(activity.timestamp)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="performance-methodology-card" role="note">
              <div className="performance-note-icon">
                <Info size={20} />
              </div>
              <div>
                <strong>How these metrics are calculated</strong>
                <p>
                  {overallSummary.formulaDescription ||
                    "Overall performance averages modules where you have scored data."}
                </p>
                {overallSummary.disclaimer && (
                  <p className="performance-disclaimer-copy">
                    {overallSummary.disclaimer}
                  </p>
                )}
                {methodologyNotes.length > 0 && (
                  <ul className="performance-methodology-list">
                    {methodologyNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function Performance() {
  const { user, userLoading } = useAuth();
  const key = user?.userId != null ? String(user.userId) : userLoading ? "loading" : "guest";
  return <PerformanceWorkspace key={key} />;
}

export default Performance;
