package interview_platform.repository;

import interview_platform.dto.AnalyticsProjections.AptitudeResultSummaryView;
import interview_platform.entity.AptitudeTestResult;
import interview_platform.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AptitudeTestResultRepository
        extends JpaRepository<AptitudeTestResult, Integer> {

    @EntityGraph(attributePaths = {"aptitudeTest", "attempt"})
    List<AptitudeTestResult> findByUserOrderByCompletedAtDesc(User user);

    @EntityGraph(attributePaths = {"aptitudeTest", "attempt"})
    List<AptitudeTestResult> findByUserUserIdOrderByCompletedAtDesc(
            Integer userId);

    Optional<AptitudeTestResult> findByAttemptAttemptId(String attemptId);

    @Query("""
            SELECT r.resultId AS resultId,
                   t.testId AS testId,
                   t.title AS testTitle,
                   t.category AS category,
                   r.score AS score,
                   r.completedAt AS completedAt
            FROM AptitudeTestResult r
            JOIN r.aptitudeTest t
            WHERE r.user.userId = :userId
            ORDER BY r.completedAt DESC, r.resultId DESC
            """)
    List<AptitudeResultSummaryView> findAnalyticsSummariesByUserId(@Param("userId") Integer userId);
}
