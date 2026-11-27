package interview_platform.repository;

import interview_platform.entity.CodingSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingSubmissionRepository
        extends JpaRepository<CodingSubmission, Integer> {

    List<CodingSubmission> findByUserUserIdOrderBySubmittedAtDesc(Integer userId);

    List<CodingSubmission> findByCodingQuestionQuestionIdOrderBySubmittedAtDesc(
            Integer questionId);
}