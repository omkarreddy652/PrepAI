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
  buildAcademicProfilePayload,
  changeUserPassword,
  getAcademicProfile,
  saveAcademicProfile,
  updateUserName,
} = await import("./profileApi.js");

const originalAdapter = apiClient.defaults.adapter;

describe("profileApi contracts and error handling", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
    apiClient.defaults.adapter = originalAdapter;
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("loads existing academic profile from GET /api/profile", async () => {
    const token = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    localStorageMock.setItem(TOKEN_STORAGE_KEY, token);

    const requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        status: 200,
        data: {
          profileId: 12,
          college: "NIT Trichy",
          phone: "+919876543210",
          degree: "B.Tech",
          branch: "CSE",
          graduationYear: 2026,
          skills: "Java, Spring Boot",
        },
        headers: {},
        config,
      };
    };

    const result = await getAcademicProfile();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "get");
    assert.equal(requests[0].url, "/profile");
    assert.equal(result.exists, true);
    assert.deepEqual(result.profile, {
      profileId: 12,
      college: "NIT Trichy",
      phone: "+919876543210",
      degree: "B.Tech",
      branch: "CSE",
      graduationYear: "2026",
      skills: "Java, Spring Boot",
    });
  });

  it("treats 404 from GET /api/profile as an uncreated new profile without failing", async () => {
    apiClient.defaults.adapter = async (config) => {
      const err = new Error("Not found");
      err.response = {
        status: 404,
        data: "Student profile not found",
      };
      err.config = config;
      throw err;
    };

    const result = await getAcademicProfile();
    assert.equal(result.exists, false);
    assert.deepEqual(result.profile, {
      profileId: null,
      college: "",
      phone: "",
      degree: "",
      branch: "",
      graduationYear: "",
      skills: "",
    });
  });

  it("rethrows non-404 errors from GET /api/profile so UI can display Retry", async () => {
    apiClient.defaults.adapter = async (config) => {
      const err = new Error("Server error");
      err.response = {
        status: 500,
        data: { message: "Database temporarily unavailable" },
      };
      err.config = config;
      throw err;
    };

    await assert.rejects(() => getAcademicProfile(), /Server error/);
  });

  it("uses POST /api/profile for new profile and PUT /api/profile for existing profile", async () => {
    const calls = [];
    apiClient.defaults.adapter = async (config) => {
      calls.push({
        method: config.method,
        url: config.url,
        body: JSON.parse(config.data),
      });
      return {
        status: config.method === "post" ? 201 : 200,
        data: {
          profileId: 55,
          ...JSON.parse(config.data),
        },
        headers: {},
        config,
      };
    };

    const payload = buildAcademicProfilePayload({
      college: "  IIT Madras  ",
      phone: "   ",
      degree: " B.Tech ",
      branch: " AI & DS ",
      graduationYear: "2027",
      skills: " Python, SQL ",
    });
    assert.deepEqual(payload, {
      phone: null,
      college: "IIT Madras",
      degree: "B.Tech",
      branch: "AI & DS",
      graduationYear: 2027,
      skills: "Python, SQL",
    });

    await saveAcademicProfile(
      {
        college: "IIT Madras",
        phone: "",
        degree: "B.Tech",
        branch: "AI & DS",
        graduationYear: "2027",
        skills: "Python, SQL",
      },
      false
    );

    await saveAcademicProfile(
      {
        college: "IIT Madras",
        phone: "+919999999999",
        degree: "B.Tech",
        branch: "AI & DS",
        graduationYear: "2027",
        skills: "Python, SQL, React",
      },
      true
    );

    assert.equal(calls.length, 2);
    assert.equal(calls[0].method, "post");
    assert.equal(calls[0].url, "/profile");
    assert.equal(calls[0].body.phone, null);
    assert.equal(calls[1].method, "put");
    assert.equal(calls[1].url, "/profile");
    assert.equal(calls[1].body.phone, "+919999999999");
  });

  it("updates only name via PUT /api/users/me and calls PUT /api/auth/change-password without storing secrets", async () => {
    const calls = [];
    apiClient.defaults.adapter = async (config) => {
      calls.push({
        method: config.method,
        url: config.url,
        body: JSON.parse(config.data),
      });
      if (config.url === "/users/me") {
        return {
          status: 200,
          data: {
            userId: 7,
            name: "Renamed Student",
            email: "student@example.com",
            role: "student",
          },
          headers: {},
          config,
        };
      }
      return {
        status: 200,
        data: { message: "Password updated successfully" },
        headers: {},
        config,
      };
    };

    const updated = await updateUserName("  Renamed Student  ");
    assert.equal(updated.name, "Renamed Student");
    assert.deepEqual(calls[0], {
      method: "put",
      url: "/users/me",
      body: { name: "Renamed Student" },
    });

    const pwdRes = await changeUserPassword({
      currentPassword: "OldPassword1",
      newPassword: "NewPassword2",
    });
    assert.equal(pwdRes.message, "Password updated successfully");
    assert.deepEqual(calls[1], {
      method: "put",
      url: "/auth/change-password",
      body: {
        currentPassword: "OldPassword1",
        newPassword: "NewPassword2",
      },
    });

    assert.equal(localStorageMock.length, 0);
    assert.equal(sessionStorageMock.length, 0);
  });
});
