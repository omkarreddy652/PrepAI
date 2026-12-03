import apiClient, { normalizeApiError } from "./client.js";

export { normalizeApiError };

const DEFAULT_DOWNLOAD_FILENAME = "resume.pdf";

/**
 * Validates that resumeId is a positive integer before issuing any request.
 */
export function validateResumeId(resumeId) {
  if (
    resumeId === null ||
    resumeId === undefined ||
    typeof resumeId === "boolean" ||
    String(resumeId).trim() === ""
  ) {
    throw new Error("A valid positive resume ID is required.");
  }

  const numericId = Number(resumeId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error("A valid positive resume ID is required.");
  }

  return numericId;
}

/**
 * Sanitizes a candidate download filename by removing path segments and unsafe header/OS characters.
 */
export function sanitizeDownloadFilename(rawName, fallback = DEFAULT_DOWNLOAD_FILENAME) {
  if (typeof rawName !== "string" || rawName.trim() === "") {
    return fallback;
  }

  const normalized = rawName.replace(/\\/g, "/");
  const baseName = normalized.split("/").pop() || "";

  let cleaned = "";
  for (let i = 0; i < baseName.length; i += 1) {
    const code = baseName.charCodeAt(i);
    if (code < 32 || code === 127) {
      continue;
    }
    cleaned += baseName[i];
  }

  cleaned = cleaned
    .replace(/[<>:"/\\|?*;]/g, "_")
    .replace(/\.\.+/g, ".")
    .replace(/^[\s.]+|[\s.]+$/g, "");

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return fallback;
  }

  return cleaned;
}

/**
 * Extracts and sanitizes a download filename from a Content-Disposition header value.
 * Supports RFC 5987 (`filename*=`) and standard `filename=`, falling back cleanly when missing/malformed.
 */
export function extractDownloadFilename(
  contentDisposition,
  fallback = DEFAULT_DOWNLOAD_FILENAME
) {
  if (typeof contentDisposition !== "string" || contentDisposition.trim() === "") {
    return fallback;
  }

  const extMatch = contentDisposition.match(
    /filename\*\s*=\s*(?:"?)([^";\r\n]+)(?:"?)/i
  );
  if (extMatch?.[1]) {
    const rawExtValue = extMatch[1].trim();
    const parts = rawExtValue.split("'");
    const encodedPart = parts.length >= 3 ? parts.slice(2).join("'") : rawExtValue;
    try {
      const decoded = decodeURIComponent(encodedPart);
      const sanitized = sanitizeDownloadFilename(decoded, "");
      if (sanitized) {
        return sanitized;
      }
    } catch {
      // Fall through to standard filename parameter or fallback on malformed percent-encoding.
    }
  }

  const quotedMatch = contentDisposition.match(
    /(?:^|;)\s*filename\s*=\s*"((?:\\"|[^"])*)"/i
  );
  if (quotedMatch?.[1]) {
    const unescaped = quotedMatch[1].replace(/\\"/g, '"');
    const sanitized = sanitizeDownloadFilename(unescaped, "");
    if (sanitized) {
      return sanitized;
    }
  }

  const plainMatch = contentDisposition.match(
    /(?:^|;)\s*filename\s*=\s*([^;\r\n]+)/i
  );
  if (plainMatch?.[1]) {
    const stripped = plainMatch[1].trim().replace(/^"(.*)"$/, "$1");
    const sanitized = sanitizeDownloadFilename(stripped, "");
    if (sanitized) {
      return sanitized;
    }
  }

  return fallback;
}

/**
 * Uploads a PDF resume using multipart FormData ("file") on the shared apiClient.
 * Setting Content-Type to "multipart/form-data" overrides apiClient's JSON default so
 * Axios keeps the FormData payload and lets the browser attach the real boundary.
 * POST /api/resumes/upload
 */
export async function uploadResume(file, options = {}) {
  if (!file || typeof file !== "object") {
    throw new Error("Please select a resume file to upload.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const config = {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  };

  if (typeof options?.onUploadProgress === "function") {
    config.onUploadProgress = options.onUploadProgress;
  }

  const response = await apiClient.post("/resumes/upload", formData, config);
  return response.data;
}

/**
 * Fetches uploaded resumes for the authenticated user (newest first).
 * GET /api/resumes
 */
export async function getResumes() {
  const response = await apiClient.get("/resumes");
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Extracts text content from an uploaded PDF resume.
 * GET /api/resumes/{resumeId}/text
 */
export async function getResumeText(resumeId) {
  const id = validateResumeId(resumeId);
  const response = await apiClient.get(`/resumes/${id}/text`);
  return response.data;
}

/**
 * Runs ATS analysis on an uploaded resume using a JSON request body.
 * POST /api/resume-analysis/{resumeId}/analyze
 */
export async function analyzeResume(resumeId, { role, jobDescription } = {}) {
  const id = validateResumeId(resumeId);

  const body = {};
  if (typeof role === "string" && role.trim() !== "") {
    body.role = role.trim();
  }
  if (typeof jobDescription === "string" && jobDescription.trim() !== "") {
    body.jobDescription = jobDescription.trim();
  }

  const response = await apiClient.post(`/resume-analysis/${id}/analyze`, body);
  return response.data;
}

/**
 * Fetches the latest ATS analysis for a resume.
 * GET /api/resume-analysis/{resumeId}
 */
export async function getLatestAnalysis(resumeId) {
  const id = validateResumeId(resumeId);
  const response = await apiClient.get(`/resume-analysis/${id}`);
  return response.data;
}

/**
 * Fetches full ATS analysis history for a resume, newest first.
 * GET /api/resume-analysis/{resumeId}/history
 */
export async function getAnalysisHistory(resumeId) {
  const id = validateResumeId(resumeId);
  const response = await apiClient.get(`/resume-analysis/${id}/history`);
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Downloads the stored PDF resume as a Blob and extracts a safe filename.
 * GET /api/resumes/{resumeId}/download
 */
export async function downloadResume(resumeId, fallbackFilename = DEFAULT_DOWNLOAD_FILENAME) {
  const id = validateResumeId(resumeId);

  try {
    const response = await apiClient.get(`/resumes/${id}/download`, {
      responseType: "blob",
    });

    const contentDisposition =
      response.headers?.["content-disposition"] ??
      response.headers?.get?.("content-disposition") ??
      "";
    const contentType =
      response.headers?.["content-type"] ??
      response.headers?.get?.("content-type") ??
      "application/pdf";

    return {
      blob: response.data,
      filename: extractDownloadFilename(contentDisposition, fallbackFilename),
      contentType,
    };
  } catch (error) {
    // When responseType is "blob", backend JSON errors may arrive as a Blob payload.
    const errorData = error?.response?.data;
    if (errorData && typeof errorData.text === "function") {
      try {
        const text = await errorData.text();
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === "object") {
          error.response.data = parsed;
        }
      } catch {
        // Leave original error payload intact if not JSON.
      }
    }
    throw error;
  }
}

/**
 * Deletes a resume, its analysis history, and its physical PDF on the server.
 * DELETE /api/resumes/{resumeId}
 */
export async function deleteResume(resumeId) {
  const id = validateResumeId(resumeId);
  const response = await apiClient.delete(`/resumes/${id}`);
  return response.data;
}
