package interview_platform.repository;

import interview_platform.dto.AnalyticsProjections.ResumeSummaryView;
import interview_platform.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResumeRepository
        extends JpaRepository<Resume, Integer> {

    // Get all resumes belonging to a student, newest first
    List<Resume> findByUserUserIdOrderByUploadedAtDescResumeIdDesc(Integer userId);

    // Preserve legacy finder signature if needed internally
    List<Resume> findByUserUserId(Integer userId);

    // Get a resume only if it belongs to the specified student
    Optional<Resume> findByResumeIdAndUserUserId(
            Integer resumeId,
            Integer userId
    );

    @Query("""
            SELECT r.resumeId AS resumeId,
                   r.fileName AS fileName,
                   r.uploadedAt AS uploadedAt
            FROM Resume r
            WHERE r.user.userId = :userId
            ORDER BY r.uploadedAt DESC, r.resumeId DESC
            """)
    List<ResumeSummaryView> findAnalyticsSummariesByUserId(@Param("userId") Integer userId);
}
