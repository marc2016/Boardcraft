package app.boardcraft;

import java.time.Clock;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Provides a real PostgreSQL instance and a clock that tests can move to integration tests. */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    public static final String POSTGRES_IMAGE = "postgres:18-alpine";

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer(POSTGRES_IMAGE);
    }

    @Bean
    @Primary
    Clock movableClock() {
        return new MovableClock();
    }

    /** In place of the AI providers, which no test calls. */
    @Bean
    @Primary
    ScriptedModels scriptedModels() {
        return new ScriptedModels();
    }

    /** In place of the speech providers. */
    @Bean
    @Primary
    ScriptedTranscriber scriptedTranscriber() {
        return new ScriptedTranscriber();
    }
}
