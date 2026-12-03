package interview_platform.service;

import interview_platform.exception.Judge0Exception;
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

import java.time.Duration;
import java.util.Locale;
import java.util.Map;

@Service
public class Judge0Service {

    private static final Logger log = LoggerFactory.getLogger(Judge0Service.class);
    private static final String DEFAULT_BASE_URL = "https://ce.judge0.com";

    private final RestClient restClient;
    private final long pollIntervalMs;
    private final int maxPollAttempts;

    @Autowired
    public Judge0Service(
            @Value("${judge0.base-url:https://ce.judge0.com}") String baseUrl,
            @Value("${judge0.api-key:}") String apiKey,
            @Value("${judge0.api-host:}") String apiHost,
            @Value("${judge0.connect-timeout-seconds:10}") int connectTimeoutSeconds,
            @Value("${judge0.read-timeout-seconds:15}") int readTimeoutSeconds,
            @Value("${judge0.poll-interval-ms:1000}") long pollIntervalMs,
            @Value("${judge0.max-poll-attempts:30}") int maxPollAttempts) {

        int effectiveConnectTimeout = connectTimeoutSeconds > 0 ? connectTimeoutSeconds : 10;
        int effectiveReadTimeout = readTimeoutSeconds > 0 ? readTimeoutSeconds : 15;

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(effectiveConnectTimeout));
        requestFactory.setReadTimeout(Duration.ofSeconds(effectiveReadTimeout));

        String normalizedBaseUrl = (baseUrl == null || baseUrl.isBlank())
                ? DEFAULT_BASE_URL
                : baseUrl.trim().replaceAll("/+$", "");

        RestClient.Builder builder = RestClient.builder()
                .baseUrl(normalizedBaseUrl)
                .requestFactory(requestFactory);

        if (apiKey != null && !apiKey.isBlank()) {
            builder.defaultHeader("X-RapidAPI-Key", apiKey.trim());
        }
        if (apiHost != null && !apiHost.isBlank()) {
            builder.defaultHeader("X-RapidAPI-Host", apiHost.trim());
        }

        this.restClient = builder.build();
        this.pollIntervalMs = pollIntervalMs > 0 ? pollIntervalMs : 1000L;
        this.maxPollAttempts = maxPollAttempts > 0 ? maxPollAttempts : 30;
    }

    /**
     * Constructor for unit testing with a preconfigured RestClient.
     */
    public Judge0Service(
            RestClient restClient,
            long pollIntervalMs,
            int maxPollAttempts) {
        this.restClient = restClient;
        this.pollIntervalMs = pollIntervalMs >= 0 ? pollIntervalMs : 1000L;
        this.maxPollAttempts = maxPollAttempts > 0 ? maxPollAttempts : 30;
    }

    public JsonNode executeCode(
            String sourceCode,
            Integer languageId,
            String input) {

        if (sourceCode == null || sourceCode.isBlank()) {
            throw new IllegalArgumentException("Source code cannot be empty.");
        }

        if (languageId == null) {
            throw new IllegalArgumentException("Programming language is required.");
        }

        Map<String, Object> request = Map.of(
                "source_code", sourceCode,
                "language_id", languageId,
                "stdin", input == null ? "" : input
        );

        JsonNode submission = invokePostSubmission(request);

        if (submission == null || !submission.hasNonNull("token")
                || submission.get("token").asString("").isBlank()) {
            throw new Judge0Exception(
                    HttpStatus.BAD_GATEWAY,
                    "Code execution service did not return a submission token.");
        }

        String token = submission.get("token").asString();

        for (int attempt = 0; attempt < maxPollAttempts; attempt++) {
            if (pollIntervalMs > 0) {
                try {
                    Thread.sleep(pollIntervalMs);
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                    throw new Judge0Exception(
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "Code execution was interrupted.",
                            exception);
                }
            }

            JsonNode result = invokeGetResult(token);

            if (result == null || !result.hasNonNull("status") || !result.get("status").hasNonNull("id")) {
                throw new Judge0Exception(
                        HttpStatus.BAD_GATEWAY,
                        "Code execution service returned an invalid result payload.");
            }

            int statusId = result.get("status").get("id").intValue();

            // Judge0 status IDs 1 (In Queue) and 2 (Processing) are non-terminal.
            if (statusId > 2) {
                return result;
            }
        }

        throw new Judge0Exception(
                HttpStatus.GATEWAY_TIMEOUT,
                "Code execution timed out while waiting for Judge0 result.");
    }

    public Integer getLanguageId(String language) {
        if (language == null || language.isBlank()) {
            throw new IllegalArgumentException("Programming language is required.");
        }

        return switch (language.trim().toLowerCase(Locale.ROOT)) {
            case "python" -> 100;
            case "java" -> 91;
            case "c" -> 103;
            case "c++" -> 105;
            default -> throw new IllegalArgumentException(
                    "Unsupported programming language: " + language);
        };
    }

    private JsonNode invokePostSubmission(Map<String, Object> request) {
        try {
            return restClient.post()
                    .uri("/submissions?base64_encoded=false&wait=false")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException ex) {
            throw mapResponseException("submit", ex);
        } catch (ResourceAccessException ex) {
            log.warn("Judge0 submit network/timeout error: {}", ex.getClass().getSimpleName());
            throw new Judge0Exception(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Code execution service timed out or could not be reached. Please try again.",
                    ex);
        } catch (RestClientException ex) {
            throw mapRestClientException("submit", ex);
        }
    }

    private JsonNode invokeGetResult(String token) {
        try {
            return restClient.get()
                    .uri("/submissions/{token}?base64_encoded=false", token)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException ex) {
            throw mapResponseException("poll", ex);
        } catch (ResourceAccessException ex) {
            log.warn("Judge0 polling network/timeout error: {}", ex.getClass().getSimpleName());
            throw new Judge0Exception(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Code execution service timed out while polling results. Please try again.",
                    ex);
        } catch (RestClientException ex) {
            throw mapRestClientException("poll", ex);
        }
    }

    private Judge0Exception mapResponseException(String phase, RestClientResponseException ex) {
        int code = ex.getStatusCode().value();
        log.warn("Judge0 {} returned HTTP status {}", phase, code);

        if (code == 429) {
            return new Judge0Exception(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Code execution service is temporarily rate-limited. Please try again shortly.");
        }
        if (code == 401 || code == 403) {
            return new Judge0Exception(
                    HttpStatus.BAD_GATEWAY,
                    "Code execution service rejected authentication credentials.");
        }
        if (code == 503) {
            return new Judge0Exception(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Code execution service is temporarily unavailable. Please try again shortly.");
        }
        if (code == 504) {
            return new Judge0Exception(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Code execution service timed out. Please try again.");
        }
        if (code >= 400 && code < 500) {
            return new Judge0Exception(
                    HttpStatus.BAD_GATEWAY,
                    "Code execution request was rejected by execution service.");
        }
        return new Judge0Exception(
                HttpStatus.BAD_GATEWAY,
                "Code execution service returned an upstream error.");
    }

    private Judge0Exception mapRestClientException(String phase, RestClientException ex) {
        Throwable cause = ex.getCause();
        log.warn("Judge0 {} RestClient failure: {} (cause: {})",
                phase,
                ex.getClass().getSimpleName(),
                cause != null ? cause.getClass().getSimpleName() : "none");

        if (cause instanceof java.net.SocketTimeoutException
                || cause instanceof java.net.http.HttpTimeoutException) {
            return new Judge0Exception(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Code execution service timed out. Please try again.",
                    ex);
        }
        return new Judge0Exception(
                HttpStatus.BAD_GATEWAY,
                "Failed to communicate with the code execution service.",
                ex);
    }
}
