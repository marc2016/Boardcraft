package app.boardcraft;

import java.net.http.HttpResponse;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.context.ConfigurableApplicationContext;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;

class HealthTests {

    @Test
    void reportsUpWhileTheDatabaseIsReachableAndDownOnceItIsNot() {
        try (PostgreSQLContainer postgres = new PostgreSQLContainer(TestcontainersConfiguration.POSTGRES_IMAGE)) {
            postgres.start();
            Map<String, Object> variables = TestApplication.environmentFor(postgres);
            // Fail fast instead of waiting for the default 30 second connection timeout.
            variables.put("SPRING_DATASOURCE_HIKARI_CONNECTION_TIMEOUT", "1000");
            variables.put("SPRING_DATASOURCE_HIKARI_VALIDATION_TIMEOUT", "500");
            try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
                int port = TestApplication.port(context);

                HttpResponse<String> up = Http.get(port, "/actuator/health");
                assertThat(up.statusCode()).isEqualTo(200);
                assertThat(JsonPath.<String>read(up.body(), "$.status")).isEqualTo("UP");
                assertNoInternalDetails(up.body(), postgres);

                postgres.stop();

                HttpResponse<String> down = Http.get(port, "/actuator/health");
                assertThat(down.statusCode()).isEqualTo(503);
                assertThat(JsonPath.<String>read(down.body(), "$.status")).isEqualTo("DOWN");
                assertNoInternalDetails(down.body(), postgres);
            }
        }
    }

    private static void assertNoInternalDetails(String body, PostgreSQLContainer postgres) {
        assertThat(body).doesNotContain("components", "details", "jdbc", "PostgreSQL", postgres.getUsername(),
                postgres.getPassword());
    }
}
