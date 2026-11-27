
package interview_platform.repository;

import interview_platform.entity.AptitudeTestResult;
import interview_platform.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AptitudeTestResultRepository
        extends JpaRepository<AptitudeTestResult, Integer> {

    List<AptitudeTestResult> findByUserOrderByCompletedAtDesc(User user);

    List<AptitudeTestResult> findByUserUserIdOrderByCompletedAtDesc(
            Integer userId);

}
