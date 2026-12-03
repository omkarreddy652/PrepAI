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

const localStorageMock = createStorageMock();
const sessionStorageMock = createStorageMock();
globalThis.localStorage = localStorageMock;
globalThis.sessionStorage = sessionStorageMock;

const {
  default: apiClient,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  getStoredToken,
  saveAuthSession,
} = await import("../api/client.js");
const {
  REGISTRATION_SUCCESS_MESSAGE,
  submitManualLogin,
  submitRegistrationOnly,
  validateLoginForm,
  validateRegistrationForm,
} = await import("./authFlow.js");

const originalAdapter = apiClient.defaults.adapter;

describe("registration and manual login flow", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
    apiClient.defaults.adapter = originalAdapter;
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("validates registration and login forms accurately", () => {
    const missing = validateRegistrationForm({
      name: "",
      email: "bad-email",
      password: "123",
      confirmPassword: "456",
      termsAccepted: false,
    });
    assert.ok(missing.errors.name);
    assert.ok(missing.errors.email);
    assert.ok(missing.errors.password);
    assert.ok(missing.errors.confirmPassword);
    assert.ok(missing.errors.terms);

    const validReg = validateRegistrationForm({
      name: "  Alice Candidate ",
      email: "  Alice@Example.com ",
      password: "Password123",
      confirmPassword: "Password123",
      termsAccepted: true,
    });
    assert.deepEqual(validReg, {
      errors: {},
      trimmedName: "Alice Candidate",
      normalizedEmail: "alice@example.com",
    });

    const invalidLogin = validateLoginForm({ email: "", password: "" });
    assert.ok(invalidLogin.errors.email);
    assert.ok(invalidLogin.errors.password);
  });

  it("registers via POST /api/users/register WITHOUT calling login or storing any JWT or user session", async () => {
    const calls = [];
    apiClient.defaults.adapter = async (config) => {
      calls.push({ method: config.method, url: config.url, data: config.data });
      if (config.method === "post" && config.url === "/users/register") {
        return {
          status: 201,
          data: "User registered successfully with ID: 101",
          headers: {},
          config,
        };
      }
      throw new Error(`Unexpected request during registration: ${config.method} ${config.url}`);
    };

    const result = await submitRegistrationOnly({
      name: "Alice Candidate",
      email: "alice@example.com",
      password: "Password123",
    });

    assert.deepEqual(result, {
      ok: true,
      registeredEmail: "alice@example.com",
      message: REGISTRATION_SUCCESS_MESSAGE,
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "/users/register");
    assert.equal(calls.some((c) => c.url.includes("/auth/login")), false);
    assert.equal(localStorageMock.getItem(TOKEN_STORAGE_KEY), null);
    assert.equal(localStorageMock.getItem(USER_STORAGE_KEY), null);
    assert.equal(getStoredToken(), null);
    assert.equal(sessionStorageMock.length, 0);
  });

  it("returns backend error on registration failure without marking success or calling login", async () => {
    const calls = [];
    apiClient.defaults.adapter = async (config) => {
      calls.push(config.url);
      throw {
        response: {
          status: 409,
          data: "Email already registered",
        },
      };
    };

    const result = await submitRegistrationOnly({
      name: "Existing User",
      email: "existing@example.com",
      password: "Password123",
    });

    assert.equal(result.ok, false);
    assert.equal(result.message, "Email already registered");
    assert.deepEqual(calls, ["/users/register"]);
    assert.equal(localStorageMock.getItem(TOKEN_STORAGE_KEY), null);
  });

  it("authenticates only when manual login succeeds and rejects invalid credentials", async () => {
    apiClient.defaults.adapter = async (config) => {
      assert.equal(config.url, "/auth/login");
      const parsed =
        typeof config.data === "string" ? JSON.parse(config.data) : config.data;
      if (parsed?.password !== "CorrectPass123") {
        const err = new Error("Request failed with status code 401");
        err.response = {
          status: 401,
          data: "Invalid email or password",
          headers: {},
          config,
        };
        err.config = config;
        throw err;
      }
      return {
        status: 200,
        data: {
          message: "Login successful",
          token: "jwt-token-value",
          userId: 101,
          name: "Alice Candidate",
          email: "alice@example.com",
          role: "student",
        },
        headers: {},
        config,
      };
    };

    let completed = false;
    const invalidAttempt = await submitManualLogin({
      email: "alice@example.com",
      password: "WrongPassword",
      completeLoginFn: async () => {
        completed = true;
      },
    });
    assert.deepEqual(invalidAttempt, {
      ok: false,
      message: "Invalid email or password",
    });
    assert.equal(completed, false);
    assert.equal(localStorageMock.getItem(TOKEN_STORAGE_KEY), null);

    const validAttempt = await submitManualLogin({
      email: "alice@example.com",
      password: "CorrectPass123",
      completeLoginFn: async (session) => {
        completed = true;
        saveAuthSession(session);
      },
    });
    assert.deepEqual(validAttempt, { ok: true });
    assert.equal(completed, true);
    assert.equal(localStorageMock.getItem(TOKEN_STORAGE_KEY), "jwt-token-value");
  });
});
