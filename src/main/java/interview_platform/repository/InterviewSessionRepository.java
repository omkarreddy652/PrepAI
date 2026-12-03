package interview_platform.repository;

import interview_platform.dto.AnalyticsProjections.InterviewSessionSummaryView;
import interview_platform.entity.InterviewSession;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InterviewSessionRepository
        extends JpaRepository<InterviewSession, Integer> {

    List<InterviewSession> findByUserUserIdOrderByStartedAtDesc(Integer userId);

    @EntityGraph(attributePaths = {"user"})
    Optional<InterviewSession> findWithUserBySessionId(Integer sessionId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM InterviewSession s WHERE s.sessionId = :sessionId")
    Optional<InterviewSession> findForUpdateBySessionId(@Param("sessionId") Integer sessionId);

    @Query("""
            SELECT s.sessionId AS sessionId,
                   s.interviewCategory AS interviewCategory,
                   s.jobRole AS jobRole,
                   s.difficulty AS difficulty,
                   s.totalQuestions AS totalQuestions,
                   s.completedQuestions AS completedQuestions,
                   s.overallScore AS overallScore,
                   s.status AS status,
                   s.startedAt AS startedAt,
                   s.completedAt AS completedAt
            FROM InterviewSession s
            WHERE s.user.userId = :userId
            ORDER BY COALESCE(s.completedAt, s.startedAt) DESC, s.sessionId DESC
            """)
    List<InterviewSessionSummaryView> findAnalyticsSummariesByUserId(@Param("userId") Integer userId);
}
