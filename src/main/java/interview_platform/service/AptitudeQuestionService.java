
package interview_platform.service;

import interview_platform.entity.AptitudeQuestion;
import interview_platform.entity.AptitudeTest;
import interview_platform.repository.AptitudeQuestionRepository;
import interview_platform.repository.AptitudeTestRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AptitudeQuestionService {

    private final AptitudeQuestionRepository questionRepository;
    private final AptitudeTestRepository testRepository;

    public AptitudeQuestionService(
            AptitudeQuestionRepository questionRepository,
            AptitudeTestRepository testRepository) {

        this.questionRepository = questionRepository;
        this.testRepository = testRepository;
    }

    public List<AptitudeQuestion> getQuestionsByTestId(
            Integer testId) {

        if (!testRepository.existsById(testId)) {
            throw new IllegalArgumentException(
                    "Aptitude test not found.");
        }

        return questionRepository
                .findByAptitudeTestTestIdOrderByQuestionIdAsc(testId);
    }

    public List<AptitudeQuestion> getQuestionsByDifficulty(
            Integer testId,
            String difficulty) {

        if (!testRepository.existsById(testId)) {
            throw new IllegalArgumentException(
                    "Aptitude test not found.");
        }

        if (difficulty == null
                || !(difficulty.equalsIgnoreCase("Easy")
                || difficulty.equalsIgnoreCase("Medium")
                || difficulty.equalsIgnoreCase("Hard"))) {
            throw new IllegalArgumentException(
                    "Difficulty must be Easy, Medium, or Hard.");
        }

        return questionRepository
                .findByAptitudeTestTestIdAndDifficultyIgnoreCaseOrderByQuestionIdAsc(
                        testId, difficulty);
    }

    @Transactional
    public AptitudeQuestion saveQuestion(
            Integer testId,
            AptitudeQuestion question) {

        AptitudeTest test = testRepository.findById(testId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Aptitude test not found."));

        validateQuestion(question);

        question.setAptitudeTest(test);

        return questionRepository.save(question);
    }

    @Transactional
    public void deleteQuestion(Integer questionId) {

        AptitudeQuestion question =
                questionRepository.findById(questionId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Aptitude question not found."));

        questionRepository.delete(question);
    }

    private void validateQuestion(AptitudeQuestion question) {

        if (question.getQuestionText() == null
                || question.getQuestionText().isBlank()) {
            throw new IllegalArgumentException(
                    "Question text is required.");
        }

        if (isBlank(question.getOptionA())
                || isBlank(question.getOptionB())
                || isBlank(question.getOptionC())
                || isBlank(question.getOptionD())) {
            throw new IllegalArgumentException(
                    "All four answer options are required.");
        }

        if (question.getCorrectAnswer() == null
                || !question.getCorrectAnswer()
                        .matches("(?i)[ABCD]")) {
            throw new IllegalArgumentException(
                    "Correct answer must be A, B, C, or D.");
        }

        String difficulty = question.getDifficulty();

        if (difficulty == null
                || !(difficulty.equalsIgnoreCase("Easy")
                || difficulty.equalsIgnoreCase("Medium")
                || difficulty.equalsIgnoreCase("Hard"))) {
            throw new IllegalArgumentException(
                    "Difficulty must be Easy, Medium, or Hard.");
        }

        question.setCorrectAnswer(
                question.getCorrectAnswer().toUpperCase());
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
