package interview_platform.service;

import interview_platform.entity.Resume;
import interview_platform.repository.ResumeRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ResumeService {

    private final ResumeRepository resumeRepository;

    public ResumeService(ResumeRepository resumeRepository) {
        this.resumeRepository = resumeRepository;
    }

    // Save an uploaded resume
    public Resume saveResume(Resume resume) {
        return resumeRepository.save(resume);
    }

    // Get all resumes belonging to a student
    public List<Resume> getResumesByUserId(Integer userId) {
        return resumeRepository.findByUserUserId(userId);
    }

    // Get a specific resume only if it belongs to the student
    public Optional<Resume> getResumeByIdAndUserId(
            Integer resumeId,
            Integer userId) {

        return resumeRepository
                .findByResumeIdAndUserUserId(resumeId, userId);
    }
}