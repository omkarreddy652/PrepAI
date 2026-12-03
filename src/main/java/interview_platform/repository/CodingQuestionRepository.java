package interview_platform.repository;

import interview_platform.dto.AnalyticsProjections.CodingQuestionSummaryView;
import interview_platform.entity.CodingQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingQuestionRepository
        extends JpaRepository<CodingQuestion, Integer> {

    List<CodingQuestion> findByDifficultyIgnoreCase(String difficulty);

    @Query("""
            SELECT q FROM CodingQuestion q
            WHERE LOWER(CASE
                WHEN q.category IS NOT NULL AND TRIM(q.category) <> '' THEN TRIM(q.category)
                ELSE TRIM(COALESCE(q.topic, ''))
            END) = LOWER(TRIM(:category))
            """)
    List<CodingQuestion> findByCategoryIgnoreCase(@Param("category") String category);

    List<CodingQuestion> findByOrderByCreatedAtDesc();

    @Query("""
            SELECT q.questionId AS questionId,
                   q.title AS title,
                   q.difficulty AS difficulty,
                   CASE
                       WHEN q.category IS NOT NULL AND TRIM(q.category) <> '' THEN TRIM(q.category)
                       ELSE TRIM(COALESCE(q.topic, ''))
                   END AS effectiveCategory
            FROM CodingQuestion q
            ORDER BY q.questionId ASC
            """)
    List<CodingQuestionSummaryView> findAllCatalogSummaries();
}
