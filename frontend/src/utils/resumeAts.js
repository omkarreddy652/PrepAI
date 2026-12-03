import { normalizeApiError } from "../api/resumeApi.js";

export const SUPPORTED_RESUME_ROLES = [
  "Java Developer",
  "Python Developer",
  "Web Developer",
  "AI/ML Engineer",
  "Cybersecurity Analyst",
  "Software Developer",
];

export const MAX_RESUME_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_JOB_DESCRIPTION_LENGTH = 20000;

/**
 * Validates a browser File before uploading to POST /api/resumes/upload.
 * Accepts PDF only up to 10 MB.
 */
export function validatePdfUploadFile(file) {
  if (!file || typeof file !== "object") {
    return { valid: false, error: "Please select a PDF resume file." };
  }

  const name = typeof file.name === "string" ? file.name.trim() : "";
  const hasPdfExtension = /\.pdf$/i.test(name);
  const mimeType = typeof file.type === "string" ? file.type.trim().toLowerCase() : "";
  const disallowedExplicitMime =
    mimeType !== "" &&
    mimeType !== "application/pdf" &&
    mimeType !== "application/octet-stream";

  if (!hasPdfExtension || disallowedExplicitMime) {
    return {
      valid: false,
      error: "Only PDF resume files (.pdf) are supported.",
    };
  }

  const size = Number(file.size ?? 0);
  if (!Number.isFinite(size) || size <= 0) {
    return { valid: false, error: "Selected PDF file is empty." };
  }

  if (size > MAX_RESUME_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: "File size must not exceed 10 MB.",
    };
  }

  return { valid: true, error: "" };
}

/**
 * Validates analysis inputs before calling POST /api/resume-analysis/{resumeId}/analyze.
 */
export function validateAnalyzeInputs({ resumeId, role, jobDescription } = {}) {
  const numericId = Number(resumeId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return {
      valid: false,
      error: "Please upload or select a resume first.",
    };
  }

  const trimmedRole = typeof role === "string" ? role.trim() : "";
  const trimmedJd = typeof jobDescription === "string" ? jobDescription.trim() : "";

  if (!trimmedRole && !trimmedJd) {
    return {
      valid: false,
      error: "Select a target job role or provide a custom job description.",
    };
  }

  if (trimmedRole && !SUPPORTED_RESUME_ROLES.includes(trimmedRole)) {
    return {
      valid: false,
      error: "Selected job role is not supported.",
    };
  }

  if (trimmedJd.length > MAX_JOB_DESCRIPTION_LENGTH) {
    return {
      valid: false,
      error: `Job description must not exceed ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters.`,
    };
  }

  return {
    valid: true,
    error: "",
    payload: {
      role: trimmedRole || undefined,
      jobDescription: trimmedJd || undefined,
    },
  };
}

export function formatAtsScore(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return "—";
  }
  return Math.max(0, Math.min(100, num)).toFixed(2);
}

function getReadableResumeError(error) {
  const normalized = normalizeApiError(error);
  if (
    normalized.status === 413 &&
    normalized.message === "Request failed. Please try again."
  ) {
    return "File size must not exceed 10 MB.";
  }
  return normalized.message;
}

export function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) {
    return "0 KB";
  }
  if (num < 1024 * 1024) {
    return `${Math.max(1, Math.round(num / 1024))} KB`;
  }
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatResumeTimestamp(value) {
  if (!value) {
    return "Date unavailable";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function parseDelimitedItems(raw, delimiter) {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item ?? "").trim())
      .filter(Boolean);
  }
  if (typeof raw !== "string" || raw.trim() === "") {
    return [];
  }
  return raw
    .split(delimiter)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Normalizes POST /analyze or GET /history backend payloads into safe display fields
 * without inventing missing values.
 */
export function normalizeAnalysisResult(analysis) {
  if (!analysis || typeof analysis !== "object") {
    return null;
  }

  const numericScore =
    analysis.atsScore === null || analysis.atsScore === undefined || analysis.atsScore === ""
      ? null
      : Number(analysis.atsScore);
  const safeScore = Number.isFinite(numericScore)
    ? Math.max(0, Math.min(100, Number(numericScore.toFixed(2))))
    : null;

  const hasRatioCounts =
    analysis.skillMatchCount !== null &&
    analysis.skillMatchCount !== undefined &&
    analysis.totalRequiredSkills !== null &&
    analysis.totalRequiredSkills !== undefined;

  const hasSectionCounts =
    analysis.sectionsPresent !== null &&
    analysis.sectionsPresent !== undefined &&
    analysis.totalSectionsChecked !== null &&
    analysis.totalSectionsChecked !== undefined;

  return {
    analysisId: analysis.analysisId ?? null,
    resumeId: analysis.resumeId ?? null,
    fileName: typeof analysis.fileName === "string" ? analysis.fileName : "",
    selectedRole:
      typeof analysis.selectedRole === "string" && analysis.selectedRole.trim()
        ? analysis.selectedRole.trim()
        : null,
    jobDescription:
      typeof analysis.jobDescription === "string" && analysis.jobDescription.trim()
        ? analysis.jobDescription.trim()
        : null,
    analysisTarget:
      typeof analysis.analysisTarget === "string" && analysis.analysisTarget.trim()
        ? analysis.analysisTarget.trim()
        : null,
    atsScore: safeScore,
    skillsFound: parseDelimitedItems(analysis.skillsFound, ","),
    missingSkills: parseDelimitedItems(analysis.missingSkills, ","),
    strengths: parseDelimitedItems(analysis.strengths, ";"),
    weaknesses: parseDelimitedItems(analysis.weaknesses, ";"),
    suggestions: parseDelimitedItems(analysis.suggestions, ";"),
    skillMatchCount: hasRatioCounts ? Number(analysis.skillMatchCount) : null,
    totalRequiredSkills: hasRatioCounts ? Number(analysis.totalRequiredSkills) : null,
    sectionsPresent: hasSectionCounts ? Number(analysis.sectionsPresent) : null,
    totalSectionsChecked: hasSectionCounts ? Number(analysis.totalSectionsChecked) : null,
    scoringNote:
      typeof analysis.scoringNote === "string" && analysis.scoringNote.trim()
        ? analysis.scoringNote.trim()
        : null,
    analyzedAt: analysis.analyzedAt ?? null,
  };
}

/**
 * Triggers a browser download from a Blob and revokes the temporary object URL.
 */
export function triggerBlobDownload(
  blob,
  filename,
  {
    urlApi = typeof window !== "undefined" ? window.URL : null,
    doc = typeof document !== "undefined" ? document : null,
    revokeDelayMs = 1000,
    schedule = (fn, ms) => setTimeout(fn, ms),
  } = {}
) {
  if (!blob || !urlApi?.createObjectURL || !doc?.createElement) {
    throw new Error("Browser download APIs are unavailable.");
  }

  const objectUrl = urlApi.createObjectURL(blob);
  const link = doc.createElement("a");
  link.href = objectUrl;
  link.download = filename || "resume.pdf";
  doc.body?.appendChild?.(link);
  link.click();
  link.remove?.();

  if (typeof urlApi.revokeObjectURL === "function") {
    if (revokeDelayMs <= 0) {
      urlApi.revokeObjectURL(objectUrl);
    } else {
      schedule(() => urlApi.revokeObjectURL(objectUrl), revokeDelayMs);
    }
  }
}

/**
 * Executes upload + resume list refresh cleanly, preserving backend errors.
 */
export async function performResumeUpload({
  file,
  uploadFn,
  fetchResumesFn,
  onProgress,
}) {
  const check = validatePdfUploadFile(file);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  try {
    const uploaded = await uploadFn(file, { onUploadProgress: onProgress });
    const resumes = await fetchResumesFn();
    return {
      ok: true,
      uploaded,
      resumes: Array.isArray(resumes) ? resumes : [],
    };
  } catch (error) {
    return {
      ok: false,
      error: getReadableResumeError(error),
    };
  }
}

/**
 * Executes analysis + history refresh while preserving the richer POST response for immediate review.
 */
export async function performResumeAnalysis({
  resumeId,
  role,
  jobDescription,
  analyzeFn,
  fetchHistoryFn,
}) {
  const check = validateAnalyzeInputs({ resumeId, role, jobDescription });
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  try {
    const result = await analyzeFn(resumeId, check.payload);
    let history = null;
    try {
      const fetched = await fetchHistoryFn(resumeId);
      history = Array.isArray(fetched) ? fetched : [];
    } catch {
      // Analysis succeeded even if background history refresh failed; keep result visible.
      history = null;
    }

    return {
      ok: true,
      analysis: result,
      history,
    };
  } catch (error) {
    return {
      ok: false,
      error: getReadableResumeError(error),
    };
  }
}

/**
 * Deletes a resume and refreshes the list cleanly, preserving state if deletion fails.
 */
export async function performResumeDelete({
  resumeId,
  deleteFn,
  fetchResumesFn,
}) {
  try {
    const response = await deleteFn(resumeId);
    const resumes = await fetchResumesFn();
    return {
      ok: true,
      message: response?.message || "Resume deleted successfully.",
      resumes: Array.isArray(resumes) ? resumes : [],
    };
  } catch (error) {
    return {
      ok: false,
      error: getReadableResumeError(error),
    };
  }
}
