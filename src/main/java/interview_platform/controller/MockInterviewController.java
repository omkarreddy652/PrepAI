package interview_platform.controller;

import interview_platform.dto.MockInterviewQuestionResponse;
import interview_platform.dto.MockInterviewSessionResponse;
import interview_platform.dto.StartMockInterviewRequest;
import interview_platform.dto.SubmitInterviewAnswerRequest;
import interview_platform.service.InterviewSessionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mock-interviews")
public class MockInterviewController {

    private final InterviewSessionService sessionService;

    public MockInterviewController(InterviewSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/sessions")
    public ResponseEntity<MockInterviewSessionResponse> startSession(
            @Valid @RequestBody StartMockInterviewRequest request,
            Authentication authentication) {

        MockInterviewSessionResponse response =
                sessionService.startSession(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<MockInterviewSessionResponse>> getMySessionHistory(
            Authentication authentication) {

        List<MockInterviewSessionResponse> history =
                sessionService.getSessionHistory(authentication.getName());
        return ResponseEntity.ok(history);
    }

    @GetMapping("/sessions/{sessionId}")
    public ResponseEntity<MockInterviewSessionResponse> getSessionDetails(
            @PathVariable Integer sessionId,
            Authentication authentication) {

        MockInterviewSessionResponse response =
                sessionService.getSessionDetails(authentication.getName(), sessionId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/sessions/{sessionId}/questions/{questionOrder}/answer")
    public ResponseEntity<MockInterviewQuestionResponse> submitAnswer(
            @PathVariable Integer sessionId,
            @PathVariable Integer questionOrder,
            @Valid @RequestBody SubmitInterviewAnswerRequest request,
            Authentication authentication) {

        MockInterviewQuestionResponse response = sessionService.submitAnswer(
                authentication.getName(),
                sessionId,
                questionOrder,
                request.getAnswer());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/sessions/{sessionId}/questions/{questionOrder}/feedback")
    public ResponseEntity<MockInterviewQuestionResponse> getQuestionFeedback(
            @PathVariable Integer sessionId,
            @PathVariable Integer questionOrder,
            Authentication authentication) {

        MockInterviewQuestionResponse response = sessionService.getQuestionFeedback(
                authentication.getName(),
                sessionId,
                questionOrder);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/responses/{responseId}")
    public ResponseEntity<MockInterviewQuestionResponse> getResponseById(
            @PathVariable Integer responseId,
            Authentication authentication) {

        MockInterviewQuestionResponse response = sessionService.getResponseById(
                authentication.getName(),
                responseId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/sessions/{sessionId}/complete")
    public ResponseEntity<MockInterviewSessionResponse> completeSession(
            @PathVariable Integer sessionId,
            Authentication authentication) {

        MockInterviewSessionResponse response = sessionService.completeSession(
                authentication.getName(),
                sessionId);
        return ResponseEntity.ok(response);
    }
}
