package interview_platform.repository;

import interview_platform.entity.InterviewResponse;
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
public interface InterviewResponseRepository
        extends JpaRepository<InterviewResponse, Integer> {

    List<InterviewResponse> findByInterviewSessionSessionIdOrderByQuestionOrderAscResponseIdAsc(
            Integer sessionId);

    Optional<InterviewResponse> findByInterviewSessionSessionIdAndQuestionOrder(
            Integer sessionId,
            Integer questionOrder);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM InterviewResponse r WHERE r.interviewSession.sessionId = :sessionId AND r.questionOrder = :questionOrder")
    Optional<InterviewResponse> findForUpdateBySessionIdAndQuestionOrder(
            @Param("sessionId") Integer sessionId,
            @Param("questionOrder") Integer questionOrder);

    @EntityGraph(attributePaths = {"interviewSession", "interviewSession.user"})
    Optional<InterviewResponse> findWithSessionByResponseId(Integer responseId);
}
