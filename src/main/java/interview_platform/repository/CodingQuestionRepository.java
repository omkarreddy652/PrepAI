package interview_platform.repository;

import interview_platform.entity.CodingQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingQuestionRepository
        extends JpaRepository<CodingQuestion, Integer> {

    List<CodingQuestion> findByDifficultyIgnoreCase(String difficulty);

    List<CodingQuestion> findByCategoryIgnoreCase(String category);

    List<CodingQuestion> findByOrderByCreatedAtDesc();
}