package interview_platform.repository;

import interview_platform.entity.AptitudeAttempt;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AptitudeAttemptRepository
        extends JpaRepository<AptitudeAttempt, String> {

    @EntityGraph(attributePaths = {"aptitudeTest", "user"})
    Optional<AptitudeAttempt> findWithDetailsByAttemptId(String attemptId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM AptitudeAttempt a WHERE a.attemptId = :attemptId")
    Optional<AptitudeAttempt> findForUpdateByAttemptId(@Param("attemptId") String attemptId);
}
