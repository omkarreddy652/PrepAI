import apiClient, { normalizeApiError } from "./client.js";

export { normalizeApiError };

/**
 * Fetches all available aptitude tests ordered by testId.
 * GET /api/aptitude/tests
 */
export async function getAptitudeTests() {
  const response = await apiClient.get("/aptitude/tests");
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Fetches metadata for a single aptitude test.
 * GET /api/aptitude/tests/{testId}
 */
export async function getAptitudeTestById(testId) {
  const response = await apiClient.get(`/aptitude/tests/${testId}`);
  return response.data;
}

/**
 * Fetches aptitude tests matching a category name.
 * GET /api/aptitude/tests/category/{category}
 */
export async function getAptitudeTestsByCategory(category) {
  const encodedCategory = encodeURIComponent(String(category ?? "").trim());
  const response = await apiClient.get(`/aptitude/tests/category/${encodedCategory}`);
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Fetches safe pre-submission questions for a test, optionally filtered by difficulty.
 * GET /api/aptitude/tests/{testId}/questions
 */
export async function getAptitudeTestQuestions(testId, difficulty) {
  const config = {};
  if (difficulty !== undefined && difficulty !== null && String(difficulty).trim() !== "") {
    config.params = { difficulty: String(difficulty).trim() };
  }
  const response = await apiClient.get(`/aptitude/tests/${testId}/questions`, config);
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Starts a timed aptitude attempt for the authenticated student.
 * POST /api/aptitude/tests/{testId}/attempts
 */
export async function startAptitudeAttempt(testId) {
  const response = await apiClient.post(`/aptitude/tests/${testId}/attempts`);
  return response.data;
}

/**
 * Retrieves an active or past attempt owned by the authenticated user.
 * GET /api/aptitude/attempts/{attemptId}
 */
export async function getAptitudeAttempt(attemptId) {
  const encodedAttemptId = encodeURIComponent(String(attemptId ?? "").trim());
  const response = await apiClient.get(`/aptitude/attempts/${encodedAttemptId}`);
  return response.data;
}

/**
 * Submits student answers for an active attempt and receives server-calculated score + review.
 * POST /api/aptitude/attempts/{attemptId}/submit
 *
 * @param {string} attemptId
 * @param {Record<string|number, string>} answers Map of { questionId: "A" | "B" | "C" | "D" }
 * @param {boolean} timedOut
 */
export async function submitAptitudeAttempt(attemptId, answers = {}, timedOut = false) {
  const encodedAttemptId = encodeURIComponent(String(attemptId ?? "").trim());
  const sanitizedAnswers = {};

  if (answers && typeof answers === "object") {
    Object.entries(answers).forEach(([questionId, selectedOption]) => {
      if (
        selectedOption !== undefined &&
        selectedOption !== null &&
        String(selectedOption).trim() !== ""
      ) {
        sanitizedAnswers[questionId] = String(selectedOption).trim().toUpperCase();
      }
    });
  }

  const response = await apiClient.post(
    `/aptitude/attempts/${encodedAttemptId}/submit`,
    {
      answers: sanitizedAnswers,
      timedOut: Boolean(timedOut),
    }
  );
  return response.data;
}

/**
 * Fetches aptitude submission history for the authenticated student.
 * GET /api/aptitude/results
 */
export async function getAptitudeResults() {
  const response = await apiClient.get("/aptitude/results");
  return Array.isArray(response.data) ? response.data : [];
}
