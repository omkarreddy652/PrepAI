package interview_platform.repository;

import interview_platform.entity.ResumeAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ResumeAnalysisRepository
        extends JpaRepository<ResumeAnalysis, Integer> {

    Optional<ResumeAnalysis> findByResumeResumeId(Integer resumeId);
}