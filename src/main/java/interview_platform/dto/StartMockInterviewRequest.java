package interview_platform.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class StartMockInterviewRequest {

    @NotBlank(message = "Interview category is required.")
    @Size(max = 100, message = "Interview category must not exceed 100 characters.")
    private String interviewCategory;

    @NotBlank(message = "Job role is required.")
    @Size(max = 150, message = "Job role must not exceed 150 characters.")
    private String jobRole;

    @NotBlank(message = "Difficulty is required.")
    private String difficulty;

    @Min(value = 5, message = "Duration must be at least 5 minutes.")
    @Max(value = 120, message = "Duration cannot exceed 120 minutes.")
    private Integer durationMinutes = 15;

    @Min(value = 1, message = "Question count must be at least 1.")
    @Max(value = 10, message = "Question count cannot exceed 10.")
    private Integer questionCount = 5;

    public String getInterviewCategory() {
        return interviewCategory;
    }

    public void setInterviewCategory(String interviewCategory) {
        this.interviewCategory = interviewCategory;
    }

    public String getJobRole() {
        return jobRole;
    }

    public void setJobRole(String jobRole) {
        this.jobRole = jobRole;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public Integer getQuestionCount() {
        return questionCount;
    }

    public void setQuestionCount(Integer questionCount) {
        this.questionCount = questionCount;
    }
}
