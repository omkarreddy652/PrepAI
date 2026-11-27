
package interview_platform.service;

import interview_platform.entity.AptitudeQuestion;
import interview_platform.entity.AptitudeTest;
import interview_platform.entity.AptitudeTestResult;
import interview_platform.entity.User;

import interview_platform.repository.AptitudeQuestionRepository;
import interview_platform.repository.AptitudeTestRepository;
import interview_platform.repository.AptitudeTestResultRepository;
import interview_platform.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AptitudeTestResultService {

    private final AptitudeTestRepository testRepository;
    private final AptitudeQuestionRepository questionRepository;
    private final AptitudeTestResultRepository resultRepository;
    private final UserRepository userRepository;

    public AptitudeTestResultService(
            AptitudeTestRepository testRepository,
            AptitudeQuestionRepository questionRepository,
            AptitudeTestResultRepository resultRepository,
            UserRepository userRepository) {

        this.testRepository = testRepository;
        this.questionRepository = questionRepository;
        this.resultRepository = resultRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public AptitudeTestResult submitTest(
            Integer testId,
            String email,
            Map<Integer, String> answers) {

        AptitudeTest test = testRepository.findById(testId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aptitude test not found."));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        List<AptitudeQuestion> questions = questionRepository.findByAptitudeTestTestId(testId);

        if (questions.isEmpty()) {
            throw new IllegalArgumentException(
                    "This test has no questions.");
        }

        if (answers == null || answers.size() != questions.size()) {
            throw new IllegalArgumentException(
                    "Please submit an answer for every question.");
        }

        int correctAnswers = 0;

        for (AptitudeQuestion question : questions) {

            String selectedAnswer = answers.get(question.getQuestionId());

            if (selectedAnswer == null
                    || !selectedAnswer.matches("(?i)[ABCD]")) {
                throw new IllegalArgumentException(
                        "Invalid or missing answer.");
            }

            if (selectedAnswer.equalsIgnoreCase(
                    question.getCorrectAnswer())) {
                correctAnswers++;
            }
        }

        for (Integer questionId : answers.keySet()) {

            boolean belongsToTest = questions.stream()
                    .anyMatch(q -> q.getQuestionId().equals(questionId));

            if (!belongsToTest) {
                throw new IllegalArgumentException(
                        "An answer belongs to another test.");
            }
        }

        BigDecimal score = BigDecimal.valueOf(correctAnswers)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(questions.size()),
                        2, RoundingMode.HALF_UP);

        AptitudeTestResult result = new AptitudeTestResult();

        result.setAptitudeTest(test);
        result.setUser(user);
        result.setTotalQuestions(questions.size());
        result.setCorrectAnswers(correctAnswers);
        result.setScore(score);

        return resultRepository.save(result);
    }

    // Get student results using user ID
    @Transactional(readOnly = true)
    public List<AptitudeTestResult> getStudentResults(Integer userId) {

        return resultRepository
                .findByUserUserIdOrderByCompletedAtDesc(userId);
    }

    // Get student result history using email
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStudentResultsByEmail(
            String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found."));

        List<AptitudeTestResult> results = resultRepository.findByUserOrderByCompletedAtDesc(user);

        return results.stream().map(result -> {

            Map<String, Object> response = new LinkedHashMap<>();

            response.put("resultId", result.getResultId());
            response.put("testId",
                    result.getAptitudeTest().getTestId());
            response.put("testTitle",
                    result.getAptitudeTest().getTitle());
            response.put("totalQuestions",
                    result.getTotalQuestions());
            response.put("correctAnswers",
                    result.getCorrectAnswers());
            response.put("score", result.getScore());
            response.put("completedAt",
                    result.getCompletedAt());

            return response;

        }).toList();
    }
}
