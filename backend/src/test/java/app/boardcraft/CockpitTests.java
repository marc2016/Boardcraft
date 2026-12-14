package app.boardcraft;

import java.sql.Timestamp;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.instances.ServerInstances;

import static org.assertj.core.api.Assertions.assertThat;

/** The admin cockpit (#95): the heartbeat of each server instance, totals and history. */
class CockpitTests extends IntegrationTest {

    @Autowired
    ServerInstances instances;

    @BeforeEach
    void onlyThisInstance() {
        this.jdbc.sql("DELETE FROM server_instances WHERE id <> ?").param(this.instances.id()).update();
        this.jdbc.sql("DELETE FROM server_load_samples").update();
    }

    @Test
    void showsTheLoadOfThisInstanceWithCountsOnly() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(admin, "Planning");
        assertThat(admin.post("/api/boards/" + board + "/members",
                Map.of("email", "grace@example.com", "role", "editor")).status()).isEqualTo(201);
        admin.socket(board).next("init");
        admin.socket(board).next("init");
        grace.socket(board).next("init");

        Browser.Response cockpit = admin.get("/api/admin/cockpit");

        assertThat(cockpit.status()).isEqualTo(200);
        assertThat(cockpit.<String>read("$.answeredBy")).isEqualTo(this.instances.id().toString());
        assertThat(cockpit.<List<String>>read("$.instances[*].id")).containsExactly(this.instances.id().toString());
        assertThat(cockpit.<Boolean>read("$.instances[0].reachable")).isTrue();
        assertThat(cockpit.<Integer>read("$.instances[0].connections")).isEqualTo(3);
        assertThat(cockpit.<Integer>read("$.instances[0].people")).isEqualTo(2);
        assertThat(cockpit.<Integer>read("$.instances[0].guests")).isZero();
        assertThat(cockpit.<Integer>read("$.instances[0].boards")).isEqualTo(1);
        assertThat(cockpit.<Number>read("$.instances[0].heapUsed").longValue()).isPositive();
        assertThat(cockpit.<Integer>read("$.instances[0].poolMax")).isPositive();
        assertThat(cockpit.<String>read("$.instances[0].version")).isNotBlank();
        assertThat(cockpit.<Integer>read("$.totals.people")).isEqualTo(2);
        assertThat(cockpit.<Integer>read("$.totals.connections")).isEqualTo(3);
        assertThat(cockpit.<Integer>read("$.totals.boards")).isEqualTo(1);
        assertThat(cockpit.<Integer>read("$.totals.accounts")).isEqualTo(2);
        // Counts only: no board, account or name.
        assertThat(cockpit.body()).doesNotContain(board, "grace@example.com", "Planning", idOf("grace@example.com"));
    }

    @Test
    void anInstanceThatStoppedReportingIsUnreachableAndLeftOutOfTheTotals() {
        Browser admin = signedIn("admin@example.com");
        UUID silent = UUID.randomUUID();
        UUID gone = UUID.randomUUID();
        insertInstance(silent, "worker-2", Duration.ofMinutes(1), 7);
        insertInstance(gone, "worker-3", Duration.ofDays(2), 9);

        Browser.Response cockpit = admin.get("/api/admin/cockpit");

        assertThat(cockpit.<List<String>>read("$.instances[*].name")).hasSize(3).contains("worker-2", "worker-3");
        assertThat(cockpit.<List<Boolean>>read("$.instances[?(@.name == 'worker-2')].reachable"))
            .containsExactly(false);
        assertThat(cockpit.<Integer>read("$.totals.people")).isZero();

        // A day without a heartbeat and the instance is forgotten.
        this.instances.sample();
        assertThat(admin.get("/api/admin/cockpit").<List<String>>read("$.instances[*].id"))
            .containsExactly(this.instances.id().toString(), silent.toString());
    }

    @Test
    void keepsOneSamplePerMinuteForTheLastHour() {
        Browser admin = signedIn("admin@example.com");
        String board = createBoard(admin, "Planning");
        admin.socket(board).next("init");
        this.instances.sample();
        this.instances.sample();
        this.clock.advance(Duration.ofMinutes(1));
        this.instances.sample();

        Browser.Response cockpit = admin.get("/api/admin/cockpit");

        assertThat(cockpit.<List<Integer>>read("$.history[*].people")).containsExactly(1, 1);
        assertThat(cockpit.<List<Integer>>read("$.history[*].boards")).containsExactly(1, 1);

        // Older than the hour shown: left out, and after two hours deleted.
        this.clock.advance(Duration.ofMinutes(61));
        assertThat(admin.get("/api/admin/cockpit").<List<Integer>>read("$.history[*].people")).isEmpty();
        this.clock.advance(Duration.ofHours(1));
        this.instances.sample();
        assertThat(this.jdbc.sql("SELECT count(*) FROM server_load_samples").query(Integer.class).single())
            .isEqualTo(1);
    }

    @Test
    void onlyForAdministrators() {
        signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");

        assertThat(grace.get("/api/admin/cockpit").status()).isEqualTo(403);
        assertThat(browser().get("/api/admin/cockpit").status()).isEqualTo(401);
    }

    private void insertInstance(UUID id, String name, Duration silentFor, int people) {
        this.jdbc.sql("""
                INSERT INTO server_instances (id, name, version, started_at, last_seen, connections, people, guests,
                    boards, heap_used, heap_max)
                VALUES (?, ?, '0.2.0', ?, ?, ?, ?, 0, 1, 1000, 2000)
                """)
            .params(id, name, Timestamp.from(this.clock.instant().minus(Duration.ofDays(3))),
                    Timestamp.from(this.clock.instant().minus(silentFor)), people, people)
            .update();
    }
}
