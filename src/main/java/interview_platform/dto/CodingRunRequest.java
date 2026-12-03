package interview_platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class CodingRunRequest {

    @NotBlank(message = "Programming language is required.")
    @Pattern(
            regexp = "(?i)^\\s*(java|python|c|c\\+\\+)\\s*$",
            message = "Supported languages are Java, Python, C, and C++."
    )
    private String programmingLanguage;

    @NotBlank(message = "Source code cannot be empty.")
    @Size(max = 50000, message = "Source code cannot exceed 50000 characters.")
    private String sourceCode;

    @Size(max = 10000, message = "Custom input cannot exceed 10000 characters.")
    private String customInput;

    public CodingRunRequest() {
    }

    public String getProgrammingLanguage() {
        return programmingLanguage;
    }

    public void setProgrammingLanguage(String programmingLanguage) {
        this.programmingLanguage = programmingLanguage;
    }

    public String getSourceCode() {
        return sourceCode;
    }

    public void setSourceCode(String sourceCode) {
        this.sourceCode = sourceCode;
    }

    public String getCustomInput() {
        return customInput;
    }

    public void setCustomInput(String customInput) {
        this.customInput = customInput;
    }
}
