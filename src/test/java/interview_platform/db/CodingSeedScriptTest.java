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
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class CodingSeedScriptTest {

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
        return DriverManager.getConnection(base + "/?useSSL=false&allowPublicKeyRetrieval=true", datasourceUsername, datasourcePassword);
    }

    private int queryInt(Connection conn, String sql) throws Exception {
        try (Statement st = conn.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            assertTrue(rs.next());
            return rs.getInt(1);
        }
    }

    @Test
    void cleanDatabaseSeedingCreates15QuestionsAnd105TestCasesAndIsIdempotent() throws Exception {
        String tempSchema = "prepai_seed_clean_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
            adminSt.executeUpdate("CREATE DATABASE `" + tempSchema + "`");
        }

        try (Connection conn = DriverManager.getConnection(serverJdbcUrl(tempSchema), datasourceUsername, datasourcePassword);
             Statement st = conn.createStatement()) {

            st.executeUpdate("""
                    CREATE TABLE coding_questions (
                      question_id int NOT NULL AUTO_INCREMENT,
                      title varchar(200) NOT NULL,
                      description text NOT NULL,
                      difficulty varchar(20) NOT NULL,
                      category varchar(100) NOT NULL,
                      input_format text,
                      output_format text,
                      constraints text,
                      sample_input text,
                      sample_output text,
                      created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                      PRIMARY KEY (question_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                    """);

            st.executeUpdate("""
                    CREATE TABLE coding_test_cases (
                      test_case_id int NOT NULL AUTO_INCREMENT,
                      question_id int NOT NULL,
                      input text NOT NULL,
                      expected_output text NOT NULL,
                      is_hidden bit(1) NOT NULL,
                      created_at datetime(6) DEFAULT NULL,
                      PRIMARY KEY (test_case_id),
                      CONSTRAINT fk_clean_tc_q FOREIGN KEY (question_id) REFERENCES coding_questions (question_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                    """);

            EncodedResource seedScript = new EncodedResource(
                    new ClassPathResource("db/coding_question_bank_seed.sql"), StandardCharsets.UTF_8);

            // Run 1 on clean schema
            ScriptUtils.executeSqlScript(conn, seedScript);

            assertEquals(15, queryInt(conn, "SELECT COUNT(*) FROM coding_questions"));
            assertEquals(5, queryInt(conn, "SELECT COUNT(*) FROM coding_questions WHERE difficulty = 'Easy'"));
            assertEquals(5, queryInt(conn, "SELECT COUNT(*) FROM coding_questions WHERE difficulty = 'Medium'"));
            assertEquals(5, queryInt(conn, "SELECT COUNT(*) FROM coding_questions WHERE difficulty = 'Hard'"));
            assertEquals(105, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases"));
            assertEquals(30, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases WHERE is_hidden = 0"));
            assertEquals(75, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases WHERE is_hidden = 1"));

            // Verify Sum of Two Numbers was inserted cleanly at question_id = 1
            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM coding_questions WHERE question_id = 1");
                 ResultSet rs = ps.executeQuery()) {
                assertTrue(rs.next());
                assertEquals("Sum of Two Numbers", rs.getString("title"));
                assertEquals("Easy", rs.getString("difficulty"));
                assertEquals("Basic Programming", rs.getString("category"));
                assertFalse(rs.getString("input_format").isBlank());
                assertFalse(rs.getString("output_format").isBlank());
                assertFalse(rs.getString("constraints").isBlank());
                assertEquals("10 20", rs.getString("sample_input"));
                assertEquals("30", rs.getString("sample_output"));
            }

            // Every question has exactly 2 visible and 5 hidden test cases
            try (ResultSet rs = st.executeQuery("""
                    SELECT question_id,
                           SUM(CASE WHEN is_hidden = 0 THEN 1 ELSE 0 END) AS vis,
                           SUM(CASE WHEN is_hidden = 1 THEN 1 ELSE 0 END) AS hid
                    FROM coding_test_cases
                    GROUP BY question_id
                    """)) {
                int groupedRows = 0;
                while (rs.next()) {
                    groupedRows++;
                    assertEquals(2, rs.getInt("vis"));
                    assertEquals(5, rs.getInt("hid"));
                }
                assertEquals(15, groupedRows);
            }

            // Run 2 idempotency check
            ScriptUtils.executeSqlScript(conn, seedScript);
            assertEquals(15, queryInt(conn, "SELECT COUNT(*) FROM coding_questions"));
            assertEquals(105, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases"));
        } finally {
            try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
                adminSt.executeUpdate("DROP DATABASE IF EXISTS `" + tempSchema + "`");
            }
        }
    }

    @Test
    void existingDatabasePreservesQuestionId1ManualEditsAndSubmissionsAcrossReruns() throws Exception {
        String tempSchema = "prepai_seed_exist_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
            adminSt.executeUpdate("CREATE DATABASE `" + tempSchema + "`");
        }

        try (Connection conn = DriverManager.getConnection(serverJdbcUrl(tempSchema), datasourceUsername, datasourcePassword);
             Statement st = conn.createStatement()) {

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
                    CREATE TABLE coding_questions (
                      question_id int NOT NULL AUTO_INCREMENT,
                      title varchar(200) NOT NULL,
                      description text NOT NULL,
                      difficulty varchar(20) NOT NULL,
                      topic varchar(100) DEFAULT NULL,
                      category varchar(100) NOT NULL,
                      input_format text,
                      output_format text,
                      constraints_text text,
                      constraints text,
                      sample_input text,
                      sample_output text,
                      created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                      PRIMARY KEY (question_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                    """);

            st.executeUpdate("""
                    CREATE TABLE coding_test_cases (
                      test_case_id int NOT NULL AUTO_INCREMENT,
                      question_id int NOT NULL,
                      input text NOT NULL,
                      expected_output text NOT NULL,
                      is_hidden bit(1) NOT NULL,
                      created_at datetime(6) DEFAULT NULL,
                      PRIMARY KEY (test_case_id),
                      CONSTRAINT fk_ex_tc_q FOREIGN KEY (question_id) REFERENCES coding_questions (question_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                    """);

            st.executeUpdate("""
                    CREATE TABLE coding_submissions (
                      submission_id int NOT NULL AUTO_INCREMENT,
                      user_id int NOT NULL,
                      question_id int NOT NULL,
                      programming_language varchar(30) NOT NULL,
                      source_code longtext NOT NULL,
                      execution_status varchar(50) NOT NULL,
                      passed_test_cases int DEFAULT NULL,
                      total_test_cases int DEFAULT NULL,
                      execution_time double DEFAULT NULL,
                      diagnostics text,
                      submitted_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                      PRIMARY KEY (submission_id),
                      CONSTRAINT fk_ex_sub_u FOREIGN KEY (user_id) REFERENCES users (user_id),
                      CONSTRAINT fk_ex_sub_q FOREIGN KEY (question_id) REFERENCES coding_questions (question_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                    """);

            // Seed pre-existing user, manually edited question_id = 1, existing test case, and submission
            st.executeUpdate("INSERT INTO users (user_id, name, email, password, role) VALUES (1, 'Existing User', 'existing@test.local', 'hashed', 'student')");
            st.executeUpdate("""
                    INSERT INTO coding_questions
                      (question_id, title, description, difficulty, topic, category, input_format, output_format, constraints_text, constraints, sample_input, sample_output)
                    VALUES
                      (1, 'Sum of Two Numbers', 'Manually edited description', 'Easy', 'Basic Programming', 'Manual Category', 'Manual input fmt', 'Manual output fmt', 'Legacy constraints', 'Manual constraints', '1 2', '3')
                    """);
            st.executeUpdate("INSERT INTO coding_test_cases (test_case_id, question_id, input, expected_output, is_hidden) VALUES (1, 1, '5 10', '15', b'0')");
            st.executeUpdate("INSERT INTO coding_test_cases (test_case_id, question_id, input, expected_output, is_hidden) VALUES (2, 1, '99 1', '100', b'0')");
            st.executeUpdate("""
                    INSERT INTO coding_submissions
                      (submission_id, user_id, question_id, programming_language, source_code, execution_status, passed_test_cases, total_test_cases)
                    VALUES
                      (1, 1, 1, 'python', 'print(sum(map(int,input().split())))', 'Accepted', 2, 2)
                    """);

            EncodedResource seedScript = new EncodedResource(
                    new ClassPathResource("db/coding_question_bank_seed.sql"), StandardCharsets.UTF_8);

            // Run 1 against pre-existing database
            ScriptUtils.executeSqlScript(conn, seedScript);

            assertEquals(15, queryInt(conn, "SELECT COUNT(*) FROM coding_questions"));
            assertEquals(1, queryInt(conn, "SELECT COUNT(*) FROM coding_submissions"));

            // Verify manual edits on question_id = 1 were NOT overwritten
            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM coding_questions WHERE question_id = 1");
                 ResultSet rs = ps.executeQuery()) {
                assertTrue(rs.next());
                assertEquals("Manually edited description", rs.getString("description"));
                assertEquals("Manual Category", rs.getString("category"));
                assertEquals("Manual constraints", rs.getString("constraints"));
                assertEquals("1 2", rs.getString("sample_input"));
                assertEquals("3", rs.getString("sample_output"));
            }

            // Existing test cases preserved without duplication + 6 missing test cases on Q1 + 7 each on Q2..Q15 = 106
            int tcCountAfterRun1 = queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases");
            assertEquals(106, tcCountAfterRun1);
            assertEquals(1, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases WHERE question_id = 1 AND input = '5 10'"));
            assertEquals(1, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases WHERE question_id = 1 AND input = '99 1'"));

            // Existing submission & FK preserved
            assertEquals(1, queryInt(conn, "SELECT question_id FROM coding_submissions WHERE submission_id = 1"));

            // Run 2 idempotency check
            ScriptUtils.executeSqlScript(conn, seedScript);
            assertEquals(15, queryInt(conn, "SELECT COUNT(*) FROM coding_questions"));
            assertEquals(tcCountAfterRun1, queryInt(conn, "SELECT COUNT(*) FROM coding_test_cases"));
            assertEquals(1, queryInt(conn, "SELECT COUNT(*) FROM coding_submissions"));
        } finally {
            try (Connection adminConn = openRootServerConnection(); Statement adminSt = adminConn.createStatement()) {
                adminSt.executeUpdate("DROP DATABASE IF EXISTS `" + tempSchema + "`");
            }
        }
    }
}
