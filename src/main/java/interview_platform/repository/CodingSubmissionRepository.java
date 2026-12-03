package interview_platform.repository;

import interview_platform.dto.AnalyticsProjections.CodingSubmissionSummaryView;
import interview_platform.entity.CodingSubmission;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingSubmissionRepository
        extends JpaRepository<CodingSubmission, Integer> {

    @EntityGraph(attributePaths = {"codingQuestion"})
    List<CodingSubmission> findByUserUserIdOrderBySubmittedAtDesc(Integer userId);

    @EntityGraph(attributePaths = {"codingQuestion"})
    List<CodingSubmission> findByCodingQuestionQuestionIdOrderBySubmittedAtDesc(
            Integer questionId);

    @Query("""
            SELECT s.submissionId AS submissionId,
                   s.codingQuestion.questionId AS questionId,
                   s.programmingLanguage AS programmingLanguage,
                   s.legacyLanguage AS legacyLanguage,
                   s.executionStatus AS executionStatus,
                   s.legacyStatus AS legacyStatus,
                   s.submittedAt AS submittedAt
            FROM CodingSubmission s
            WHERE s.user.userId = :userId
            ORDER BY s.submittedAt DESC, s.submissionId DESC
            """)
    List<CodingSubmissionSummaryView> findAnalyticsSummariesByUserId(@Param("userId") Integer userId);
}