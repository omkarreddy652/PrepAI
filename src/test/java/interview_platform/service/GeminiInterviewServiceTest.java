package interview_platform.service;

import interview_platform.exception.GeminiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class GeminiInterviewServiceTest {

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Test
    void missingApiKeyThrowsServiceUnavailable() {
        RestClient client = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .build();
        GeminiInterviewService service = new GeminiInterviewService(
                client, objectMapper, "", "gemini-3.8-flash");

        GeminiException ex = assertThrows(GeminiException.class, () ->
                service.generateQuestions("Java Developer", "Technical", "Medium", 3));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
        assertTrue(ex.getMessage().contains("GEMINI_API_KEY"));
    }

    @Test
    void rateLimitReturns429GeminiExceptionWithoutExposingKey() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "dummy-test-key"))
                .andRespond(withTooManyRequests());

        GeminiException ex = assertThrows(GeminiException.class, () ->
                service.generateQuestions("Java Developer", "Technical", "Medium", 2));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        assertFalse(ex.getMessage().contains("dummy-test-key"));
        server.verify();
    }

    @Test
    void serviceUnavailableReturns503GeminiExceptionWithoutExposingKey() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "dummy-test-key"))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));

        GeminiException ex = assertThrows(GeminiException.class, () ->
                service.generateQuestions("Java Developer", "Technical", "Medium", 2));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
        assertFalse(ex.getMessage().contains("dummy-test-key"));
        server.verify();
    }

    @Test
    void timeoutReturns504GatewayTimeout() {
        ClientHttpRequestFactory timeoutFactory = (uri, httpMethod) -> {
            throw new java.io.IOException("Simulated timeout", new SocketTimeoutException("Read timed out"));
        };

        RestClient client = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .requestFactory(timeoutFactory)
                .build();
        GeminiInterviewService service = new GeminiInterviewService(
                client, objectMapper, "dummy-test-key", "gemini-3.8-flash");

        GeminiException ex = assertThrows(GeminiException.class, () ->
                service.evaluateAnswer("Java Developer", "Technical", "Medium", "What is JVM?", "Points", "JVM runs bytecode"));

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, ex.getStatus());
        assertFalse(ex.getMessage().contains("dummy-test-key"));
    }

    @Test
    void malformedJsonReturns502BadGateway() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        String rawBody = """
                {
                  "candidates": [
                    { "content": { "parts": [ { "text": "not valid json {{" } ] } }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(withSuccess(rawBody, MediaType.APPLICATION_JSON));

        GeminiException ex = assertThrows(GeminiException.class, () ->
                service.generateQuestions("Java Developer", "Technical", "Medium", 2));

        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        server.verify();
    }

    @Test
    void generatesAndDeduplicatesQuestions() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        String candidatePayload = """
                {
                  "questions": [
                    {
                      "questionText": "Explain Spring Boot auto-configuration.",
                      "questionType": "Technical",
                      "idealAnswer": "Conditional beans, spring.factories / AutoConfiguration.imports, classpath scanning."
                    },
                    {
                      "questionText": "  Explain Spring Boot auto-configuration. ",
                      "questionType": "Technical",
                      "idealAnswer": "Duplicate should be dropped."
                    },
                    {
                      "questionText": "How do you handle database transactions in Spring?",
                      "questionType": "Technical",
                      "idealAnswer": "Use @Transactional, understand propagation, isolation, and rollback rules."
                    }
                  ]
                }
                """;

        String geminiEnvelope = objectMapper.writeValueAsString(
                java.util.Map.of("candidates", List.of(
                        java.util.Map.of("content", java.util.Map.of(
                                "parts", List.of(java.util.Map.of("text", candidatePayload))
                        ))
                ))
        );

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andExpect(header("x-goog-api-key", "dummy-test-key"))
                .andRespond(withSuccess(geminiEnvelope, MediaType.APPLICATION_JSON));

        List<GeminiInterviewService.GeneratedQuestion> questions =
                service.generateQuestions("Java Developer", "Technical", "Medium", 2);

        assertEquals(2, questions.size());
        assertEquals("Explain Spring Boot auto-configuration.", questions.get(0).questionText());
        assertEquals("How do you handle database transactions in Spring?", questions.get(1).questionText());
        server.verify();
    }

    @Test
    void topsUpWhenInitialResponseHasFewerUniqueQuestionsThanRequested() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        String firstPayload = """
                {
                  "questions": [
                    {
                      "questionText": "Explain Spring Boot auto-configuration.",
                      "questionType": "Technical",
                      "idealAnswer": "Conditional beans and AutoConfiguration.imports."
                    },
                    {
                      "questionText": "Explain Spring Boot auto-configuration.",
                      "questionType": "Technical",
                      "idealAnswer": "Duplicate entry."
                    }
                  ]
                }
                """;
        String topUpPayload = """
                {
                  "questions": [
                    {
                      "questionText": "How does @Transactional propagation work?",
                      "questionType": "Technical",
                      "idealAnswer": "REQUIRED vs REQUIRES_NEW proxy behavior."
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(withSuccess(wrapGeminiText(firstPayload), MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(withSuccess(wrapGeminiText(topUpPayload), MediaType.APPLICATION_JSON));

        List<GeminiInterviewService.GeneratedQuestion> questions =
                service.generateQuestions("Java Developer", "Technical", "Medium", 2);

        assertEquals(2, questions.size());
        assertEquals("Explain Spring Boot auto-configuration.", questions.get(0).questionText());
        assertEquals("How does @Transactional propagation work?", questions.get(1).questionText());
        server.verify();
    }

    @Test
    void failsWhenGeminiCannotMeetRequestedQuestionCountAfterBoundedRetries() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        String duplicateOnlyPayload = """
                {
                  "questions": [
                    {
                      "questionText": "Explain JVM garbage collection.",
                      "questionType": "Technical",
                      "idealAnswer": "Generational heap, G1GC, mark-sweep."
                    }
                  ]
                }
                """;

        // 1 initial + 2 bounded top-ups all returning the same duplicate question.
        for (int i = 0; i < 3; i++) {
            server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                    .andRespond(withSuccess(wrapGeminiText(duplicateOnlyPayload), MediaType.APPLICATION_JSON));
        }

        GeminiException ex = assertThrows(GeminiException.class, () ->
                service.generateQuestions("Java Developer", "Technical", "Medium", 2));

        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        server.verify();
    }

    private String wrapGeminiText(String text) {
        return objectMapper.writeValueAsString(
                java.util.Map.of("candidates", List.of(
                        java.util.Map.of("content", java.util.Map.of(
                                "parts", List.of(java.util.Map.of("text", text))
                        ))
                ))
        );
    }

    @Test
    void evaluatesAnswerAndClampsScore() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiInterviewService service = new GeminiInterviewService(
                builder.build(), objectMapper, "dummy-test-key", "gemini-3.8-flash");

        String evalPayload = """
                {
                  "score": 88.5,
                  "feedback": "Clear explanation covering core concepts accurately.",
                  "strengths": "Accurate explanation of immutability and thread safety.",
                  "improvements": "Mention memory pool implications.",
                  "idealAnswer": "Strings are immutable in Java for security, caching, and thread-safety."
                }
                """;

        String geminiEnvelope = objectMapper.writeValueAsString(
                java.util.Map.of("candidates", List.of(
                        java.util.Map.of("content", java.util.Map.of(
                                "parts", List.of(java.util.Map.of("text", evalPayload))
                        ))
                ))
        );

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(withSuccess(geminiEnvelope, MediaType.APPLICATION_JSON));

        GeminiInterviewService.EvaluationResult result = service.evaluateAnswer(
                "Java Developer",
                "Technical",
                "Easy",
                "Why are Strings immutable in Java?",
                "Security, hashcode caching, thread safety",
                "Strings are immutable for string pool caching, security, and thread safety."
        );

        assertEquals(new BigDecimal("88.50"), result.score());
        assertFalse(result.feedback().isBlank());
        assertFalse(result.strengths().isBlank());
        assertFalse(result.improvements().isBlank());
        assertFalse(result.idealAnswer().isBlank());
        server.verify();
    }
}
