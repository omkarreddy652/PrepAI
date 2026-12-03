import apiClient, { normalizeApiError } from "./client.js";

export { normalizeApiError };

export const SUPPORTED_ANALYTICS_PERIODS = ["week", "month", "quarter", "all"];
export const DEFAULT_ANALYTICS_PERIOD = "month";

/**
 * Validates and normalizes the requested analytics period before issuing any request.
 * Defaults to "month" when no period is provided and rejects unsupported values.
 */
export function normalizeAnalyticsPeriod(period) {
  if (period === undefined || period === null || String(period).trim() === "") {
    return DEFAULT_ANALYTICS_PERIOD;
  }

  const normalized = String(period).trim().toLowerCase();
  if (!SUPPORTED_ANALYTICS_PERIODS.includes(normalized)) {
    throw new Error(
      `Unsupported analytics period "${String(period).trim()}". Allowed values are: ${SUPPORTED_ANALYTICS_PERIODS.join(", ")}.`
    );
  }

  return normalized;
}

/**
 * Fetches the consolidated read-only analytics overview for the authenticated student.
 * GET /api/analytics/overview?period=week|month|quarter|all
 */
export async function getAnalyticsOverview(period = DEFAULT_ANALYTICS_PERIOD) {
  const normalizedPeriod = normalizeAnalyticsPeriod(period);
  const response = await apiClient.get("/analytics/overview", {
    params: { period: normalizedPeriod },
  });
  return response.data;
}
