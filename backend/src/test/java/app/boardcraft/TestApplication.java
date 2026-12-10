package app.boardcraft;

import java.util.HashMap;
import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.env.SystemEnvironmentPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Starts the real application the way an operator does: configured only through
 * environment variables.
 */
final class TestApplication {

    private TestApplication() {
    }

    static ConfigurableApplicationContext start(Map<String, Object> environmentVariables) {
        StandardEnvironment environment = new StandardEnvironment();
        environment.getPropertySources()
            .addFirst(new SystemEnvironmentPropertySource("test-systemEnvironment", environmentVariables));
        SpringApplication application = new SpringApplication(BoardcraftApplication.class);
        application.setEnvironment(environment);
        return application.run();
    }

    static Map<String, Object> environmentFor(PostgreSQLContainer postgres) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("SPRING_DATASOURCE_URL", postgres.getJdbcUrl());
        variables.put("SPRING_DATASOURCE_USERNAME", postgres.getUsername());
        variables.put("SPRING_DATASOURCE_PASSWORD", postgres.getPassword());
        variables.put("SERVER_PORT", "0");
        return variables;
    }

    static int port(ConfigurableApplicationContext context) {
        return context.getEnvironment().getRequiredProperty("local.server.port", Integer.class);
    }
}
