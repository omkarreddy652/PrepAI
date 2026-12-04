package interview_platform.service;

import interview_platform.testsupport.TestSecretsEnvironmentPostProcessor;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies that Spring-managed tests sign JWTs with the dedicated test-only key from
 * {@link TestSecretsEnvironmentPostProcessor}, even when the developer machine has a
 * JWT_SECRET operating-system environment variable or a .env file.
 *
 * Loads only JwtService (no auto-configuration), so no database connection is made.
 */
@SpringBootTest(classes = JwtService.class)
class JwtTestSecretConfigurationTest {

    @Autowired
    private JwtService jwtService;

    @Test
    void springContextUsesDedicatedTestSecret() {
        String token = jwtService.generateToken("student@example.com");

        JwtService independentlyConfigured = new JwtService(
                TestSecretsEnvironmentPostProcessor.TEST_JWT_SECRET, 3_600_000L);

        assertTrue(independentlyConfigured.isTokenValid(token),
                "The Spring-managed JwtService must sign with the dedicated test secret");
        assertEquals("student@example.com", independentlyConfigured.extractEmail(token));
    }
}
