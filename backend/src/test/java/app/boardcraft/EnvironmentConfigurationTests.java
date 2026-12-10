package app.boardcraft;

import java.io.IOException;
import java.net.ServerSocket;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
@ExtendWith(OutputCaptureExtension.class)
class EnvironmentConfigurationTests {

    @Container
    static final PostgreSQLContainer postgres = new PostgreSQLContainer(TestcontainersConfiguration.POSTGRES_IMAGE)
        .withDatabaseName("configured_db")
        .withUsername("configured_user");

    @Test
    void usesTheDatabaseGivenByEnvironmentVariables() {
        try (ConfigurableApplicationContext context = TestApplication.start(TestApplication.environmentFor(postgres))) {
            JdbcTemplate jdbc = context.getBean(JdbcTemplate.class);
            assertThat(jdbc.queryForObject("select current_database()", String.class)).isEqualTo("configured_db");
            assertThat(jdbc.queryForObject("select current_user", String.class)).isEqualTo("configured_user");
        }
    }

    @Test
    void servesOnThePortGivenByEnvironmentVariable() throws IOException {
        int freePort = findFreePort();
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("SERVER_PORT", Integer.toString(freePort));
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            assertThat(Http.get(freePort, "/actuator/health").statusCode()).isEqualTo(200);
        }
    }

    @Test
    void failsToStartWhenTheDatabaseIsUnreachable(CapturedOutput output) throws IOException {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("SPRING_DATASOURCE_URL", "jdbc:postgresql://localhost:" + findFreePort() + "/boardcraft");
        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START").contains("could not connect to its database");
    }

    private static int findFreePort() throws IOException {
        try (ServerSocket socket = new ServerSocket(0)) {
            return socket.getLocalPort();
        }
    }
}
