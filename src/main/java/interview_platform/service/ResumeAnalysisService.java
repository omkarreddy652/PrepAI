package interview_platform.service;

import interview_platform.entity.Resume;
import interview_platform.entity.ResumeAnalysis;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
public class ResumeAnalysisService {

    private final ResumeAnalysisRepository analysisRepository;
    private final ResumeRepository resumeRepository;
    private final ResumeService resumeService;
    private final PdfTextExtractorService pdfTextExtractorService;
    private final AtsScoringService atsScoringService;

    public ResumeAnalysisService(
            ResumeAnalysisRepository analysisRepository,
            ResumeRepository resumeRepository,
            ResumeService resumeService,
            PdfTextExtractorService pdfTextExtractorService,
            AtsScoringService atsScoringService) {
        this.analysisRepository = analysisRepository;
        this.resumeRepository = resumeRepository;
        this.resumeService = resumeService;
        this.pdfTextExtractorService = pdfTextExtractorService;
        this.atsScoringService = atsScoringService;
    }

    @Transactional
    public Map<String, Object> analyzeResume(
            Integer resumeId,
            Integer userId,
            String selectedRole,
            String jobDescription) throws IOException {

        if (resumeId == null || resumeId <= 0) {
            throw new IllegalArgumentException("Resume ID must be a positive integer.");
        }

        Resume resume = resumeRepository
                .findByResumeIdAndUserUserId(resumeId, userId)
                .orElseThrow(() -> new ResumeNotFoundException(
                        "Resume not found for this student."));

        if (resume.getFileName() == null
                || !resume.getFileName().toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF resumes can be analysed.");
        }

        Path pdfPath = resumeService.resolveReadablePdfPath(resume)
                .orElseThrow(() -> new ResumeNotFoundException(
                        "Resume PDF file is missing. Please upload it again."));

        String extractedText = pdfTextExtractorService.extractText(pdfPath);

        Map<String, Object> result = atsScoringService.analyze(
                extractedText, selectedRole, jobDescription);

        // Always create a new record. Do not overwrite previous analyses.
        ResumeAnalysis analysis = new ResumeAnalysis();
        analysis.setResume(resume);
        analysis.setSelectedRole(
                selectedRole == null || selectedRole.isBlank()
                        ? null
                        : selectedRole.trim());
        analysis.setJobDescription(
                jobDescription == null || jobDescription.isBlank()
                        ? null
                        : jobDescription.trim());

        analysis.setAtsScore((Double) result.get("atsScore"));
        analysis.setSkillsFound((String) result.get("skillsFound"));
        analysis.setMissingSkills((String) result.get("missingSkills"));
        analysis.setStrengths((String) result.get("strengths"));
        analysis.setWeaknesses((String) result.get("weaknesses"));
        analysis.setSuggestions((String) result.get("suggestions"));
        analysis.setAnalyzedAt(LocalDateTime.now());

        ResumeAnalysis savedAnalysis = analysisRepository.save(analysis);

        result.put("analysisId", savedAnalysis.getAnalysisId());
        result.put("resumeId", resume.getResumeId());
        result.put("fileName", resume.getFileName());
        result.put("jobDescription", savedAnalysis.getJobDescription());
        result.put("analyzedAt", savedAnalysis.getAnalyzedAt());

        return result;
    }

    @Transactional(readOnly = true)
    public Optional<ResumeAnalysis> getAnalysisByResumeId(Integer resumeId) {
        return analysisRepository
                .findFirstByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(resumeId);
    }

    @Transactional(readOnly = true)
    public List<ResumeAnalysis> getAnalysisHistoryByResumeId(Integer resumeId) {
        return analysisRepository
                .findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(resumeId);
    }

    public static class ResumeNotFoundException extends RuntimeException {
        public ResumeNotFoundException(String message) {
            super(message);
        }
    }
}
