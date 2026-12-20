package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Wheels of fortune (#388): the server picks, everybody sees the same pick, picks can be taken out. */
class WheelTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private static final Duration A_SPIN = Duration.ofSeconds(6);

    private final String wheel = UUID.randomUUID().toString();

    @Test
    void theServerPicksAndEverybodySeesTheSamePick() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = sharedBoard(ada, "Retro", "bob@example.com", "editor");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        adasTab.put(wheel(100, false, Map.of()));
        adasTab.next("elements");
        Socket bobsTab = bob.socket(board);
        bobsTab.next("init");

        adasTab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
        String mine = adasTab.next("elements");
        String bobs = bobsTab.next("elements");

        String winner = JsonPath.read(mine, "$.elements[0].data.spin.winner");
        assertThat(winner).isIn("a", "b", "c");
        assertThat(JsonPath.<String>read(bobs, "$.elements[0].data.spin.winner")).isEqualTo(winner);
        assertThat(JsonPath.<Integer>read(mine, "$.elements[0].data.spin.turns")).isBetween(4, 6);
        assertThat(JsonPath.<Double>read(mine, "$.elements[0].data.spin.offset")).isBetween(0.15, 0.85);
        assertThat(JsonPath.<Long>read(mine, "$.elements[0].data.spin.at")).isPositive()
            .isLessThanOrEqualTo(this.clock.millis());

        // While it turns, a second spin changes nothing.
        bobsTab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
        assertThat(JsonPath.<String>read(bobsTab.next("elements"), "$.elements[0].data.spin.winner"))
            .isEqualTo(winner);
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();

        // The history names who spun.
        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=2");
        assertThat(page.<String>read("$.steps[1].by")).isEqualTo(idOf("ada@example.com"));
    }

    @Test
    void eachOnlyOnceTakesPicksOutUntilStartingOver() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(wheel(100, true, Map.of()));
        tab.next("elements");

        List<String> picked = new java.util.ArrayList<>();
        for (int i = 0; i < 3; i++) {
            tab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
            picked.add(JsonPath.read(tab.next("elements"), "$.elements[0].data.spin.winner"));
            this.clock.advance(A_SPIN);
        }
        assertThat(picked).containsExactlyInAnyOrder("a", "b", "c");

        // Nothing is left: a spin changes nothing.
        tab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
        String unchanged = tab.next("elements");
        assertThat(JsonPath.<List<String>>read(unchanged, "$.elements[0].data.out")).hasSize(3);
        assertThat(JsonPath.<String>read(unchanged, "$.elements[0].data.spin.winner")).isEqualTo(picked.get(2));

        tab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "reset")));
        String reset = tab.next("elements");
        assertThat(reset).doesNotContain("\"out\"").doesNotContain("\"spin\"");
    }

    @Test
    void aPutKeepsTheServersPickACopyStartsWithoutAndUndoBringsItBack() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(wheel(100, false, Map.of("winner", "c", "at", 5, "turns", 4, "offset", 0.5)));
        // A new wheel starts without a pick, even one sent.
        assertThat(tab.next("elements")).doesNotContain("\"spin\"");
        tab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
        String winner = JsonPath.read(tab.next("elements"), "$.elements[0].data.spin.winner");
        String other = winner.equals("a") ? "b" : "a";

        // A move, or an edit of the entries, that sends a pick of its own keeps the stored one.
        tab.put(wheel(400, false, Map.of("winner", other, "at", 5, "turns", 4, "offset", 0.5)));
        String moved = tab.next("elements");
        assertThat(JsonPath.<Double>read(moved, "$.elements[0].data.x")).isEqualTo(400.0);
        assertThat(JsonPath.<String>read(moved, "$.elements[0].data.spin.winner")).isEqualTo(winner);

        String copy = UUID.randomUUID().toString();
        Map<String, Object> copied = new HashMap<>(wheel(600, false, Map.of("winner", winner, "at", 5, "turns", 4,
                "offset", 0.5)));
        copied.put("id", copy);
        tab.put(copied);
        assertThat(tab.next("elements")).doesNotContain("\"spin\"");

        tab.delete(this.wheel);
        tab.next("elements");
        Map<String, Object> restored = new HashMap<>(wheel(400, false, Map.of("winner", winner, "at", 5, "turns", 4,
                "offset", 0.5)));
        restored.put("restore", true);
        tab.put(restored);
        assertThat(JsonPath.<String>read(tab.next("elements"), "$.elements[0].data.spin.winner")).isEqualTo(winner);
    }

    @Test
    void aLockedWheelSpinsAViewerCannotAndNonsenseIsRefused() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Retro", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        Map<String, Object> locked = wheel(100, false, Map.of());
        @SuppressWarnings("unchecked")
        Map<String, Object> data = new HashMap<>((Map<String, Object>) locked.get("data"));
        data.put("locked", true);
        adasTab.put(Map.of("id", this.wheel, "type", "wheel", "z", 1, "data", data));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");

        viewersTab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();

        adasTab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "spin")));
        assertThat(JsonPath.<String>read(adasTab.next("elements"), "$.elements[0].data.spin.winner")).isNotNull();
        adasTab.send("wheel", Map.of("element", this.wheel, "op", Map.of("op", "shout")));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_wheel");
    }

    private Map<String, Object> wheel(int x, boolean once, Map<String, Object> spin) {
        Map<String, Object> data = new HashMap<>(Map.of("x", x, "y", 80, "w", 360, "h", 410, "entries",
                List.of(entry("a", "Ada"), entry("b", "Bob"), entry("c", "Cyd"))));
        if (once) {
            data.put("once", true);
        }
        if (!spin.isEmpty()) {
            data.put("spin", spin);
        }
        return Map.of("id", this.wheel, "type", "wheel", "z", 1, "data", data);
    }

    private static Map<String, Object> entry(String id, String text) {
        return Map.of("id", id, "text", text);
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
