package interview_platform.repository;

import interview_platform.dto.AnalyticsProjections.ResumeAnalysisSummaryView;
import interview_platform.entity.ResumeAnalysis;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResumeAnalysisRepository
        extends JpaRepository<ResumeAnalysis, Integer> {

    @EntityGraph(attributePaths = {"resume"})
    Optional<ResumeAnalysis> findFirstByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(Integer resumeId);

    @EntityGraph(attributePaths = {"resume"})
    List<ResumeAnalysis> findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(Integer resumeId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM ResumeAnalysis ra WHERE ra.resume.resumeId = :resumeId")
    void deleteByResumeId(@Param("resumeId") Integer resumeId);

    @Query("""
            SELECT a.analysisId AS analysisId,
                   r.resumeId AS resumeId,
                   r.fileName AS fileName,
                   a.selectedRole AS selectedRole,
                   a.atsScore AS atsScore,
                   a.analyzedAt AS analyzedAt
            FROM ResumeAnalysis a
            JOIN a.resume r
            WHERE r.user.userId = :userId
            ORDER BY a.analyzedAt DESC, a.analysisId DESC
            """)
    List<ResumeAnalysisSummaryView> findAnalyticsSummariesByUserId(@Param("userId") Integer userId);
}
