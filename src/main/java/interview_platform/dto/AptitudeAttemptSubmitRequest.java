package interview_platform.dto;

import java.util.Map;

public class AptitudeAttemptSubmitRequest {

    private Map<Integer, String> answers;
    private Boolean timedOut = false;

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
