import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

function createStorageMock() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
  };
}

function createJwtWithExp(expSeconds) {
  const encodeBase64Url = (obj) =>
    globalThis
      .btoa(JSON.stringify(obj))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

  const header = encodeBase64Url({ alg: "HS256", typ: "JWT" });
  const payload = encodeBase64Url({ sub: "student@example.com", exp: expSeconds });
  return `${header}.${payload}.signature`;
}

const localStorageMock = createStorageMock();
const sessionStorageMock = createStorageMock();
globalThis.localStorage = localStorageMock;
globalThis.sessionStorage = sessionStorageMock;

const { default: apiClient, TOKEN_STORAGE_KEY } = await import("./client.js");
const {
  SUPPORTED_ANALYTICS_PERIODS,
  DEFAULT_ANALYTICS_PERIOD,
  normalizeAnalyticsPeriod,
  getAnalyticsOverview,
  normalizeApiError,
} = await import("./analyticsApi.js");

const originalAdapter = apiClient.defaults.adapter;

describe("analyticsApi contracts and error handling", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
    apiClient.defaults.adapter = originalAdapter;
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("validates period values and defaults to month before sending requests", () => {
    assert.equal(DEFAULT_ANALYTICS_PERIOD, "month");
    assert.deepEqual(SUPPORTED_ANALYTICS_PERIODS, ["week", "month", "quarter", "all"]);

    assert.equal(normalizeAnalyticsPeriod(), "month");
    assert.equal(normalizeAnalyticsPeriod(null), "month");
    assert.equal(normalizeAnalyticsPeriod("   "), "month");
    assert.equal(normalizeAnalyticsPeriod(" WEEK "), "week");
    assert.equal(normalizeAnalyticsPeriod("Month"), "month");
    assert.equal(normalizeAnalyticsPeriod("quarter"), "quarter");
    assert.equal(normalizeAnalyticsPeriod("ALL"), "all");

    assert.throws(() => normalizeAnalyticsPeriod("year"), /Unsupported analytics period/);
    assert.throws(() => normalizeAnalyticsPeriod("30d"), /Unsupported analytics period/);
  });

  it("rejects invalid periods without calling shared apiClient", async () => {
    let called = false;
    apiClient.defaults.adapter = async () => {
      called = true;
      return { status: 200, data: {}, headers: {}, config: {} };
    };

    await assert.rejects(() => getAnalyticsOverview("invalid"), /Unsupported analytics period/);
    assert.equal(called, false);
  });

  it("calls GET /api/analytics/overview via shared apiClient for all supported periods", async () => {
    const token = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    localStorageMock.setItem(TOKEN_STORAGE_KEY, token);

    const requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push({
        method: config.method,
        baseURL: config.baseURL,
        url: config.url,
        params: config.params,
        auth: config.headers?.Authorization,
      });
      return {
        status: 200,
        data: {
          period: config.params.period,
          overall: { overallScore: 79.92, scoredModulesCount: 4, totalModules: 4 },
        },
        headers: {},
        config,
      };
    };

    const defaultRes = await getAnalyticsOverview();
    assert.equal(defaultRes.period, "month");
    assert.equal(defaultRes.overall.overallScore, 79.92);

    for (const period of SUPPORTED_ANALYTICS_PERIODS) {
      const res = await getAnalyticsOverview(period);
      assert.equal(res.period, period);
    }

    assert.equal(requests.length, 5);
    assert.deepEqual(
      requests.map((r) => ({
        method: r.method,
        baseURL: r.baseURL,
        url: r.url,
        period: r.params.period,
        auth: r.auth,
      })),
      [
        { method: "get", baseURL: "/api", url: "/analytics/overview", period: "month", auth: `Bearer ${token}` },
        { method: "get", baseURL: "/api", url: "/analytics/overview", period: "week", auth: `Bearer ${token}` },
        { method: "get", baseURL: "/api", url: "/analytics/overview", period: "month", auth: `Bearer ${token}` },
        { method: "get", baseURL: "/api", url: "/analytics/overview", period: "quarter", auth: `Bearer ${token}` },
        { method: "get", baseURL: "/api", url: "/analytics/overview", period: "all", auth: `Bearer ${token}` },
      ]
    );
  });

  it("preserves backend error responses instead of falling back to demo metrics", async () => {
    apiClient.defaults.adapter = async () => {
      throw {
        response: {
          status: 500,
          data: { message: "Analytics query timed out." },
        },
      };
    };

    let caught = null;
    try {
      await getAnalyticsOverview("week");
    } catch (error) {
      caught = error;
    }

    assert.ok(caught);
    assert.deepEqual(normalizeApiError(caught), {
      status: 500,
      message: "Analytics query timed out.",
      fieldErrors: null,
    });
  });
});
