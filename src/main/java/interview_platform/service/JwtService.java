package interview_platform.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Locale;

@Service
public class JwtService {

    /** Minimum key length for HMAC-SHA256 (256 bits). */
    static final int MIN_SECRET_BYTES = 32;

    /** Prefix used by every placeholder value in .env.example. */
    private static final String PLACEHOLDER_PREFIX = "replace_with";

    private final SecretKey signingKey;
    private final long expirationMs;

    /**
     * Fails fast (and therefore aborts application startup) when no usable signing
     * secret is configured. No temporary or generated key is ever used.
     */
    public JwtService(
            @Value("${jwt.secret:}") String configuredSecret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMs) {

        this.signingKey = buildSigningKey(configuredSecret);

        if (expirationMs <= 0) {
            throw new IllegalStateException("jwt.expiration-ms must be greater than zero.");
        }
        this.expirationMs = expirationMs;
    }

    private static SecretKey buildSigningKey(String configuredSecret) {
        if (configuredSecret == null || configuredSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET is not configured. Set the JWT_SECRET environment variable "
                            + "(or .env entry) to a random value of at least "
                            + MIN_SECRET_BYTES + " bytes before starting the application.");
        }

        if (configuredSecret.trim().toLowerCase(Locale.ROOT).startsWith(PLACEHOLDER_PREFIX)) {
            throw new IllegalStateException(
                    "JWT_SECRET still contains the placeholder value from .env.example. "
                            + "Replace it with a random value of at least "
                            + MIN_SECRET_BYTES + " bytes.");
        }

        // The raw configured bytes are used unchanged so existing valid secrets keep
        // producing the same signing key (and previously issued tokens stay valid).
        byte[] keyBytes = configuredSecret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET must be at least " + MIN_SECRET_BYTES
                            + " bytes long for HMAC-SHA256.");
        }

        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateToken(String email) {
        Date now = new Date();
        Date expiration = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(email)
                .issuedAt(now)
                .expiration(expiration)
                .signWith(signingKey)
                .compact();
    }

    public String extractEmail(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        return claims.getSubject();
    }

    public boolean isTokenValid(String token) {
        try {
            Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token);

            return true;

        } catch (Exception e) {
            return false;
        }
    }
}
