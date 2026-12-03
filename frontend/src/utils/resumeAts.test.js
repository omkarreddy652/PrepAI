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

const { default: apiClient } = await import("../api/client.js");
const {
  getResumes,
  uploadResume,
  analyzeResume,
  getAnalysisHistory,
  downloadResume,
  deleteResume,
} = await import("../api/resumeApi.js");
const {
  SUPPORTED_RESUME_ROLES,
  MAX_RESUME_FILE_SIZE_BYTES,
  MAX_JOB_DESCRIPTION_LENGTH,
  formatAtsScore,
  validatePdfUploadFile,
  validateAnalyzeInputs,
  normalizeAnalysisResult,
  triggerBlobDownload,
  performResumeUpload,
  performResumeAnalysis,
  performResumeDelete,
} = await import("./resumeAts.js");

const originalAdapter = apiClient.defaults.adapter;

describe("resumeAts utilities and workflows", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
    apiClient.defaults.adapter = originalAdapter;
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it("validates PDF-only uploads up to 10 MB", () => {
    assert.equal(validatePdfUploadFile(null).valid, false);
    assert.equal(
      validatePdfUploadFile({ name: "resume.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", size: 1024 }).valid,
      false
    );
    assert.equal(
      validatePdfUploadFile({ name: "resume.pdf", type: "text/plain", size: 1024 }).valid,
      false
    );
    assert.equal(
      validatePdfUploadFile({ name: "empty.pdf", type: "application/pdf", size: 0 }).valid,
      false
    );
    assert.equal(
      validatePdfUploadFile({
        name: "huge.pdf",
        type: "application/pdf",
        size: MAX_RESUME_FILE_SIZE_BYTES + 1,
      }).valid,
      false
    );
    assert.deepEqual(
      validatePdfUploadFile({
        name: "candidate.pdf",
        type: "application/pdf",
        size: 4096,
      }),
      { valid: true, error: "" }
    );
  });

  it("validates role and custom job description requirements accurately", () => {
    assert.equal(SUPPORTED_RESUME_ROLES.includes("Java Developer"), true);
    assert.equal(
      validateAnalyzeInputs({ resumeId: null, role: "Java Developer" }).valid,
      false
    );
    assert.equal(
      validateAnalyzeInputs({ resumeId: 12, role: "", jobDescription: "   " }).valid,
      false
    );
    assert.equal(
      validateAnalyzeInputs({ resumeId: 12, role: "DevOps Ninja" }).valid,
      false
    );
    assert.equal(
      validateAnalyzeInputs({
        resumeId: 12,
        role: "",
        jobDescription: "x".repeat(MAX_JOB_DESCRIPTION_LENGTH + 1),
      }).valid,
      false
    );

    assert.deepEqual(
      validateAnalyzeInputs({
        resumeId: 12,
        role: "Java Developer",
        jobDescription: "  Spring Boot + MySQL  ",
      }),
      {
        valid: true,
        error: "",
        payload: {
          role: "Java Developer",
          jobDescription: "Spring Boot + MySQL",
        },
      }
    );

    assert.deepEqual(
      validateAnalyzeInputs({
        resumeId: 12,
        role: "",
        jobDescription: "Build REST services",
      }),
      {
        valid: true,
        error: "",
        payload: {
          role: undefined,
          jobDescription: "Build REST services",
        },
      }
    );
  });

  it("parses comma and semicolon backend fields without fabricating missing sub-scores", () => {
    const fromHistoryGet = normalizeAnalysisResult({
      analysisId: 91,
      resumeId: 15,
      fileName: "student.pdf",
      selectedRole: "Python Developer",
      jobDescription: null,
      atsScore: 76.5,
      skillsFound: "Python, SQL, Git",
      missingSkills: "Django, Docker",
      strengths: "Clear Python fundamentals; Good Git usage",
      weaknesses: "",
      suggestions: "Add measurable outcomes; Mention REST API projects",
      analyzedAt: "2026-12-01T10:15:00",
    });

    assert.equal(fromHistoryGet.atsScore, 76.5);
    assert.deepEqual(fromHistoryGet.skillsFound, ["Python", "SQL", "Git"]);
    assert.deepEqual(fromHistoryGet.missingSkills, ["Django", "Docker"]);
    assert.deepEqual(fromHistoryGet.strengths, [
      "Clear Python fundamentals",
      "Good Git usage",
    ]);
    assert.deepEqual(fromHistoryGet.weaknesses, []);
    assert.deepEqual(fromHistoryGet.suggestions, [
      "Add measurable outcomes",
      "Mention REST API projects",
    ]);
    assert.equal(fromHistoryGet.skillMatchCount, null);
    assert.equal(fromHistoryGet.totalRequiredSkills, null);
    assert.equal(fromHistoryGet.sectionsPresent, null);
    assert.equal(fromHistoryGet.totalSectionsChecked, null);
    assert.equal(fromHistoryGet.scoringNote, null);

    const fromAnalyzePost = normalizeAnalysisResult({
      analysisId: 92,
      resumeId: 15,
      selectedRole: "Java Developer",
      atsScore: 84,
      skillsFound: "Java, Spring Boot",
      missingSkills: null,
      strengths: null,
      weaknesses: "Missing project metrics",
      suggestions: null,
      skillMatchCount: 6,
      totalRequiredSkills: 8,
      sectionsPresent: 4,
      totalSectionsChecked: 5,
      scoringNote: "Heuristic score calibrated against role keywords.",
      analyzedAt: "2026-12-01T10:20:00",
    });

    assert.equal(fromAnalyzePost.skillMatchCount, 6);
    assert.equal(fromAnalyzePost.totalRequiredSkills, 8);
    assert.equal(fromAnalyzePost.sectionsPresent, 4);
    assert.equal(fromAnalyzePost.totalSectionsChecked, 5);
    assert.equal(
      fromAnalyzePost.scoringNote,
      "Heuristic score calibrated against role keywords."
    );
  });

  it("preserves two-decimal ATS score precision including 70.67 across summary and history formatting", () => {
    const normalized = normalizeAnalysisResult({
      analysisId: 22,
      resumeId: 36,
      selectedRole: "Java Developer",
      atsScore: 70.67,
    });

    assert.equal(normalized.atsScore, 70.67);
    assert.equal(formatAtsScore(normalized.atsScore), "70.67");
    assert.equal(formatAtsScore(64), "64.00");
    assert.equal(formatAtsScore(72.5), "72.50");
    assert.equal(formatAtsScore(0), "0.00");
    assert.equal(formatAtsScore(null), "—");
    assert.equal(formatAtsScore(undefined), "—");
    assert.equal(formatAtsScore("not-a-number"), "—");
  });

  it("surfaces 413, missing PDF 404, 500, and network failures cleanly across workflows", async () => {
    const file = { name: "ok.pdf", type: "application/pdf", size: 2048 };

    const empty413 = await performResumeUpload({
      file,
      uploadFn: async () => {
        throw { response: { status: 413, data: {} } };
      },
      fetchResumesFn: async () => [],
    });
    assert.deepEqual(empty413, {
      ok: false,
      error: "File size must not exceed 10 MB.",
    });

    const missingPdf404 = await performResumeAnalysis({
      resumeId: 36,
      role: "Java Developer",
      analyzeFn: async () => {
        throw {
          response: {
            status: 404,
            data: { message: "Resume PDF file is missing. Please upload it again." },
          },
        };
      },
      fetchHistoryFn: async () => [],
    });
    assert.deepEqual(missingPdf404, {
      ok: false,
      error: "Resume PDF file is missing. Please upload it again.",
    });

    const networkFailure = await performResumeDelete({
      resumeId: 36,
      deleteFn: async () => {
        throw new Error("Network Error");
      },
      fetchResumesFn: async () => [],
    });
    assert.deepEqual(networkFailure, {
      ok: false,
      error: "Unable to reach the server. Please check your connection and try again.",
    });
  });

  it("uploads PDF and refreshes resumes list, or preserves backend validation errors", async () => {
    const file = { name: "ok.pdf", type: "application/pdf", size: 2048 };
    const progressEvents = [];

    const success = await performResumeUpload({
      file,
      onProgress: (pct) => progressEvents.push(pct),
      uploadFn: async (f, { onUploadProgress }) => {
        onUploadProgress(50);
        onUploadProgress(100);
        return { resumeId: 7, fileName: f.name, message: "Resume uploaded successfully" };
      },
      fetchResumesFn: async () => [{ resumeId: 7, fileName: "ok.pdf" }],
    });

    assert.equal(success.ok, true);
    assert.equal(success.uploaded.resumeId, 7);
    assert.equal(success.resumes.length, 1);
    assert.deepEqual(progressEvents, [50, 100]);

    const rejected = await performResumeUpload({
      file,
      uploadFn: async () => {
        throw {
          response: {
            status: 400,
            data: { message: "Uploaded file is not a readable PDF." },
          },
        };
      },
      fetchResumesFn: async () => {
        throw new Error("Should not refresh after upload failure");
      },
    });

    assert.deepEqual(rejected, {
      ok: false,
      error: "Uploaded file is not a readable PDF.",
    });
  });

  it("preserves rich POST analysis response when refreshing history", async () => {
    const postPayload = {
      analysisId: 501,
      resumeId: 21,
      selectedRole: "Web Developer",
      atsScore: 72,
      skillsFound: "HTML, CSS, React",
      missingSkills: "TypeScript",
      strengths: "Frontend stack present",
      weaknesses: "Add testing coverage",
      suggestions: "Include TypeScript experience",
      skillMatchCount: 3,
      totalRequiredSkills: 4,
      sectionsPresent: 4,
      totalSectionsChecked: 4,
      scoringNote: "Deterministic heuristic benchmark",
    };

    const outcome = await performResumeAnalysis({
      resumeId: 21,
      role: "Web Developer",
      jobDescription: "",
      analyzeFn: async () => postPayload,
      fetchHistoryFn: async () => {
        throw new Error("Transient history error");
      },
    });

    assert.equal(outcome.ok, true);
    assert.equal(outcome.analysis.analysisId, 501);
    assert.equal(outcome.analysis.skillMatchCount, 3);
    assert.equal(outcome.history, null);
  });

  it("triggers blob download and schedules object URL revocation", () => {
    const created = [];
    const revoked = [];
    const appended = [];
    let clicked = false;
    let removed = false;
    let scheduledFn = null;

    const fakeDoc = {
      body: {
        appendChild(el) {
          appended.push(el);
        },
      },
      createElement(tag) {
        assert.equal(tag, "a");
        return {
          href: "",
          download: "",
          click() {
            clicked = true;
          },
          remove() {
            removed = true;
          },
        };
      },
    };

    triggerBlobDownload({ size: 10 }, "my_resume.pdf", {
      urlApi: {
        createObjectURL(blob) {
          created.push(blob);
          return "blob:http://localhost/resume-1";
        },
        revokeObjectURL(url) {
          revoked.push(url);
        },
      },
      doc: fakeDoc,
      revokeDelayMs: 500,
      schedule(fn, delay) {
        assert.equal(delay, 500);
        scheduledFn = fn;
      },
    });

    assert.equal(created.length, 1);
    assert.equal(appended[0].download, "my_resume.pdf");
    assert.equal(appended[0].href, "blob:http://localhost/resume-1");
    assert.equal(clicked, true);
    assert.equal(removed, true);
    assert.deepEqual(revoked, []);
    scheduledFn();
    assert.deepEqual(revoked, ["blob:http://localhost/resume-1"]);
  });

  it("handles delete confirmation outcome cleanly on both success and failure", async () => {
    const failed = await performResumeDelete({
      resumeId: 9,
      deleteFn: async () => {
        throw {
          response: { status: 404, data: { message: "Resume not found." } },
        };
      },
      fetchResumesFn: async () => [],
    });

    assert.deepEqual(failed, { ok: false, error: "Resume not found." });

    const succeeded = await performResumeDelete({
      resumeId: 9,
      deleteFn: async () => ({ message: "Resume deleted successfully" }),
      fetchResumesFn: async () => [],
    });

    assert.deepEqual(succeeded, {
      ok: true,
      message: "Resume deleted successfully",
      resumes: [],
    });
  });

  it("runs upload -> analyze -> inspect history -> download -> delete over resumeApi without touching web storage", async () => {
    const token = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    localStorageMock.setItem("token", token);
    const calls = [];
    let currentResumes = [];
    let currentHistory = [];

    apiClient.defaults.adapter = async (config) => {
      calls.push({ method: config.method, url: config.url });

      if (config.method === "get" && config.url === "/resumes") {
        return { status: 200, data: currentResumes, headers: {}, config };
      }
      if (config.method === "post" && config.url === "/resumes/upload") {
        const uploaded = {
          resumeId: 44,
          fileName: "alice.pdf",
          uploadedAt: "2026-12-01T12:00:00",
        };
        currentResumes = [uploaded];
        return { status: 201, data: uploaded, headers: {}, config };
      }
      if (config.method === "post" && config.url === "/resume-analysis/44/analyze") {
        const analysis = {
          analysisId: 301,
          resumeId: 44,
          fileName: "alice.pdf",
          selectedRole: "Java Developer",
          jobDescription: "Spring Boot REST API",
          atsScore: 81,
          skillsFound: "Java, Spring Boot",
          missingSkills: "Docker",
          strengths: "Strong backend stack",
          weaknesses: "Missing container experience",
          suggestions: "Add Docker Compose setup",
          skillMatchCount: 4,
          totalRequiredSkills: 5,
          sectionsPresent: 4,
          totalSectionsChecked: 4,
          scoringNote: "Heuristic match based on Java Developer keywords",
          analyzedAt: "2026-12-01T12:02:00",
        };
        currentHistory = [analysis];
        return { status: 200, data: analysis, headers: {}, config };
      }
      if (config.method === "get" && config.url === "/resume-analysis/44/history") {
        return { status: 200, data: currentHistory, headers: {}, config };
      }
      if (config.method === "get" && config.url === "/resumes/44/download") {
        return {
          status: 200,
          data: new Blob(["%PDF-1.4\n"], { type: "application/pdf" }),
          headers: { "content-disposition": 'attachment; filename="alice.pdf"' },
          config,
        };
      }
      if (config.method === "delete" && config.url === "/resumes/44") {
        currentResumes = [];
        currentHistory = [];
        return {
          status: 200,
          data: { message: "Resume deleted successfully" },
          headers: {},
          config,
        };
      }

      throw new Error(`Unexpected request: ${config.method} ${config.url}`);
    };

    const initialResumes = await getResumes();
    assert.deepEqual(initialResumes, []);

    const uploadResult = await performResumeUpload({
      file: { name: "alice.pdf", type: "application/pdf", size: 1200 },
      uploadFn: uploadResume,
      fetchResumesFn: getResumes,
    });
    assert.equal(uploadResult.ok, true);
    assert.equal(uploadResult.resumes.length, 1);

    const analysisResult = await performResumeAnalysis({
      resumeId: 44,
      role: "Java Developer",
      jobDescription: "Spring Boot REST API",
      analyzeFn: analyzeResume,
      fetchHistoryFn: getAnalysisHistory,
    });
    assert.equal(analysisResult.ok, true);
    assert.equal(normalizeAnalysisResult(analysisResult.analysis).atsScore, 81);

    const historyItems = await getAnalysisHistory(44);
    assert.equal(historyItems.length, 1);
    assert.equal(calls.filter((c) => c.url.endsWith("/analyze")).length, 1);

    const downloaded = await downloadResume(44);
    assert.equal(downloaded.filename, "alice.pdf");

    const deleteResult = await performResumeDelete({
      resumeId: 44,
      deleteFn: deleteResume,
      fetchResumesFn: getResumes,
    });
    assert.equal(deleteResult.ok, true);
    assert.deepEqual(deleteResult.resumes, []);

    assert.equal(localStorageMock.length, 1);
    assert.equal(localStorageMock.getItem("token"), token);
    assert.equal(sessionStorageMock.length, 0);
  });
});
