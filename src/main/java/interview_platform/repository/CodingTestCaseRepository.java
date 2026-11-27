package interview_platform.repository;

import interview_platform.entity.CodingTestCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingTestCaseRepository
        extends JpaRepository<CodingTestCase, Integer> {

    List<CodingTestCase> findByCodingQuestionQuestionId(Integer questionId);

}