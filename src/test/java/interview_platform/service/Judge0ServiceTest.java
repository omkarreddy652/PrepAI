package interview_platform.service;

import interview_platform.exception.Judge0Exception;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import java.net.SocketTimeoutException;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class Judge0ServiceTest {

    @Test
    void languageMappingSupportsJavaPythonCAndCppAndRejectsInvalid() {
        Judge0Service service = new Judge0Service(RestClient.builder().baseUrl("https://ce.judge0.com").build(), 0, 3);

        assertEquals(100, service.getLanguageId("Python"));
        assertEquals(91, service.getLanguageId("java"));
        assertEquals(103, service.getLanguageId(" C "));
        assertEquals(105, service.getLanguageId("C++"));

        assertThrows(IllegalArgumentException.class, () -> service.getLanguageId("Ruby"));
        assertThrows(IllegalArgumentException.class, () -> service.getLanguageId(" "));
    }

    @Test
    void executeCodePollsUntilTerminalStatus() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://ce.judge0.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        Judge0Service service = new Judge0Service(builder.build(), 0, 5);

        server.expect(requestTo("https://ce.judge0.com/submissions?base64_encoded=false&wait=false"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{\"token\":\"tok-123\"}", MediaType.APPLICATION_JSON));

        server.expect(requestTo("https://ce.judge0.com/submissions/tok-123?base64_encoded=false"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("{\"status\":{\"id\":2,\"description\":\"Processing\"}}", MediaType.APPLICATION_JSON));

        server.expect(requestTo("https://ce.judge0.com/submissions/tok-123?base64_encoded=false"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("{\"status\":{\"id\":3,\"description\":\"Accepted\"},\"stdout\":\"30\\n\",\"time\":\"0.012\"}", MediaType.APPLICATION_JSON));

        JsonNode result = service.executeCode("print(sum(map(int, input().split())))", 100, "10 20");

        assertEquals(3, result.get("status").get("id").asInt());
        assertEquals("30\n", result.get("stdout").asString());
        server.verify();
    }

    @Test
    void rateLimit429ThrowsJudge0ExceptionWithTooManyRequests() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://ce.judge0.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        Judge0Service service = new Judge0Service(builder.build(), 0, 2);

        server.expect(requestTo("https://ce.judge0.com/submissions?base64_encoded=false&wait=false"))
                .andRespond(withTooManyRequests());

        Judge0Exception ex = assertThrows(Judge0Exception.class, () ->
                service.executeCode("print(1)", 100, ""));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        server.verify();
    }

    @Test
    void upstream503ThrowsServiceUnavailable() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://ce.judge0.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        Judge0Service service = new Judge0Service(builder.build(), 0, 2);

        server.expect(requestTo("https://ce.judge0.com/submissions?base64_encoded=false&wait=false"))
                .andRespond(withServiceUnavailable());

        Judge0Exception ex = assertThrows(Judge0Exception.class, () ->
                service.executeCode("print(1)", 100, ""));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
        server.verify();
    }

    @Test
    void upstream500OnPollThrowsBadGateway() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://ce.judge0.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        Judge0Service service = new Judge0Service(builder.build(), 0, 2);

        server.expect(requestTo("https://ce.judge0.com/submissions?base64_encoded=false&wait=false"))
                .andRespond(withSuccess("{\"token\":\"tok-err\"}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://ce.judge0.com/submissions/tok-err?base64_encoded=false"))
                .andRespond(withServerError());

        Judge0Exception ex = assertThrows(Judge0Exception.class, () ->
                service.executeCode("print(1)", 100, ""));

        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        server.verify();
    }

    @Test
    void networkTimeoutThrowsGatewayTimeout() {
        ClientHttpRequestFactory timeoutFactory = (uri, httpMethod) -> {
            throw new SocketTimeoutException("Read timed out");
        };
        RestClient client = RestClient.builder()
                .baseUrl("https://ce.judge0.com")
                .requestFactory(timeoutFactory)
                .build();
        Judge0Service service = new Judge0Service(client, 0, 2);

        Judge0Exception ex = assertThrows(Judge0Exception.class, () ->
                service.executeCode("print(1)", 100, ""));

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, ex.getStatus());
    }

    @Test
    void exhaustedPollingThrowsGatewayTimeout() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://ce.judge0.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        Judge0Service service = new Judge0Service(builder.build(), 0, 2);

        server.expect(requestTo("https://ce.judge0.com/submissions?base64_encoded=false&wait=false"))
                .andRespond(withSuccess("{\"token\":\"tok-slow\"}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://ce.judge0.com/submissions/tok-slow?base64_encoded=false"))
                .andRespond(withSuccess("{\"status\":{\"id\":1}}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://ce.judge0.com/submissions/tok-slow?base64_encoded=false"))
                .andRespond(withSuccess("{\"status\":{\"id\":2}}", MediaType.APPLICATION_JSON));

        Judge0Exception ex = assertThrows(Judge0Exception.class, () ->
                service.executeCode("print(1)", 100, ""));

        assertEquals(HttpStatus.GATEWAY_TIMEOUT, ex.getStatus());
        server.verify();
    }
}
