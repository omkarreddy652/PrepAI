package interview_platform.testsupport;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.Map;

/**
 * Test-only: forces every Spring test context to sign JWTs with a dedicated, public,
 * non-production key.
 *
 * A plain test properties file is not enough, because a JWT_SECRET operating-system
 * environment variable (common on developer machines) outranks every
 * application.properties file through Spring's relaxed binding. This post-processor
 * adds a property source at the HIGHEST precedence, so the test key always wins and a
 * developer's real secret is never used by the test suite.
 *
 * Registered via src/test/resources/META-INF/spring.factories, which exists only on the
 * test classpath and is never packaged into the application jar.
 */
public class TestSecretsEnvironmentPostProcessor implements EnvironmentPostProcessor {

    public static final String PROPERTY_SOURCE_NAME = "prepaiTestSecrets";

    /** Intentionally public test-only key (at least 32 bytes). Never use outside tests. */
    public static final String TEST_JWT_SECRET =
            "prepai-test-only-jwt-signing-key-not-for-production-use-0123456789";

    @Override
    public void postProcessEnvironment(
            ConfigurableEnvironment environment,
            SpringApplication application) {

        environment.getPropertySources().addFirst(new MapPropertySource(
                PROPERTY_SOURCE_NAME,
                Map.of("jwt.secret", TEST_JWT_SECRET)));
    }
}
