package interview_platform.service;

import interview_platform.exception.GeminiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class GeminiInterviewService {

    private static final Logger log = LoggerFactory.getLogger(GeminiInterviewService.class);
    private static final int MAX_QUESTION_TOP_UP_ATTEMPTS = 2;

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final int maxRetries;

    @Autowired
    public GeminiInterviewService(
            @Value("${gemini.api.key:}") String apiKey,
            @Value("${gemini.api.base-url:https://generativelanguage.googleapis.com}") String baseUrl,
            @Value("${gemini.api.model:gemini-3.8-flash}") String model,
            @Value("${gemini.api.timeout-seconds:30}") int timeoutSeconds,
            @Value("${gemini.api.max-retries:1}") int maxRetries,
            ObjectMapper objectMapper) {

        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-3.8-flash" : model.trim();
        this.maxRetries = Math.max(0, Math.min(maxRetries, 3));
        this.objectMapper = objectMapper;

        int effectiveTimeout = timeoutSeconds > 0 ? timeoutSeconds : 30;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(effectiveTimeout));
        requestFactory.setReadTimeout(Duration.ofSeconds(effectiveTimeout));

        String normalizedBaseUrl = (baseUrl == null || baseUrl.isBlank())
                ? "https://generativelanguage.googleapis.com"
                : baseUrl.trim().replaceAll("/+$", "");

        this.restClient = RestClient.builder()
                .baseUrl(normalizedBaseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    /**
     * Constructor for unit testing with a preconfigured RestClient.
     */
    public GeminiInterviewService(
            RestClient restClient,
            ObjectMapper objectMapper,
            String apiKey,
            String model) {
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-3.8-flash" : model.trim();
        this.maxRetries = 0;
    }

    public String getConfiguredModel() {
        return model;
    }

    public List<GeneratedQuestion> generateQuestions(
            String jobRole,
            String category,
            String difficulty,
            int questionCount) {

        if (questionCount < 1) {
            throw new IllegalArgumentException("Question count must be at least 1.");
        }

        ensureApiKeyConfigured();

        List<GeneratedQuestion> collected = new ArrayList<>();
        Set<String> seenQuestions = new LinkedHashSet<>();

        String initialPrompt = buildQuestionGenerationPrompt(
                jobRole, category, difficulty, questionCount, List.of());
        String responseText = callGemini(initialPrompt, 0.5);
        appendUniqueQuestions(responseText, category, questionCount, collected, seenQuestions);

        for (int attempt = 0; attempt < MAX_QUESTION_TOP_UP_ATTEMPTS && collected.size() < questionCount; attempt++) {
            int remaining = questionCount - collected.size();
            log.info("Gemini returned {}/{} unique questions; requesting {} additional questions (top-up {}/{})",
                    collected.size(), questionCount, remaining, attempt + 1, MAX_QUESTION_TOP_UP_ATTEMPTS);

            String topUpPrompt = buildQuestionGenerationPrompt(
                    jobRole, category, difficulty, remaining, collected);
            String topUpResponseText = callGemini(topUpPrompt, 0.6);
            appendUniqueQuestions(topUpResponseText, category, questionCount, collected, seenQuestions);
        }

        if (collected.size() < questionCount) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service could not generate the requested number of unique questions. Please try again.");
        }

        return collected;
    }

    private String buildQuestionGenerationPrompt(
            String jobRole,
            String category,
            String difficulty,
            int requestedCount,
            List<GeneratedQuestion> existingQuestions) {

        String exclusionBlock = "";
        if (!existingQuestions.isEmpty()) {
            StringBuilder existingList = new StringBuilder("\nAlready generated questions (DO NOT repeat or paraphrase any of these):\n");
            for (GeneratedQuestion existing : existingQuestions) {
                existingList.append("- ").append(existing.questionText()).append('\n');
            }
            exclusionBlock = existingList.toString();
        }

        return """
                You are an expert technical and HR interviewer.
                Generate exactly %d unique, realistic interview questions for a candidate applying for the role "%s".
                Interview category: %s
                Difficulty level: %s
                %s
                Rules:
                1. All questions must be distinct (no duplicates or near-duplicates).
                2. Tailor every question specifically to the target job role, category, and difficulty.
                3. If category is "Mixed", include a balanced mix of technical, behavioral, and HR questions.
                4. Provide concise, accurate ideal-answer guidance (key points expected in a strong response).
                5. Return ONLY valid JSON matching this exact structure:
                {
                  "questions": [
                    {
                      "questionText": "string",
                      "questionType": "Technical | HR | Behavioral",
                      "idealAnswer": "string"
                    }
                  ]
                }
                """.formatted(requestedCount, jobRole, category, difficulty, exclusionBlock);
    }

    public EvaluationResult evaluateAnswer(
            String jobRole,
            String category,
            String difficulty,
            String question,
            String idealAnswerGuidance,
            String studentAnswer) {

        ensureApiKeyConfigured();

        String prompt = """
                You are a strict, fair interview evaluator assessing a candidate's response.
                Target role: %s
                Interview category: %s
                Difficulty level: %s
                Question: %s
                Reference ideal-answer points: %s

                Candidate's answer:
                \"\"\"
                %s
                \"\"\"

                Evaluate the candidate's answer across:
                - Technical correctness
                - Relevance to the specific question
                - Clarity and structure
                - Completeness
                - Communication quality

                CRITICAL SCORING RULES:
                - Score strictly from 0 to 100.
                - Do NOT award high scores merely because an answer is long or wordy.
                - Penalize off-topic, vague, factually incorrect, or padded answers even if they are lengthy.
                - Concise, accurate, well-structured answers should score higher than long, unfocused answers.

                Return ONLY valid JSON matching this exact structure:
                {
                  "score": 0,
                  "feedback": "2-3 sentence constructive overall evaluation",
                  "strengths": "Specific strengths demonstrated in the answer",
                  "improvements": "Specific actionable gaps or improvements needed",
                  "idealAnswer": "Clear model answer or key expected points"
                }
                """.formatted(
                jobRole,
                category,
                difficulty,
                question,
                idealAnswerGuidance == null ? "Not provided" : idealAnswerGuidance,
                studentAnswer
        );

        String responseText = callGemini(prompt, 0.2);
        return parseEvaluationResult(responseText, idealAnswerGuidance);
    }

    private void ensureApiKeyConfigured() {
        if (apiKey.isBlank()) {
            throw new GeminiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI Mock Interview service is not configured. Set the GEMINI_API_KEY environment variable.");
        }
    }

    private String callGemini(String prompt, double temperature) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("contents", List.of(
                Map.of("parts", List.of(Map.of("text", prompt)))
        ));
        body.put("generationConfig", Map.of(
                "responseMimeType", "application/json",
                "temperature", temperature
        ));

        JsonNode responseNode = null;
        for (int attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                responseNode = restClient.post()
                        .uri("/v1beta/models/{model}:generateContent", model)
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("x-goog-api-key", apiKey)
                        .body(body)
                        .retrieve()
                        .body(JsonNode.class);
                break;
            } catch (RestClientResponseException ex) {
                int code = ex.getStatusCode().value();
                log.warn("Gemini API returned HTTP status {} (attempt {}/{})",
                        code, attempt + 1, maxRetries + 1);
                if (code == 503 && attempt < maxRetries) {
                    try {
                        Thread.sleep(700L * (attempt + 1));
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new GeminiException(
                                HttpStatus.SERVICE_UNAVAILABLE,
                                "AI interview service request was interrupted.",
                                ie);
                    }
                    continue;
                }
                if (code == 429) {
                    throw new GeminiException(
                            HttpStatus.TOO_MANY_REQUESTS,
                            "AI interview service is temporarily rate-limited. Please try again in a moment.");
                }
                if (code == 401 || code == 403) {
                    throw new GeminiException(
                            HttpStatus.BAD_GATEWAY,
                            "AI interview service rejected authentication credentials.");
                }
                if (code == 503) {
                    throw new GeminiException(
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "AI interview model is temporarily overloaded. Please try again shortly.");
                }
                throw new GeminiException(
                        HttpStatus.BAD_GATEWAY,
                        "AI interview service could not process the request.");
            } catch (ResourceAccessException ex) {
                log.warn("Gemini API request timed out or failed network access: {}", ex.getClass().getSimpleName());
                throw new GeminiException(
                        HttpStatus.GATEWAY_TIMEOUT,
                        "AI interview service timed out. Please try again.",
                        ex);
            } catch (RestClientException ex) {
                Throwable cause = ex.getCause();
                log.warn("Gemini API RestClient failure: {} (cause: {})",
                        ex.getClass().getSimpleName(),
                        cause != null ? cause.getClass().getSimpleName() : "none");
                if (cause instanceof java.net.SocketTimeoutException
                        || cause instanceof java.net.http.HttpTimeoutException) {
                    throw new GeminiException(
                            HttpStatus.GATEWAY_TIMEOUT,
                            "AI interview service timed out. Please try again.",
                            ex);
                }
                throw new GeminiException(
                        HttpStatus.BAD_GATEWAY,
                        "Failed to communicate with the AI interview service.");
            } catch (Exception ex) {
                log.warn("Unexpected failure calling Gemini API: {}", ex.getClass().getSimpleName());
                throw new GeminiException(
                        HttpStatus.BAD_GATEWAY,
                        "Failed to communicate with the AI interview service.");
            }
        }

        return extractCandidateText(responseNode);
    }

    private String extractCandidateText(JsonNode responseNode) {
        if (responseNode == null) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "Empty response received from the AI interview service.");
        }

        JsonNode candidates = responseNode.get("candidates");
        if (candidates == null || !candidates.isArray() || candidates.isEmpty()) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service did not return any content candidates.");
        }

        JsonNode parts = candidates.get(0).path("content").path("parts");
        if (!parts.isArray() || parts.isEmpty()) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service returned an empty candidate response.");
        }

        StringBuilder sb = new StringBuilder();
        for (JsonNode part : parts) {
            JsonNode textNode = part.get("text");
            if (textNode != null && !textNode.isNull()) {
                sb.append(textNode.asString());
            }
        }

        String text = stripCodeFences(sb.toString());
        if (text.isBlank()) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service returned blank output.");
        }

        return text;
    }

    private void appendUniqueQuestions(
            String jsonText,
            String fallbackCategory,
            int targetCount,
            List<GeneratedQuestion> results,
            Set<String> seenQuestions) {

        JsonNode root;
        try {
            root = objectMapper.readTree(jsonText);
        } catch (Exception ex) {
            log.warn("Failed to parse Gemini question generation JSON");
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service returned malformed question data.");
        }

        JsonNode questionsNode = root.isArray() ? root : root.get("questions");
        if (questionsNode == null || !questionsNode.isArray() || questionsNode.isEmpty()) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service did not return valid interview questions.");
        }

        int added = 0;
        for (JsonNode item : questionsNode) {
            if (results.size() >= targetCount) {
                break;
            }

            String text = cleanText(item.get("questionText"));
            if (text.isBlank()) {
                text = cleanText(item.get("question"));
            }
            String type = cleanText(item.get("questionType"));
            if (type.isBlank()) {
                type = fallbackCategory;
            }
            String ideal = cleanText(item.get("idealAnswer"));
            if (ideal.isBlank()) {
                ideal = cleanText(item.get("idealAnswerGuidance"));
            }

            if (text.isBlank() || ideal.isBlank()) {
                continue;
            }

            String normalizedKey = text.toLowerCase(Locale.ROOT)
                    .replaceAll("\\s+", " ")
                    .trim();

            if (seenQuestions.add(normalizedKey)) {
                results.add(new GeneratedQuestion(text, normalizeQuestionType(type), ideal));
                added++;
            }
        }

        if (results.isEmpty() && added == 0) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service returned unusable question entries.");
        }
    }

    private EvaluationResult parseEvaluationResult(
            String jsonText,
            String fallbackIdealAnswer) {

        JsonNode root;
        try {
            root = objectMapper.readTree(jsonText);
        } catch (Exception ex) {
            log.warn("Failed to parse Gemini evaluation JSON");
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service returned malformed evaluation data.");
        }

        JsonNode scoreNode = root.get("score");
        if (scoreNode == null || scoreNode.isNull() || !scoreNode.isNumber()) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service did not return a numeric score.");
        }

        double rawScore = scoreNode.doubleValue();
        double clampedScore = Math.max(0.0, Math.min(100.0, rawScore));
        BigDecimal score = BigDecimal.valueOf(clampedScore)
                .setScale(2, RoundingMode.HALF_UP);

        String feedback = cleanText(root.get("feedback"));
        String strengths = cleanText(root.get("strengths"));
        String improvements = cleanText(root.get("improvements"));
        String idealAnswer = cleanText(root.get("idealAnswer"));

        if (idealAnswer.isBlank() && fallbackIdealAnswer != null) {
            idealAnswer = fallbackIdealAnswer.trim();
        }

        if (feedback.isBlank() || strengths.isBlank() || improvements.isBlank() || idealAnswer.isBlank()) {
            throw new GeminiException(
                    HttpStatus.BAD_GATEWAY,
                    "AI interview service returned incomplete evaluation feedback.");
        }

        return new EvaluationResult(score, feedback, strengths, improvements, idealAnswer);
    }

    private String stripCodeFences(String raw) {
        if (raw == null) {
            return "";
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            trimmed = trimmed.replaceFirst("^```[a-zA-Z0-9_-]*\\s*", "");
            trimmed = trimmed.replaceFirst("\\s*```$", "");
        }
        return trimmed.trim();
    }

    private String cleanText(JsonNode node) {
        if (node == null || node.isNull()) {
            return "";
        }
        if (node.isArray()) {
            List<String> parts = new ArrayList<>();
            for (JsonNode elem : node) {
                String val = elem.asString("").trim();
                if (!val.isBlank()) {
                    parts.add(val);
                }
            }
            return String.join("; ", parts);
        }
        return node.asString("").trim();
    }

    private String normalizeQuestionType(String rawType) {
        String lower = rawType.toLowerCase(Locale.ROOT);
        if (lower.contains("tech")) {
            return "Technical";
        }
        if (lower.contains("behav")) {
            return "Behavioral";
        }
        if (lower.contains("hr")) {
            return "HR";
        }
        return rawType;
    }

    public record GeneratedQuestion(
            String questionText,
            String questionType,
            String idealAnswer) {
    }

    public record EvaluationResult(
            BigDecimal score,
            String feedback,
            String strengths,
            String improvements,
            String idealAnswer) {
    }
}
