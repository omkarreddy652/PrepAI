package interview_platform.service;

import interview_platform.entity.CodingQuestion;
import interview_platform.repository.CodingQuestionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CodingQuestionService {

    private final CodingQuestionRepository questionRepository;

    public CodingQuestionService(
            CodingQuestionRepository questionRepository) {

        this.questionRepository = questionRepository;
    }

    public List<CodingQuestion> getAllQuestions() {

        return questionRepository.findByOrderByCreatedAtDesc();
    }

    public CodingQuestion getQuestionById(Integer questionId) {

        return questionRepository.findById(questionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Coding question not found."));
    }

    public List<CodingQuestion> getQuestionsByDifficulty(
            String difficulty) {

        validateDifficulty(difficulty);

        return questionRepository
                .findByDifficultyIgnoreCase(difficulty);
    }

    public List<CodingQuestion> getQuestionsByCategory(
            String category) {

        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException(
                    "Category is required.");
        }

        return questionRepository
                .findByCategoryIgnoreCase(category);
    }

    @Transactional
    public CodingQuestion saveQuestion(CodingQuestion question) {

        validateQuestion(question);

        question.setDifficulty(
                question.getDifficulty().toUpperCase().charAt(0)
                        + question.getDifficulty().substring(1).toLowerCase());

        return questionRepository.save(question);
    }

    private void validateQuestion(CodingQuestion question) {

        if (question == null) {
            throw new IllegalArgumentException(
                    "Coding question is required.");
        }

        if (question.getTitle() == null
                || question.getTitle().isBlank()) {
            throw new IllegalArgumentException(
                    "Question title is required.");
        }

        if (question.getDescription() == null
                || question.getDescription().isBlank()) {
            throw new IllegalArgumentException(
                    "Question description is required.");
        }

        validateDifficulty(question.getDifficulty());
    }

    private void validateDifficulty(String difficulty) {

        if (difficulty == null
                || !(difficulty.equalsIgnoreCase("Easy")
                        || difficulty.equalsIgnoreCase("Medium")
                        || difficulty.equalsIgnoreCase("Hard"))) {

            throw new IllegalArgumentException(
                    "Difficulty must be Easy, Medium, or Hard.");
        }
    }
}