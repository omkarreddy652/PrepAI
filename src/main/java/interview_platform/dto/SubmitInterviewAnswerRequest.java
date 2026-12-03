package interview_platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class SubmitInterviewAnswerRequest {

    @NotBlank(message = "Answer text is required.")
    @Size(max = 10000, message = "Answer must not exceed 10000 characters.")
    private String answer;

    public String getAnswer() {
        return answer;
    }

    public void setAnswer(String answer) {
        this.answer = answer;
    }
}
