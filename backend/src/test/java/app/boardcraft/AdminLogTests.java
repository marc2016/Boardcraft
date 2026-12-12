package app.boardcraft;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The log of what administrators did. */
class AdminLogTests extends IntegrationTest {

    @Test
    void everyActionIsLoggedNewestFirstWithTheNamesItHadThen() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        createBoard(grace, "Plans");
        String path = "/api/admin/accounts/" + idOf("grace@example.com");

        admin.put(path + "/disabled", Map.of("disabled", true));
        admin.put(path + "/disabled", Map.of("disabled", false));
        admin.put(path + "/admin", Map.of("admin", true));
        admin.put(path + "/admin", Map.of("admin", false));
        admin.post(path + "/password-reset-link", null);
        admin.put("/api/admin/settings", Map.of("registrationOpen", false, "noteSize", 144));
        assertThat(admin.delete(path + "?boards=delete").status()).isEqualTo(204);

        Browser.Response log = admin.get("/api/admin/log");
        assertThat(log.status()).isEqualTo(200);
        assertThat(log.<List<String>>read("$[*].action")).containsExactly("deleted", "settings", "reset_link",
                "removed_admin", "made_admin", "enabled", "disabled");
        assertThat(log.<List<String>>read("$[*].actorName")).containsOnly("Name of admin@example.com (admin@example.com)");
        assertThat(log.<String>read("$[0].targetName")).isEqualTo("Name of grace@example.com (grace@example.com)");
        assertThat(log.<Integer>read("$[0].details.boards")).isEqualTo(1);
        assertThat(log.<String>read("$[0].details.choice")).isEqualTo("delete");
        // Only what changed: the note size was already 144.
        assertThat(log.<Map<String, Object>>read("$[1].details")).containsExactly(Map.entry("registrationOpen", false));
        assertThat(log.<String>read("$[1].targetName")).isNull();

        long third = log.<Number>read("$[2].id").longValue();
        assertThat(admin.get("/api/admin/log?before=" + third + "&limit=2").<List<String>>read("$[*].action"))
            .containsExactly("removed_admin", "made_admin");
    }

    @Test
    void refusedActionsAreNotLoggedAndOnlyAdministratorsReadTheLog() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        admin.put("/api/admin/accounts/" + idOf("admin@example.com") + "/disabled", Map.of("disabled", true));

        assertThat(admin.get("/api/admin/log").<List<Object>>read("$")).isEmpty();
        assertThat(grace.get("/api/admin/log").status()).isEqualTo(403);
    }
}
