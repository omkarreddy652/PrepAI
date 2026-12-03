package interview_platform.dto;

import jakarta.validation.constraints.Size;

public class ResumeAnalyzeRequest {

    @Size(max = 150, message = "Role must not exceed 150 characters.")
    private String role;

    @Size(max = 20000, message = "Job description must not exceed 20,000 characters.")
    private String jobDescription;

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getJobDescription() {
        return jobDescription;
    }

    public void setJobDescription(String jobDescription) {
        this.jobDescription = jobDescription;
    }
}
