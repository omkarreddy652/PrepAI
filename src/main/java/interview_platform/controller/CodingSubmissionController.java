package interview_platform.controller;

import interview_platform.dto.CodingRunRequest;
import interview_platform.dto.CodingRunResponse;
import interview_platform.dto.CodingSubmissionRequest;
import interview_platform.dto.CodingSubmissionResponse;
import interview_platform.entity.CodingSubmission;
import interview_platform.entity.User;
import interview_platform.repository.UserRepository;
import interview_platform.service.CodingSubmissionService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/coding")
public class CodingSubmissionController {

    private final CodingSubmissionService submissionService;
    private final UserRepository userRepository;

    public CodingSubmissionController(
            CodingSubmissionService submissionService,
            UserRepository userRepository) {

        this.submissionService = submissionService;
        this.userRepository = userRepository;
    }

    // Submit code for a coding question
    @PostMapping("/questions/{questionId}/submit")
    public CodingSubmissionResponse submitCode(
            @PathVariable Integer questionId,
            @Valid @RequestBody CodingSubmissionRequest request,
            Authentication authentication) {

        String email = authentication.getName();

        CodingSubmission submission = submissionService.saveSubmission(
                questionId,
                email,
                request.getProgrammingLanguage(),
                request.getSourceCode());

        return mapSubmissionToResponse(submission);
    }

    // Dry-run code against visible test cases or optional custom input without persisting a submission
    @PostMapping("/questions/{questionId}/run")
    public CodingRunResponse runCode(
            @PathVariable Integer questionId,
            @Valid @RequestBody CodingRunRequest request,
            Authentication authentication) {

        String email = authentication.getName();
        return submissionService.runCode(questionId, email, request);
    }

    // Get submission history of the logged-in student
    @GetMapping("/submissions")
    public List<CodingSubmissionResponse> getMySubmissions(
            Authentication authentication) {

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        return submissionService
                .getStudentSubmissions(user.getUserId())
                .stream()
                .map(this::mapSubmissionToResponse)
                .toList();
    }

    // Convert submission entity into response DTO (preserving legacy fallback values)
    private CodingSubmissionResponse mapSubmissionToResponse(CodingSubmission submission) {
        CodingSubmissionResponse response = new CodingSubmissionResponse();

        response.setSubmissionId(submission.getSubmissionId());
        response.setQuestionId(submission.getCodingQuestion().getQuestionId());

        String effectiveLanguage = (submission.getProgrammingLanguage() != null
                && !submission.getProgrammingLanguage().isBlank())
                ? submission.getProgrammingLanguage()
                : submission.getLegacyLanguage();
        response.setProgrammingLanguage(effectiveLanguage);

        String effectiveStatus = (submission.getExecutionStatus() != null
                && !submission.getExecutionStatus().isBlank())
                ? submission.getExecutionStatus()
                : submission.getLegacyStatus();
        response.setExecutionStatus(effectiveStatus);

        response.setPassedTestCases(submission.getPassedTestCases());
        response.setTotalTestCases(submission.getTotalTestCases());
        response.setExecutionTime(submission.getExecutionTime());
        response.setDiagnostics(submission.getDiagnostics());
        response.setSubmittedAt(submission.getSubmittedAt());

        return response;
    }
}
