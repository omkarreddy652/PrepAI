
package interview_platform.repository;

import interview_platform.entity.AptitudeTest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AptitudeTestRepository
        extends JpaRepository<AptitudeTest, Integer> {

    List<AptitudeTest> findAllByOrderByTestIdAsc();

    List<AptitudeTest> findByCategoryIgnoreCase(String category);

    List<AptitudeTest> findByCategoryIgnoreCaseOrderByTestIdAsc(String category);

    List<AptitudeTest> findByOrderByCreatedAtDesc();
}
