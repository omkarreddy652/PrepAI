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

let assignedUrl = null;
const localStorageMock = createStorageMock();
const sessionStorageMock = createStorageMock();

globalThis.localStorage = localStorageMock;
globalThis.sessionStorage = sessionStorageMock;
globalThis.window = {
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
  location: {
    pathname: "/aptitude",
    href: "http://localhost:5173/aptitude",
    assign: (url) => {
      assignedUrl = url;
    },
  },
  dispatchEvent: () => true,
};

const {
  default: apiClient,
  APTITUDE_ATTEMPT_STORAGE_PREFIX,
  APTITUDE_SESSION_PREFIX,
  buildAptitudeAttemptStorageKey,
  clearAptitudeSessionStorage,
  clearMockInterviewSessionStorage,
  getStoredToken,
  saveAuthSession,
} = await import("./client.js");

const {
  getAptitudeAttempt,
  getAptitudeResults,
  getAptitudeTestById,
  getAptitudeTestQuestions,
  getAptitudeTests,
  getAptitudeTestsByCategory,
  startAptitudeAttempt,
  submitAptitudeAttempt,
} = await import("./aptitudeApi.js");

describe("aptitudeApi and session cleanup", () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    assignedUrl = null;
    localStorageMock.clear();
    sessionStorageMock.clear();
    const validToken = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    saveAuthSession({
      token: validToken,
      userId: 7,
      name: "Student",
      email: "student@example.com",
      role: "student",
    });
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("calls all 8 aptitude endpoints with expected methods, paths, params, payloads, and Bearer token", async () => {
    const captured = [];

    apiClient.defaults.adapter = async (config) => {
      captured.push({
        method: (config.method || "get").toUpperCase(),
        url: config.url,
        params: config.params,
        data: config.data ? JSON.parse(config.data) : undefined,
        authorization: config.headers?.Authorization ?? config.headers?.get?.("Authorization"),
      });

      const responseData =
        config.url === "/aptitude/tests" ||
        config.url.startsWith("/aptitude/tests/category/") ||
        config.url.endsWith("/questions") ||
        config.url === "/aptitude/results"
          ? [{ ok: true }]
          : { ok: true };

      return {
        data: responseData,
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    const tests = await getAptitudeTests();
    assert.deepEqual(tests, [{ ok: true }]);

    const testDetail = await getAptitudeTestById(42);
    assert.deepEqual(testDetail, { ok: true });

    const byCategory = await getAptitudeTestsByCategory("Quantitative Aptitude");
    assert.deepEqual(byCategory, [{ ok: true }]);

    const allQuestions = await getAptitudeTestQuestions(42);
    assert.deepEqual(allQuestions, [{ ok: true }]);

    const mediumQuestions = await getAptitudeTestQuestions(42, "Medium");
    assert.deepEqual(mediumQuestions, [{ ok: true }]);

    const started = await startAptitudeAttempt(42);
    assert.deepEqual(started, { ok: true });

    const attemptState = await getAptitudeAttempt("att-123/part");
    assert.deepEqual(attemptState, { ok: true });

    const submitted = await submitAptitudeAttempt(
      "att-123/part",
      { 101: "b", 102: " c ", 103: "", 104: null },
      false
    );
    assert.deepEqual(submitted, { ok: true });

    const timedOutSubmit = await submitAptitudeAttempt("att-999", {}, true);
    assert.deepEqual(timedOutSubmit, { ok: true });

    const results = await getAptitudeResults();
    assert.deepEqual(results, [{ ok: true }]);

    assert.equal(captured.length, 10);
    for (const req of captured) {
      assert.match(req.authorization, /^Bearer /);
    }

    assert.equal(captured[0].method, "GET");
    assert.equal(captured[0].url, "/aptitude/tests");

    assert.equal(captured[1].method, "GET");
    assert.equal(captured[1].url, "/aptitude/tests/42");

    assert.equal(captured[2].method, "GET");
    assert.equal(captured[2].url, "/aptitude/tests/category/Quantitative%20Aptitude");

    assert.equal(captured[3].method, "GET");
    assert.equal(captured[3].url, "/aptitude/tests/42/questions");
    assert.equal(captured[3].params, undefined);

    assert.equal(captured[4].method, "GET");
    assert.equal(captured[4].url, "/aptitude/tests/42/questions");
    assert.deepEqual(captured[4].params, { difficulty: "Medium" });

    assert.equal(captured[5].method, "POST");
    assert.equal(captured[5].url, "/aptitude/tests/42/attempts");

    assert.equal(captured[6].method, "GET");
    assert.equal(captured[6].url, "/aptitude/attempts/att-123%2Fpart");

    assert.equal(captured[7].method, "POST");
    assert.equal(captured[7].url, "/aptitude/attempts/att-123%2Fpart/submit");
    assert.deepEqual(captured[7].data, {
      answers: { 101: "B", 102: "C" },
      timedOut: false,
    });
    assert.equal("score" in captured[7].data, false);
    assert.equal("userId" in captured[7].data, false);

    assert.equal(captured[8].method, "POST");
    assert.equal(captured[8].url, "/aptitude/attempts/att-999/submit");
    assert.deepEqual(captured[8].data, {
      answers: {},
      timedOut: true,
    });

    assert.equal(captured[9].method, "GET");
    assert.equal(captured[9].url, "/aptitude/results");
  });

  it("clears only aptitude sessionStorage keys while preserving unrelated and mock keys", () => {
    assert.equal(APTITUDE_SESSION_PREFIX, "prepai_aptitude_");
    assert.equal(APTITUDE_ATTEMPT_STORAGE_PREFIX, "prepai_aptitude_attempt_");
    assert.equal(buildAptitudeAttemptStorageKey(7), "prepai_aptitude_attempt_7");
    assert.equal(buildAptitudeAttemptStorageKey(null), "prepai_aptitude_attempt_anonymous");

    sessionStorageMock.setItem(buildAptitudeAttemptStorageKey(7), "{\"attemptId\":\"a1\"}");
    sessionStorageMock.setItem("prepai_aptitude_draft_42", "{}");
    sessionStorageMock.setItem("prepai_mock_draft_9", "{}");
    sessionStorageMock.setItem("prepai_mock_pos_9", "2");
    sessionStorageMock.setItem("unrelated_session_key", "keep-me");

    clearAptitudeSessionStorage();

    assert.equal(sessionStorageMock.getItem(buildAptitudeAttemptStorageKey(7)), null);
    assert.equal(sessionStorageMock.getItem("prepai_aptitude_draft_42"), null);
    assert.equal(sessionStorageMock.getItem("prepai_mock_draft_9"), "{}");
    assert.equal(sessionStorageMock.getItem("prepai_mock_pos_9"), "2");
    assert.equal(sessionStorageMock.getItem("unrelated_session_key"), "keep-me");

    clearMockInterviewSessionStorage();
    assert.equal(sessionStorageMock.getItem("prepai_mock_draft_9"), null);
    assert.equal(sessionStorageMock.getItem("prepai_mock_pos_9"), null);
    assert.equal(sessionStorageMock.getItem("unrelated_session_key"), "keep-me");
  });

  it("clears aptitude and mock sessionStorage on expired JWT and 401 responses", async () => {
    const expiredToken = createJwtWithExp(Math.floor(Date.now() / 1000) - 60);
    saveAuthSession({
      token: expiredToken,
      userId: 7,
      name: "Student",
      email: "student@example.com",
      role: "student",
    });
    sessionStorageMock.setItem(buildAptitudeAttemptStorageKey(7), "expired-attempt");
    sessionStorageMock.setItem("prepai_mock_draft_1", "draft");
    sessionStorageMock.setItem("unrelated_session_key", "keep-me");

    assert.equal(getStoredToken(), null);
    assert.equal(sessionStorageMock.getItem(buildAptitudeAttemptStorageKey(7)), null);
    assert.equal(sessionStorageMock.getItem("prepai_mock_draft_1"), null);
    assert.equal(sessionStorageMock.getItem("unrelated_session_key"), "keep-me");

    const validToken = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    saveAuthSession({
      token: validToken,
      userId: 7,
      name: "Student",
      email: "student@example.com",
      role: "student",
    });
    sessionStorageMock.setItem(buildAptitudeAttemptStorageKey(7), "active-attempt");
    sessionStorageMock.setItem("prepai_mock_pos_1", "1");

    apiClient.defaults.adapter = async (config) => {
      const error = new Error("Unauthorized");
      error.response = {
        status: 401,
        data: { message: "Token expired" },
        headers: {},
        config,
      };
      error.config = config;
      throw error;
    };

    await assert.rejects(() => getAptitudeTests(), /Unauthorized/);
    assert.equal(sessionStorageMock.getItem(buildAptitudeAttemptStorageKey(7)), null);
    assert.equal(sessionStorageMock.getItem("prepai_mock_pos_1"), null);
    assert.equal(sessionStorageMock.getItem("unrelated_session_key"), "keep-me");
    assert.equal(assignedUrl, "/login");
  });
});
