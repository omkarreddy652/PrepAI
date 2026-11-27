package interview_platform.service;

import interview_platform.entity.Resume;
import interview_platform.entity.ResumeAnalysis;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.util.Map;
import java.util.Optional;

@Service
public class ResumeAnalysisService {

    private final ResumeAnalysisRepository analysisRepository;
    private final ResumeRepository resumeRepository;
    private final PdfTextExtractorService pdfTextExtractorService;
    private final AtsScoringService atsScoringService;

    public ResumeAnalysisService(
            ResumeAnalysisRepository analysisRepository,
            ResumeRepository resumeRepository,
            PdfTextExtractorService pdfTextExtractorService,
            AtsScoringService atsScoringService) {

        this.analysisRepository = analysisRepository;
        this.resumeRepository = resumeRepository;
        this.pdfTextExtractorService = pdfTextExtractorService;
        this.atsScoringService = atsScoringService;
    }

    @Transactional
    public Map<String, Object> analyzeResume(
            Integer resumeId,
            Integer userId,
            String selectedRole) throws IOException {

        Resume resume = resumeRepository
                .findByResumeIdAndUserUserId(resumeId, userId)
                .orElseThrow(() ->
                        new ResumeNotFoundException(
                                "Resume not found for this student."));

        if (resume.getFileName() == null
                || !resume.getFileName().toLowerCase()
                        .endsWith(".pdf")) {
            throw new IllegalArgumentException(
                    "ATS analysis currently supports PDF resumes only.");
        }

        if (resume.getFilePath() == null
                || resume.getFilePath().isBlank()) {
            throw new IllegalArgumentException(
                    "The resume file path is missing.");
        }

        String extractedText =
                pdfTextExtractorService.extractText(resume.getFilePath());

        Map<String, Object> result =
                atsScoringService.analyze(extractedText, selectedRole);

        ResumeAnalysis analysis = analysisRepository
                .findByResumeResumeId(resumeId)
                .orElseGet(ResumeAnalysis::new);

        analysis.setResume(resume);
        analysis.setAtsScore((Double) result.get("atsScore"));
        analysis.setSkillsFound((String) result.get("skillsFound"));
        analysis.setMissingSkills((String) result.get("missingSkills"));
        analysis.setStrengths((String) result.get("strengths"));
        analysis.setWeaknesses((String) result.get("weaknesses"));
        analysis.setSuggestions((String) result.get("suggestions"));
        analysis.setAnalyzedAt(java.time.LocalDateTime.now());

        ResumeAnalysis savedAnalysis =
                analysisRepository.save(analysis);

        result.put("analysisId", savedAnalysis.getAnalysisId());
        result.put("resumeId", resume.getResumeId());
        result.put("fileName", resume.getFileName());
        result.put("analyzedAt", savedAnalysis.getAnalyzedAt());

        return result;
    }

    public Optional<ResumeAnalysis> getAnalysisByResumeId(
            Integer resumeId) {

        return analysisRepository.findByResumeResumeId(resumeId);
    }

    public static class ResumeNotFoundException
            extends RuntimeException {

        public ResumeNotFoundException(String message) {
            super(message);
        }
    }
}