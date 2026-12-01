
package interview_platform.service;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Service
public class Judge0Service {

    private final RestClient restClient;

    public Judge0Service(
            @Value("${judge0.base-url:https://ce.judge0.com}")
            String baseUrl) {

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .build();
    }

    public JsonNode executeCode(
            String sourceCode,
            Integer languageId,
            String input) {

        if (sourceCode == null || sourceCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Source code cannot be empty.");
        }

        if (languageId == null) {
            throw new IllegalArgumentException(
                    "Programming language is required.");
        }

        Map<String, Object> request = Map.of(
                "source_code", sourceCode,
                "language_id", languageId,
                "stdin", input == null ? "" : input
        );

        JsonNode submission = restClient.post()
                .uri("/submissions?base64_encoded=false&wait=false")
                .body(request)
                .retrieve()
                .body(JsonNode.class);

        if (submission == null || !submission.has("token")) {
            throw new RuntimeException(
                    "Judge0 did not return a submission token.");
        }

        String token = submission.get("token").asText();

        for (int attempt = 0; attempt < 30; attempt++) {

            try {
                Thread.sleep(1000);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();

                throw new RuntimeException(
                        "Judge0 execution was interrupted.",
                        exception);
            }

            JsonNode result = restClient.get()
                    .uri(
                            "/submissions/{token}?base64_encoded=false",
                            token
                    )
                    .retrieve()
                    .body(JsonNode.class);

            if (result == null || !result.has("status")) {
                throw new RuntimeException(
                        "Invalid response received from Judge0.");
            }

            int statusId = result.get("status")
                    .get("id")
                    .asInt();

            // Status IDs 1 and 2 mean queued or processing.
            // Any status ID greater than 2 is terminal.
            if (statusId > 2) {
                return result;
            }
        }

        throw new RuntimeException(
                "Judge0 execution timed out while waiting for a result.");
    }

    public Integer getLanguageId(String language) {

        if (language == null) {
            throw new IllegalArgumentException(
                    "Programming language is required.");
        }

        return switch (language.trim().toLowerCase()) {
            case "python" -> 100;
            case "java" -> 91;
            case "c" -> 103;
            case "c++" -> 105;
            default -> throw new IllegalArgumentException(
                    "Unsupported programming language: " + language);
        };
    }
}
