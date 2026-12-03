package interview_platform.repository;

import interview_platform.entity.AptitudeQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AptitudeQuestionRepository
        extends JpaRepository<AptitudeQuestion, Integer> {

    List<AptitudeQuestion> findByAptitudeTestTestId(Integer testId);

    List<AptitudeQuestion> findByAptitudeTestTestIdOrderByQuestionIdAsc(Integer testId);

    List<AptitudeQuestion> findByAptitudeTestTestIdAndDifficultyIgnoreCase(
            Integer testId,
            String difficulty);

    List<AptitudeQuestion> findByAptitudeTestTestIdAndDifficultyIgnoreCaseOrderByQuestionIdAsc(
            Integer testId,
            String difficulty);

    long countByAptitudeTestTestId(Integer testId);
}
