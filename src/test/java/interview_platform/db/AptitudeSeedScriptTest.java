package interview_platform.db;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class AptitudeSeedScriptTest {

    private static final String BASELINE_TITLE = "Quantitative Aptitude Practice Test";
    private static final String TEST_QUANT_ADV = "Quantitative Aptitude — Intermediate & Advanced";
    private static final String TEST_LOGIC_1 = "Logical Reasoning Practice Test";
    private static final String TEST_LOGIC_2 = "Logical Reasoning — Analytical & Puzzles";
    private static final String TEST_VERBAL_1 = "Verbal Ability Practice Test";
    private static final String TEST_VERBAL_2 = "Verbal Ability — Comprehension & Para-Jumbles";

    @Value("${spring.datasource.url}")
    private String datasourceUrl;

    @Value("${spring.datasource.username}")
    private String datasourceUsername;

    @Value("${spring.datasource.password}")
    private String datasourcePassword;

    private String serverJdbcUrl(String schemaName) {
        int queryIdx = datasourceUrl.indexOf('?');
        String withoutQuery = queryIdx >= 0 ? datasourceUrl.substring(0, queryIdx) : datasourceUrl;
        int lastSlash = withoutQuery.lastIndexOf('/');
        String base = lastSlash >= 0 ? withoutQuery.substring(0, lastSlash) : withoutQuery;
        return base + "/" + schemaName + "?useSSL=false&allowPublicKeyRetrieval=true";
    }

    private Connection openRootServerConnection() throws Exception {
        int queryIdx = datasourceUrl.indexOf('?');
        String withoutQuery = queryIdx >= 0 ? datasourceUrl.substring(0, queryIdx) : datasourceUrl;
        int lastSlash = withoutQuery.lastIndexOf('/');
        String base = lastSlash >= 0 ? withoutQuery.substring(0, lastSlash) : withoutQuery;
        return DriverManager.getConnection(
                base + "/?useSSL=false&allowPublicKeyRetrieval=true",
                datasourceUsername,
                datasourcePassword);
    }

    private int queryInt(Connection conn, String sql) throws Exception {
        try (Statement st = conn.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            assertTrue(rs.next());
            return rs.getInt(1);
        }
    }

    private void createAptitudeSchema(Statement st) throws Exception {
        st.executeUpdate("""
                CREATE TABLE users (
                  user_id int NOT NULL AUTO_INCREMENT,
                  name varchar(100) NOT NULL,
                  email varchar(150) NOT NULL UNIQUE,
                  password varchar(255) NOT NULL,
                  role varchar(20) NOT NULL DEFAULT 'student',
                  PRIMARY KEY (user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);

        st.executeUpdate("""
                CREATE TABLE aptitude_tests (
                  test_id int NOT NULL AUTO_INCREMENT,
                  user_id int DEFAULT NULL,
                  category varchar(255) NOT NULL,
                  total_questions int DEFAULT NULL,
                  correct_answers int DEFAULT NULL,
                  score decimal(5,2) DEFAULT NULL,
                  completed_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                  created_at datetime(6) DEFAULT NULL,
                  description text,
                  duration_minutes int NOT NULL,
                  title varchar(255) NOT NULL,
                  PRIMARY KEY (test_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);

        st.executeUpdate("""
                CREATE TABLE aptitude_questions (
                  question_id int NOT NULL AUTO_INCREMENT,
                  correct_answer varchar(1) NOT NULL,
                  created_at datetime(6) DEFAULT NULL,
                  difficulty varchar(255) NOT NULL,
                  explanation text,
                  option_a text NOT NULL,
                  option_b text NOT NULL,
                  option_c text NOT NULL,
                  option_d text NOT NULL,
                  question_text text NOT NULL,
                  test_id int NOT NULL,
                  PRIMARY KEY (question_id),
                  CONSTRAINT fk_apt_q_test FOREIGN KEY (test_id) REFERENCES aptitude_tests (test_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);

        st.executeUpdate("""
                CREATE TABLE aptitude_attempts (
                  attempt_id varchar(36) NOT NULL,
                  test_id int NOT NULL,
                  user_id int NOT NULL,
                  status varchar(20) NOT NULL DEFAULT 'IN_PROGRESS',
                  started_at datetime(6) NOT NULL,
                  expires_at datetime(6) NOT NULL,
                  submitted_at datetime(6) DEFAULT NULL,
                  timed_out tinyint(1) NOT NULL DEFAULT '0',
                  PRIMARY KEY (attempt_id),
                  CONSTRAINT fk_apt_att_test FOREIGN KEY (test_id) REFERENCES aptitude_tests (test_id),
                  CONSTRAINT fk_apt_att_user FOREIGN KEY (user_id) REFERENCES users (user_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);

        st.executeUpdate("""
                CREATE TABLE aptitude_test_results (
                  result_id int NOT NULL AUTO_INCREMENT,
                  test_id int NOT NULL,
                  user_id int NOT NULL,
                  total_questions int NOT NULL,
                  correct_answers int NOT NULL,
                  score decimal(5,2) NOT NULL,
                  completed_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                  attempt_id varchar(36) DEFAULT NULL,
                  PRIMARY KEY (result_id),
                  UNIQUE KEY uk_apt_res_attempt (attempt_id),
                  CONSTRAINT fk_apt_res_test FOREIGN KEY (test_id) REFERENCES aptitude_tests (test_id),
                  CONSTRAINT fk_apt_res_user FOREIGN KEY (user_id) REFERENCES users (user_id),
                  CONSTRAINT fk_apt_res_attempt FOREIGN KEY (attempt_id) REFERENCES aptitude_attempts (attempt_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """);
    }

    @Test
    void cleanDatabaseSeedingProducesSixTests120QuestionsAndIsIdempotent() throws Exception {
        String tempSchema = "prepai_apt_clean_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
            adminSt.executeUpdate("CREATE DATABASE `" + tempSchema + "`");
        }

        try (Connection conn = DriverManager.getConnection(serverJdbcUrl(tempSchema), datasourceUsername, datasourcePassword);
             Statement st = conn.createStatement()) {

            createAptitudeSchema(st);

            EncodedResource seedScript = new EncodedResource(
                    new ClassPathResource("db/aptitude_question_bank_seed.sql"), StandardCharsets.UTF_8);

            // Run 1 on empty database
            ScriptUtils.executeSqlScript(conn, seedScript);
            assertExpandedBankIntegrity(conn, 1);

            // Run 2 idempotency check
            ScriptUtils.executeSqlScript(conn, seedScript);
            assertEquals(6, queryInt(conn, "SELECT COUNT(*) FROM aptitude_tests"));
            assertEquals(120, queryInt(conn, "SELECT COUNT(*) FROM aptitude_questions"));
            assertExpandedBankIntegrity(conn, 1);

            // Quality fix script + seed rerun must remain idempotent without altering balanced state
            EncodedResource fixesScript = new EncodedResource(
                    new ClassPathResource("db/aptitude_question_quality_fixes.sql"), StandardCharsets.UTF_8);
            ScriptUtils.executeSqlScript(conn, fixesScript);
            ScriptUtils.executeSqlScript(conn, seedScript);
            assertExpandedBankIntegrity(conn, 1);
        } finally {
            try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
                adminSt.executeUpdate("DROP DATABASE IF EXISTS `" + tempSchema + "`");
            }
        }
    }

    @Test
    void existingDatabasePreservesTest1QuestionsResultsAndAttemptsAcrossReruns() throws Exception {
        String tempSchema = "prepai_apt_exist_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
            adminSt.executeUpdate("CREATE DATABASE `" + tempSchema + "`");
        }

        try (Connection conn = DriverManager.getConnection(serverJdbcUrl(tempSchema), datasourceUsername, datasourcePassword);
             Statement st = conn.createStatement()) {

            createAptitudeSchema(st);

            // Populate pre-existing user, test_id=1, 20 questions (with manual edit on question_id=1), attempt, and 2 historical results
            st.executeUpdate("INSERT INTO users (user_id, name, email, password, role) VALUES (2, 'Existing Student', 'student@test.local', 'hashed', 'student')");
            st.executeUpdate("""
                    INSERT INTO aptitude_tests (test_id, user_id, category, total_questions, correct_answers, score, description, duration_minutes, title)
                    VALUES (1, 2, 'Quantitative Aptitude', 20, 16, 80.00, 'Manual test 1 description', 30, 'Quantitative Aptitude Practice Test')
                    """);

            for (int i = 1; i <= 20; i++) {
                String text = (i == 1)
                        ? "Manually edited baseline question 1?"
                        : "Baseline preserved question #" + i;
                String diff = (i <= 11) ? "Easy" : "Medium";
                st.executeUpdate(String.format("""
                        INSERT INTO aptitude_questions
                          (question_id, test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty)
                        VALUES
                          (%d, 1, '%s', 'OptA_%d', 'OptB_%d', 'OptC_%d', 'OptD_%d', 'C', 'Preserved explanation %d', '%s')
                        """, i, text, i, i, i, i, i, diff));
            }

            String existingAttemptId = UUID.randomUUID().toString();
            st.executeUpdate(String.format("""
                    INSERT INTO aptitude_attempts (attempt_id, test_id, user_id, status, started_at, expires_at, submitted_at, timed_out)
                    VALUES ('%s', 1, 2, 'COMPLETED', '2026-11-30 19:00:00', '2026-11-30 19:30:00', '2026-11-30 19:14:28', 0)
                    """, existingAttemptId));
            st.executeUpdate("""
                    INSERT INTO aptitude_test_results (result_id, test_id, user_id, total_questions, correct_answers, score, attempt_id)
                    VALUES (1, 1, 2, 5, 5, 100.00, NULL)
                    """);
            st.executeUpdate(String.format("""
                    INSERT INTO aptitude_test_results (result_id, test_id, user_id, total_questions, correct_answers, score, attempt_id)
                    VALUES (2, 1, 2, 20, 20, 100.00, '%s')
                    """, existingAttemptId));

            EncodedResource seedScript = new EncodedResource(
                    new ClassPathResource("db/aptitude_question_bank_seed.sql"), StandardCharsets.UTF_8);

            // Run 1 on pre-existing database
            ScriptUtils.executeSqlScript(conn, seedScript);

            assertExpandedBankIntegrity(conn, 1);

            // Verify existing test_id = 1 and question_id 1..20 untouched
            try (PreparedStatement ps = conn.prepareStatement("SELECT description FROM aptitude_tests WHERE test_id = 1");
                 ResultSet rs = ps.executeQuery()) {
                assertTrue(rs.next());
                assertEquals("Manual test 1 description", rs.getString("description"));
            }
            try (PreparedStatement ps = conn.prepareStatement("SELECT question_text, explanation FROM aptitude_questions WHERE question_id = 1");
                 ResultSet rs = ps.executeQuery()) {
                assertTrue(rs.next());
                assertEquals("Manually edited baseline question 1?", rs.getString("question_text"));
                assertEquals("Preserved explanation 1", rs.getString("explanation"));
            }

            // Verify historical attempts & results untouched
            assertEquals(1, queryInt(conn, "SELECT COUNT(*) FROM aptitude_attempts"));
            assertEquals(2, queryInt(conn, "SELECT COUNT(*) FROM aptitude_test_results"));

            // Run 2 idempotency check
            ScriptUtils.executeSqlScript(conn, seedScript);
            assertEquals(6, queryInt(conn, "SELECT COUNT(*) FROM aptitude_tests"));
            assertEquals(120, queryInt(conn, "SELECT COUNT(*) FROM aptitude_questions"));
            assertEquals(1, queryInt(conn, "SELECT COUNT(*) FROM aptitude_attempts"));
            assertEquals(2, queryInt(conn, "SELECT COUNT(*) FROM aptitude_test_results"));
        } finally {
            try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
                adminSt.executeUpdate("DROP DATABASE IF EXISTS `" + tempSchema + "`");
            }
        }
    }

    private void assertExpandedBankIntegrity(Connection conn, int baselineTestId) throws Exception {
        assertEquals(6, queryInt(conn, "SELECT COUNT(*) FROM aptitude_tests"));
        assertEquals(120, queryInt(conn, "SELECT COUNT(*) FROM aptitude_questions"));
        assertEquals(baselineTestId, queryInt(conn,
                "SELECT test_id FROM aptitude_tests WHERE title = '" + BASELINE_TITLE + "'"));

        // Verify exact approved counts and difficulty distribution per test
        assertTestDistribution(conn, BASELINE_TITLE, "Quantitative Aptitude", 30, 20, 11, 9, 0);
        assertTestDistribution(conn, TEST_QUANT_ADV, "Quantitative Aptitude", 25, 20, 4, 8, 8);
        assertTestDistribution(conn, TEST_LOGIC_1, "Logical Reasoning", 25, 20, 7, 7, 6);
        assertTestDistribution(conn, TEST_LOGIC_2, "Logical Reasoning", 30, 20, 5, 8, 7);
        assertTestDistribution(conn, TEST_VERBAL_1, "Verbal Ability", 20, 20, 7, 7, 6);
        assertTestDistribution(conn, TEST_VERBAL_2, "Verbal Ability", 25, 20, 5, 8, 7);

        // Verify 100 questions across the 5 new tests and all 3 categories cover Easy/Medium/Hard
        assertEquals(100, queryInt(conn, """
                SELECT COUNT(*) FROM aptitude_questions q
                JOIN aptitude_tests t ON t.test_id = q.test_id
                WHERE t.title <> 'Quantitative Aptitude Practice Test'
                """));

        for (String cat : List.of("Quantitative Aptitude", "Logical Reasoning", "Verbal Ability")) {
            for (String diff : List.of("Easy", "Medium", "Hard")) {
                assertTrue(queryInt(conn, String.format("""
                        SELECT COUNT(*) FROM aptitude_questions q
                        JOIN aptitude_tests t ON t.test_id = q.test_id
                        WHERE t.category = '%s' AND q.difficulty = '%s'
                        """, cat, diff)) > 0, cat + " missing " + diff);
            }
        }

        // Verify every question has valid A/B/C/D answer, non-empty explanation, and 4 distinct options
        Set<String> seenQuestions = new HashSet<>();
        try (Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("""
                     SELECT q.question_id, t.title, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
                            q.correct_answer, q.explanation
                     FROM aptitude_questions q
                     JOIN aptitude_tests t ON t.test_id = q.test_id
                     """)) {
            while (rs.next()) {
                String qText = rs.getString("question_text");
                assertNotNull(qText);
                assertFalse(qText.isBlank());
                assertTrue(seenQuestions.add(qText.trim()), "Duplicate question found: " + qText);

                String ans = rs.getString("correct_answer");
                assertTrue(List.of("A", "B", "C", "D").contains(ans), "Invalid answer: " + ans);

                String expl = rs.getString("explanation");
                assertNotNull(expl);
                assertFalse(expl.isBlank(), "Blank explanation on question " + rs.getInt("question_id"));

                Set<String> opts = Set.of(
                        rs.getString("option_a").trim(),
                        rs.getString("option_b").trim(),
                        rs.getString("option_c").trim(),
                        rs.getString("option_d").trim()
                );
                assertEquals(4, opts.size(), "Non-distinct options on question " + rs.getInt("question_id"));
                for (String opt : opts) {
                    assertFalse(opt.isBlank());
                }
            }
        }

        // Verify balanced A/B/C/D answer-key distribution across the 100 newly added questions
        Map<String, Integer> dist = new HashMap<>();
        try (Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("""
                     SELECT q.correct_answer, COUNT(*) AS cnt
                     FROM aptitude_questions q
                     JOIN aptitude_tests t ON t.test_id = q.test_id
                     WHERE t.title <> 'Quantitative Aptitude Practice Test'
                     GROUP BY q.correct_answer
                     """)) {
            while (rs.next()) {
                dist.put(rs.getString("correct_answer"), rs.getInt("cnt"));
            }
        }
        for (String letter : List.of("A", "B", "C", "D")) {
            assertEquals(25, dist.getOrDefault(letter, 0),
                    "Expected exact 25/25/25/25 split for " + letter);
        }

        // Verify corrected plain-text wordings and absence of legacy wording / HTML markup
        assertEquals(1, queryInt(conn,
                "SELECT COUNT(*) FROM aptitude_questions WHERE question_text = 'Every candidate shortlisted for Round 2 solved at least two coding problems. Arjun solved fewer than two coding problems. What must be true?'"));
        assertEquals(1, queryInt(conn,
                "SELECT COUNT(*) FROM aptitude_questions WHERE question_text = 'Improve the quoted phrase (\"did not went\") in the sentence: \"He did not went to the office yesterday due to heavy rain.\"'"));
        assertEquals(1, queryInt(conn,
                "SELECT COUNT(*) FROM aptitude_questions WHERE question_text = 'Improve the quoted portion (\"to collaborate effectively\") for parallelism: \"The internship requires strong analytical thinking, clear communication, and to collaborate effectively.\"'"));
        assertEquals(0, queryInt(conn,
                "SELECT COUNT(*) FROM aptitude_questions WHERE question_text LIKE '%did not solve two%' OR question_text LIKE '%underlined%' OR question_text LIKE '%<u>%'"));

        // Verify exact 5/5/5/5 balance and non-cyclic answer sequence in each of the 5 new tests
        for (String title : List.of(TEST_QUANT_ADV, TEST_LOGIC_1, TEST_LOGIC_2, TEST_VERBAL_1, TEST_VERBAL_2)) {
            assertPerTestAnswerSequenceQuality(conn, title);
        }
    }

    private void assertPerTestAnswerSequenceQuality(Connection conn, String title) throws Exception {
        StringBuilder seq = new StringBuilder();
        Map<String, Integer> counts = new HashMap<>();
        try (PreparedStatement ps = conn.prepareStatement("""
                SELECT q.correct_answer
                FROM aptitude_questions q
                JOIN aptitude_tests t ON t.test_id = q.test_id
                WHERE t.title = ?
                ORDER BY q.question_id ASC
                """)) {
            ps.setString(1, title);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String ans = rs.getString("correct_answer");
                    seq.append(ans);
                    counts.merge(ans, 1, Integer::sum);
                }
            }
        }

        assertEquals(20, seq.length(), "Expected 20 answers for " + title);
        for (String letter : List.of("A", "B", "C", "D")) {
            assertEquals(5, counts.getOrDefault(letter, 0),
                    title + " expected 5 answers for " + letter);
        }
        for (int i = 0; i < seq.length() - 1; i++) {
            assertNotEquals(seq.charAt(i), seq.charAt(i + 1),
                    title + " has adjacent identical answers in " + seq);
        }

        Set<String> fourGrams = new HashSet<>();
        for (int i = 0; i <= seq.length() - 4; i++) {
            String gram = seq.substring(i, i + 4);
            assertTrue(fourGrams.add(gram),
                    title + " repeats 4-answer cycle '" + gram + "' in " + seq);
        }
    }

    private void assertTestDistribution(
            Connection conn,
            String title,
            String category,
            int durationMinutes,
            int expectedTotal,
            int expectedEasy,
            int expectedMedium,
            int expectedHard) throws Exception {
        try (PreparedStatement ps = conn.prepareStatement("""
                SELECT t.category, t.duration_minutes, t.total_questions,
                       COUNT(q.question_id) AS actual_questions,
                       SUM(CASE WHEN q.difficulty = 'Easy' THEN 1 ELSE 0 END) AS easy_cnt,
                       SUM(CASE WHEN q.difficulty = 'Medium' THEN 1 ELSE 0 END) AS medium_cnt,
                       SUM(CASE WHEN q.difficulty = 'Hard' THEN 1 ELSE 0 END) AS hard_cnt
                FROM aptitude_tests t
                LEFT JOIN aptitude_questions q ON q.test_id = t.test_id
                WHERE t.title = ?
                GROUP BY t.test_id, t.category, t.duration_minutes, t.total_questions
                """)) {
            ps.setString(1, title);
            try (ResultSet rs = ps.executeQuery()) {
                assertTrue(rs.next(), "Missing test: " + title);
                assertEquals(category, rs.getString("category"));
                assertEquals(durationMinutes, rs.getInt("duration_minutes"));
                assertEquals(expectedTotal, rs.getInt("total_questions"));
                assertEquals(expectedTotal, rs.getInt("actual_questions"));
                assertEquals(expectedEasy, rs.getInt("easy_cnt"));
                assertEquals(expectedMedium, rs.getInt("medium_cnt"));
                assertEquals(expectedHard, rs.getInt("hard_cnt"));
                assertFalse(rs.next(), "Duplicate test title: " + title);
            }
        }
    }
}
