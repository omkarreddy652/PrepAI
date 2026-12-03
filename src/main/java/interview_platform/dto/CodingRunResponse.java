package interview_platform.dto;

import java.util.List;

public class CodingRunResponse {

    private Integer questionId;
    private String programmingLanguage;
    private String executionStatus;
    private boolean customInputUsed;
    private Integer passedTestCases;
    private Integer totalTestCases;
    private Double executionTime;
    private String stdout;
    private String stderr;
    private String compileOutput;
    private String diagnostics;
    private List<VisibleTestCaseResult> testCaseResults;

    public CodingRunResponse() {
    }

    public Integer getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Integer questionId) {
        this.questionId = questionId;
    }

    public String getProgrammingLanguage() {
        return programmingLanguage;
    }

    public void setProgrammingLanguage(String programmingLanguage) {
        this.programmingLanguage = programmingLanguage;
    }

    public String getExecutionStatus() {
        return executionStatus;
    }

    public void setExecutionStatus(String executionStatus) {
        this.executionStatus = executionStatus;
    }

    public boolean isCustomInputUsed() {
        return customInputUsed;
    }

    public void setCustomInputUsed(boolean customInputUsed) {
        this.customInputUsed = customInputUsed;
    }

    public Integer getPassedTestCases() {
        return passedTestCases;
    }

    public void setPassedTestCases(Integer passedTestCases) {
        this.passedTestCases = passedTestCases;
    }

    public Integer getTotalTestCases() {
        return totalTestCases;
    }

    public void setTotalTestCases(Integer totalTestCases) {
        this.totalTestCases = totalTestCases;
    }

    public Double getExecutionTime() {
        return executionTime;
    }

    public void setExecutionTime(Double executionTime) {
        this.executionTime = executionTime;
    }

    public String getStdout() {
        return stdout;
    }

    public void setStdout(String stdout) {
        this.stdout = stdout;
    }

    public String getStderr() {
        return stderr;
    }

    public void setStderr(String stderr) {
        this.stderr = stderr;
    }

    public String getCompileOutput() {
        return compileOutput;
    }

    public void setCompileOutput(String compileOutput) {
        this.compileOutput = compileOutput;
    }

    public String getDiagnostics() {
        return diagnostics;
    }

    public void setDiagnostics(String diagnostics) {
        this.diagnostics = diagnostics;
    }

    public List<VisibleTestCaseResult> getTestCaseResults() {
        return testCaseResults;
    }

    public void setTestCaseResults(List<VisibleTestCaseResult> testCaseResults) {
        this.testCaseResults = testCaseResults;
    }

    public static class VisibleTestCaseResult {
        private Integer testCaseId;
        private String input;
        private String expectedOutput;
        private String actualOutput;
        private boolean passed;
        private String status;
        private Double executionTime;
        private String stderr;

        public VisibleTestCaseResult() {
        }

        public Integer getTestCaseId() {
            return testCaseId;
        }

        public void setTestCaseId(Integer testCaseId) {
            this.testCaseId = testCaseId;
        }

        public String getInput() {
            return input;
        }

        public void setInput(String input) {
            this.input = input;
        }

        public String getExpectedOutput() {
            return expectedOutput;
        }

        public void setExpectedOutput(String expectedOutput) {
            this.expectedOutput = expectedOutput;
        }

        public String getActualOutput() {
            return actualOutput;
        }

        public void setActualOutput(String actualOutput) {
            this.actualOutput = actualOutput;
        }

        public boolean isPassed() {
            return passed;
        }

        public void setPassed(boolean passed) {
            this.passed = passed;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public Double getExecutionTime() {
            return executionTime;
        }

        public void setExecutionTime(Double executionTime) {
            this.executionTime = executionTime;
        }

        public String getStderr() {
            return stderr;
        }

        public void setStderr(String stderr) {
            this.stderr = stderr;
        }
    }
}
