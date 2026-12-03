package interview_platform.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.Map;

public class AptitudeTestSubmitRequest {

    @NotBlank(message = "Attempt ID is required.")
    private String attemptId;

    private Map<Integer, String> answers;
    private Boolean timedOut = false;

    public String getAttemptId() {
        return attemptId;
    }

    public void setAttemptId(String attemptId) {
        this.attemptId = attemptId;
    }

    public Map<Integer, String> getAnswers() {
        return answers;
    }

    public void setAnswers(Map<Integer, String> answers) {
        this.answers = answers;
    }

    public Boolean getTimedOut() {
        return timedOut;
    }

    public void setTimedOut(Boolean timedOut) {
        this.timedOut = timedOut;
    }
}
