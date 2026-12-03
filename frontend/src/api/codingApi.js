import apiClient from "./client.js";

/**
 * Fetches all coding practice questions.
 * GET /api/coding/questions
 */
export async function getCodingQuestions() {
  const response = await apiClient.get("/coding/questions");
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Fetches a single coding question by ID.
 * GET /api/coding/questions/{questionId}
 */
export async function getCodingQuestionById(questionId) {
  const response = await apiClient.get(`/coding/questions/${questionId}`);
  return response.data;
}

/**
 * Fetches visible (non-hidden) test cases for a coding question.
 * GET /api/coding/questions/{questionId}/test-cases
 */
export async function getCodingVisibleTestCases(questionId) {
  const response = await apiClient.get(`/coding/questions/${questionId}/test-cases`);
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Dry-runs source code against visible test cases or optional customInput without saving a submission.
 * POST /api/coding/questions/{questionId}/run
 */
export async function runCodingCode(
  questionId,
  { programmingLanguage, sourceCode, customInput }
) {
  const payload = {
    programmingLanguage,
    sourceCode,
  };
  if (customInput !== undefined && customInput !== null && customInput !== "") {
    payload.customInput = customInput;
  }

  const response = await apiClient.post(
    `/coding/questions/${questionId}/run`,
    payload
  );
  return response.data;
}

/**
 * Submits source code for full evaluation across visible and hidden test cases.
 * POST /api/coding/questions/{questionId}/submit
 */
export async function submitCodingCode(
  questionId,
  { programmingLanguage, sourceCode }
) {
  const response = await apiClient.post(
    `/coding/questions/${questionId}/submit`,
    {
      programmingLanguage,
      sourceCode,
    }
  );
  return response.data;
}

/**
 * Fetches submission history for the authenticated student.
 * GET /api/coding/submissions
 */
export async function getMyCodingSubmissions() {
  const response = await apiClient.get("/coding/submissions");
  return Array.isArray(response.data) ? response.data : [];
}
