package app.boardcraft;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers
class DatabaseMigrationTests {

    private static final String HISTORY = "select version, installed_on, success from flyway_schema_history order by installed_rank";

    @Container
    static final PostgreSQLContainer postgres = new PostgreSQLContainer(TestcontainersConfiguration.POSTGRES_IMAGE);

    @Test
    void migratesAFreshDatabaseAndDoesNotReapplyOnRestart() {
        List<Map<String, Object>> afterFirstStart;
        try (ConfigurableApplicationContext context = TestApplication.start(TestApplication.environmentFor(postgres))) {
            afterFirstStart = context.getBean(JdbcTemplate.class).queryForList(HISTORY);
        }
        assertThat(afterFirstStart).isNotEmpty().allSatisfy((row) -> assertThat(row.get("success")).isEqualTo(true));
        assertThat(afterFirstStart).extracting((row) -> row.get("version")).containsExactly("1", "2", "3", "4", "5", "6",
                "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24",
                "25", "26", "27", "28", "29", "30", "31", "32", "33", "34", "35");

        try (ConfigurableApplicationContext context = TestApplication.start(TestApplication.environmentFor(postgres))) {
            List<Map<String, Object>> afterRestart = context.getBean(JdbcTemplate.class).queryForList(HISTORY);
            assertThat(afterRestart).isEqualTo(afterFirstStart);
        }
    }
}
