package interview_platform.repository;

import interview_platform.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeRepository
        extends JpaRepository<Resume, Integer> {

    // Get all resumes belonging to a student
    List<Resume> findByUserUserId(Integer userId);

    // Get a resume only if it belongs to the specified student
    Optional<Resume> findByResumeIdAndUserUserId(
            Integer resumeId,
            Integer userId
    );
}