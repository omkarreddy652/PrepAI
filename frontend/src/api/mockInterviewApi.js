import apiClient from "./client.js";

/**
 * Creates a new AI mock interview session and generates questions on the backend.
 * POST /api/mock-interviews/sessions
 */
export async function createMockInterviewSession({
  interviewCategory,
  jobRole,
  difficulty,
  durationMinutes,
  questionCount,
}) {
  const response = await apiClient.post("/mock-interviews/sessions", {
    interviewCategory,
    jobRole,
    difficulty,
    durationMinutes,
    questionCount,
  });
  return response.data;
}

/**
 * Fetches all mock interview sessions for the authenticated student.
 * GET /api/mock-interviews/sessions
 */
export async function getMockInterviewHistory() {
  const response = await apiClient.get("/mock-interviews/sessions");
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * Fetches full details and question items for an owned mock interview session.
 * GET /api/mock-interviews/sessions/{sessionId}
 */
export async function getMockInterviewSessionDetails(sessionId) {
  const response = await apiClient.get(`/mock-interviews/sessions/${sessionId}`);
  return response.data;
}

/**
 * Submits a student's answer for a question and returns Gemini evaluation.
 * POST /api/mock-interviews/sessions/{sessionId}/questions/{questionOrder}/answer
 */
export async function submitMockInterviewAnswer(sessionId, questionOrder, answer) {
  const response = await apiClient.post(
    `/mock-interviews/sessions/${sessionId}/questions/${questionOrder}/answer`,
    { answer }
  );
  return response.data;
}

/**
 * Fetches evaluation feedback for an already-answered question.
 * GET /api/mock-interviews/sessions/{sessionId}/questions/{questionOrder}/feedback
 */
export async function getMockInterviewQuestionFeedback(sessionId, questionOrder) {
  const response = await apiClient.get(
    `/mock-interviews/sessions/${sessionId}/questions/${questionOrder}/feedback`
  );
  return response.data;
}

/**
 * Marks an interview session completed and calculates the final overall score.
 * POST /api/mock-interviews/sessions/{sessionId}/complete
 */
export async function completeMockInterviewSession(sessionId) {
  const response = await apiClient.post(
    `/mock-interviews/sessions/${sessionId}/complete`
  );
  return response.data;
}
