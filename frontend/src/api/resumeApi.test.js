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
globalThis.window = {
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
  location: {
    pathname: "/resume",
    href: "http://localhost:5173/resume",
    assign: () => {},
  },
  dispatchEvent: () => true,
};

const {
  default: apiClient,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  normalizeApiError,
  saveAuthSession,
} = await import("./client.js");

const {
  analyzeResume,
  deleteResume,
  downloadResume,
  extractDownloadFilename,
  getAnalysisHistory,
  getLatestAnalysis,
  getResumeText,
  getResumes,
  sanitizeDownloadFilename,
  uploadResume,
  validateResumeId,
} = await import("./resumeApi.js");

describe("resumeApi contracts and error handling", () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
    const validToken = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    saveAuthSession({
      token: validToken,
      userId: 12,
      name: "Resume Tester",
      email: "student@example.com",
      role: "student",
    });
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("calls all 8 endpoints using shared apiClient with Bearer token and expected payloads", async () => {
    const captured = [];

    apiClient.defaults.adapter = async (config) => {
      const contentType =
        config.headers?.getContentType?.() ??
        config.headers?.["Content-Type"] ??
        config.headers?.["content-type"];
      const authorization =
        config.headers?.Authorization ?? config.headers?.get?.("Authorization");

      captured.push({
        method: (config.method || "get").toUpperCase(),
        url: config.url,
        baseURL: config.baseURL,
        params: config.params,
        data: config.data,
        responseType: config.responseType,
        contentType,
        authorization,
      });

      if (config.url === "/resumes/upload") {
        return {
          status: 201,
          data: { resumeId: 15, fileName: "cv.pdf", uploadedAt: "2026-12-02T13:00:00" },
          headers: {},
          config,
        };
      }

      if (config.url === "/resumes" || config.url === "/resume-analysis/15/history") {
        return { status: 200, data: [{ resumeId: 15 }], headers: {}, config };
      }

      if (config.url === "/resumes/15/download") {
        const pdfBlob = new Blob(["%PDF-1.4 sample"], { type: "application/pdf" });
        return {
          status: 200,
          data: pdfBlob,
          headers: {
            "content-type": "application/pdf",
            "content-disposition":
              "attachment; filename=\"cv_final.pdf\"; filename*=UTF-8''cv_final%20v2.pdf",
          },
          config,
        };
      }

      return { status: 200, data: { resumeId: 15, ok: true }, headers: {}, config };
    };

    const file = new File(["%PDF-1.4"], "cv.pdf", { type: "application/pdf" });
    const uploaded = await uploadResume(file);
    assert.equal(uploaded.resumeId, 15);

    const list = await getResumes();
    assert.deepEqual(list, [{ resumeId: 15 }]);

    const textRes = await getResumeText(15);
    assert.equal(textRes.resumeId, 15);

    const analyzed = await analyzeResume(15, {
      role: " Java Developer ",
      jobDescription: " Looking for Java, Spring Boot, SQL ",
    });
    assert.equal(analyzed.ok, true);

    const latest = await getLatestAnalysis(15);
    assert.equal(latest.ok, true);

    const history = await getAnalysisHistory(15);
    assert.deepEqual(history, [{ resumeId: 15 }]);

    const downloaded = await downloadResume(15);
    assert.equal(downloaded.filename, "cv_final v2.pdf");
    assert.equal(downloaded.contentType, "application/pdf");
    assert.ok(downloaded.blob instanceof Blob);

    const deleted = await deleteResume(15);
    assert.equal(deleted.ok, true);

    assert.equal(captured.length, 8);
    for (const req of captured) {
      assert.equal(req.baseURL, "/api");
      assert.match(req.authorization, /^Bearer /);
    }

    // 1. Multipart upload checks
    assert.equal(captured[0].method, "POST");
    assert.equal(captured[0].url, "/resumes/upload");
    assert.ok(captured[0].data instanceof FormData);
    assert.equal(captured[0].data.get("file").name, "cv.pdf");
    assert.equal(captured[0].contentType, "multipart/form-data");
    assert.equal(captured[0].contentType.includes("boundary="), false);

    // 2. GET /resumes
    assert.equal(captured[1].method, "GET");
    assert.equal(captured[1].url, "/resumes");

    // 3. GET /resumes/15/text
    assert.equal(captured[2].method, "GET");
    assert.equal(captured[2].url, "/resumes/15/text");

    // 4. POST /resume-analysis/15/analyze uses JSON body, not query params
    assert.equal(captured[3].method, "POST");
    assert.equal(captured[3].url, "/resume-analysis/15/analyze");
    assert.equal(captured[3].params, undefined);
    assert.deepEqual(JSON.parse(captured[3].data), {
      role: "Java Developer",
      jobDescription: "Looking for Java, Spring Boot, SQL",
    });

    // 5. GET /resume-analysis/15
    assert.equal(captured[4].method, "GET");
    assert.equal(captured[4].url, "/resume-analysis/15");

    // 6. GET /resume-analysis/15/history
    assert.equal(captured[5].method, "GET");
    assert.equal(captured[5].url, "/resume-analysis/15/history");

    // 7. GET /resumes/15/download uses blob responseType
    assert.equal(captured[6].method, "GET");
    assert.equal(captured[6].url, "/resumes/15/download");
    assert.equal(captured[6].responseType, "blob");

    // 8. DELETE /resumes/15
    assert.equal(captured[7].method, "DELETE");
    assert.equal(captured[7].url, "/resumes/15");

    // Confirm no resume data was cached in localStorage/sessionStorage
    assert.equal(sessionStorageMock.length, 0);
    assert.equal(localStorageMock.length, 2);
    assert.ok(localStorageMock.getItem(TOKEN_STORAGE_KEY));
    assert.ok(localStorageMock.getItem(USER_STORAGE_KEY));
  });

  it("rejects invalid or non-positive resume IDs and missing files before issuing any HTTP requests", async () => {
    let networkCalls = 0;
    apiClient.defaults.adapter = async (config) => {
      networkCalls += 1;
      return { status: 200, data: {}, headers: {}, config };
    };

    const invalidIds = [null, undefined, "", "   ", 0, -1, 1.5, "abc", true, false, NaN];

    for (const badId of invalidIds) {
      assert.throws(() => validateResumeId(badId), /positive resume ID/i);
      await assert.rejects(() => getResumeText(badId), /positive resume ID/i);
      await assert.rejects(
        () => analyzeResume(badId, { role: "Java Developer" }),
        /positive resume ID/i
      );
      await assert.rejects(() => getLatestAnalysis(badId), /positive resume ID/i);
      await assert.rejects(() => getAnalysisHistory(badId), /positive resume ID/i);
      await assert.rejects(() => downloadResume(badId), /positive resume ID/i);
      await assert.rejects(() => deleteResume(badId), /positive resume ID/i);
    }

    await assert.rejects(() => uploadResume(null), /select a resume file/i);
    assert.equal(networkCalls, 0);
  });

  it("parses Content-Disposition filenames safely including filename*, unsafe chars, and fallbacks", () => {
    assert.equal(
      extractDownloadFilename('attachment; filename="Omkar_Resume.pdf"'),
      "Omkar_Resume.pdf"
    );
    assert.equal(
      extractDownloadFilename(
        "attachment; filename=\"fallback.pdf\"; filename*=UTF-8''My%20Resume%20%28Final%29.pdf"
      ),
      "My Resume (Final).pdf"
    );
    assert.equal(
      extractDownloadFilename('attachment; filename="..\\..\\secret<script>\r\n.pdf"'),
      "secret_script_.pdf"
    );
    assert.equal(
      extractDownloadFilename("attachment; filename*=UTF-8''%ZZinvalid; filename=\"safe_v1.pdf\""),
      "safe_v1.pdf"
    );
    assert.equal(extractDownloadFilename(""), "resume.pdf");
    assert.equal(extractDownloadFilename(null, "custom-fallback.pdf"), "custom-fallback.pdf");
    assert.equal(extractDownloadFilename("attachment; filename=\"../..\""), "resume.pdf");
    assert.equal(sanitizeDownloadFilename("dir/../../bad\u0000name;v1.pdf"), "badname_v1.pdf");
  });

  it("propagates backend error messages cleanly including JSON error blobs on download", async () => {
    apiClient.defaults.adapter = async (config) => {
      if (config.url.endsWith("/download")) {
        const error = new Error("Not Found");
        error.response = {
          status: 404,
          data: new Blob([JSON.stringify({ message: "Resume PDF is missing." })], {
            type: "application/json",
          }),
          headers: {},
          config,
        };
        error.config = config;
        throw error;
      }

      const error = new Error("Bad Request");
      error.response = {
        status: 400,
        data: { message: "Only PDF files are supported." },
        headers: {},
        config,
      };
      error.config = config;
      throw error;
    };

    await assert.rejects(
      async () => uploadResume(new File(["doc"], "cv.docx")),
      (err) => {
        const normalized = normalizeApiError(err);
        assert.equal(normalized.status, 400);
        assert.equal(normalized.message, "Only PDF files are supported.");
        return true;
      }
    );

    await assert.rejects(
      async () => downloadResume(99),
      (err) => {
        const normalized = normalizeApiError(err);
        assert.equal(normalized.status, 404);
        assert.equal(normalized.message, "Resume PDF is missing.");
        return true;
      }
    );
  });
});
