package interview_platform.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String VALID_SECRET =
            "unit-test-secret-value-with-more-than-32-bytes-0123456789";
    private static final long ONE_HOUR_MS = 3_600_000L;

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "\t\n"})
    void missingSecretRefusesToStart(String secret) {
        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> new JwtService(secret, ONE_HOUR_MS));

        assertTrue(ex.getMessage().contains("JWT_SECRET is not configured"));
    }

    @Test
    void secretShorterThan32BytesRefusesToStart() {
        String shortSecret = "a".repeat(JwtService.MIN_SECRET_BYTES - 1);

        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> new JwtService(shortSecret, ONE_HOUR_MS));

        assertTrue(ex.getMessage().contains("at least 32 bytes"));
        assertFalse(ex.getMessage().contains(shortSecret), "Error message must not echo the secret");
    }

    @Test
    void secretOfExactly32BytesIsAccepted() {
        assertDoesNotThrow(() -> new JwtService("b".repeat(JwtService.MIN_SECRET_BYTES), ONE_HOUR_MS));
    }

    @Test
    void envExamplePlaceholderRefusesToStart() {
        String placeholder = "replace_with_a_secure_random_secret_of_at_least_32_bytes";

        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> new JwtService(placeholder, ONE_HOUR_MS));

        assertTrue(ex.getMessage().contains("placeholder"));
    }

    @Test
    void nonPositiveExpirationRefusesToStart() {
        assertThrows(IllegalStateException.class, () -> new JwtService(VALID_SECRET, 0));
        assertThrows(IllegalStateException.class, () -> new JwtService(VALID_SECRET, -1));
    }

    @Test
    void validSecretIssuesAndVerifiesTokens() {
        JwtService service = new JwtService(VALID_SECRET, ONE_HOUR_MS);

        String token = service.generateToken("student@example.com");

        assertTrue(service.isTokenValid(token));
        assertEquals("student@example.com", service.extractEmail(token));
    }

    @Test
    void sameSecretProducesInterchangeableTokensAcrossInstances() {
        // Preserves existing behaviour: a restart with the same secret keeps tokens valid.
        String token = new JwtService(VALID_SECRET, ONE_HOUR_MS).generateToken("student@example.com");

        JwtService restarted = new JwtService(VALID_SECRET, ONE_HOUR_MS);

        assertTrue(restarted.isTokenValid(token));
        assertEquals("student@example.com", restarted.extractEmail(token));
    }

    @Test
    void tokenSignedWithDifferentSecretIsRejected() {
        String token = new JwtService(VALID_SECRET, ONE_HOUR_MS).generateToken("student@example.com");

        JwtService other = new JwtService(VALID_SECRET + "-different", ONE_HOUR_MS);

        assertFalse(other.isTokenValid(token));
    }

    @Test
    void malformedTokenIsRejected() {
        JwtService service = new JwtService(VALID_SECRET, ONE_HOUR_MS);

        assertFalse(service.isTokenValid("not-a-jwt"));
        assertFalse(service.isTokenValid(""));
    }
}
