
package interview_platform.repository;

import interview_platform.entity.ResumeAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeAnalysisRepository
        extends JpaRepository<ResumeAnalysis, Integer> {

    Optional<ResumeAnalysis> findFirstByResume_ResumeIdOrderByAnalyzedAtDesc(Integer resumeId);

    List<ResumeAnalysis> findAllByResume_ResumeIdOrderByAnalyzedAtDesc(Integer resumeId);
}
