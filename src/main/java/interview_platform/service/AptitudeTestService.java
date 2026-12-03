
package interview_platform.service;

import interview_platform.entity.AptitudeTest;
import interview_platform.repository.AptitudeQuestionRepository;
import interview_platform.repository.AptitudeTestRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class AptitudeTestService {

    private final AptitudeTestRepository testRepository;
    private final AptitudeQuestionRepository questionRepository;

    public AptitudeTestService(
            AptitudeTestRepository testRepository,
            AptitudeQuestionRepository questionRepository) {

        this.testRepository = testRepository;
        this.questionRepository = questionRepository;
    }

    public List<AptitudeTest> getAllTests() {
        return testRepository.findAllByOrderByTestIdAsc();
    }

    public List<AptitudeTest> getTestsByCategory(String category) {
        return testRepository.findByCategoryIgnoreCaseOrderByTestIdAsc(category);
    }

    public Optional<AptitudeTest> getTestById(Integer testId) {
        return testRepository.findById(testId);
    }

    @Transactional
    public AptitudeTest saveTest(AptitudeTest test) {
        if (test.getTitle() == null || test.getTitle().isBlank()) {
            throw new IllegalArgumentException(
                    "Test title is required.");
        }

        if (test.getCategory() == null
                || test.getCategory().isBlank()) {
            throw new IllegalArgumentException(
                    "Test category is required.");
        }

        if (test.getDurationMinutes() == null
                || test.getDurationMinutes() <= 0) {
            throw new IllegalArgumentException(
                    "Test duration must be greater than zero.");
        }

        if (test.getTotalQuestions() == null
                || test.getTotalQuestions() < 0) {
            throw new IllegalArgumentException(
                    "Total questions cannot be negative.");
        }

        return testRepository.save(test);
    }

    @Transactional
    public void deleteTest(Integer testId) {
        AptitudeTest test = testRepository.findById(testId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Aptitude test not found."));

        if (questionRepository.countByAptitudeTestTestId(testId) > 0) {
            throw new IllegalArgumentException(
                    "Delete the test's questions before deleting the test.");
        }

        testRepository.delete(test);
    }
}
