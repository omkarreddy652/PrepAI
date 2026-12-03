package interview_platform.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Lightweight Spring Data read-only projections for user-scoped analytics queries.
 * Excludes large text/CLOB/BLOB columns and internal filesystem paths.
 */
public final class AnalyticsProjections {

    private AnalyticsProjections() {
    }

    public interface CodingQuestionSummaryView {
        Integer getQuestionId();
        String getTitle();
        String getDifficulty();
        String getEffectiveCategory();
    }

    public interface CodingSubmissionSummaryView {
        Integer getSubmissionId();
        Integer getQuestionId();
        String getProgrammingLanguage();
        String getLegacyLanguage();
        String getExecutionStatus();
        String getLegacyStatus();
        LocalDateTime getSubmittedAt();
    }

    public interface AptitudeResultSummaryView {
        Integer getResultId();
        Integer getTestId();
        String getTestTitle();
        String getCategory();
        BigDecimal getScore();
        LocalDateTime getCompletedAt();
    }

    public interface InterviewSessionSummaryView {
        Integer getSessionId();
        String getInterviewCategory();
        String getJobRole();
        String getDifficulty();
        Integer getTotalQuestions();
        Integer getCompletedQuestions();
        BigDecimal getOverallScore();
        String getStatus();
        LocalDateTime getStartedAt();
        LocalDateTime getCompletedAt();
    }

    public interface ResumeSummaryView {
        Integer getResumeId();
        String getFileName();
        LocalDateTime getUploadedAt();
    }

    public interface ResumeAnalysisSummaryView {
        Integer getAnalysisId();
        Integer getResumeId();
        String getFileName();
        String getSelectedRole();
        Double getAtsScore();
        LocalDateTime getAnalyzedAt();
    }
}
