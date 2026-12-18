package app.boardcraft;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Mood meters (#323): everybody has one slider per meter, which only they move, named or anonymous. */
class MoodMeterTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private final String meter = UUID.randomUUID().toString();

    @Test
    void everybodyMovesOnlyTheirOwnSlider() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = sharedBoard(ada, "Retro", "bob@example.com", "editor");
        Socket adasTab = ada.socket(board);
        String adasVoter = JsonPath.read(adasTab.next("init"), "$.voter");
        adasTab.put(meter(100, false, List.of()));
        adasTab.next("elements");
        Socket bobsTab = bob.socket(board);
        String bobsVoter = JsonPath.read(bobsTab.next("init"), "$.voter");

        adasTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 20)));
        adasTab.next("elements");
        bobsTab.next("elements");
        bobsTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 80)));
        bobsTab.next("elements");
        adasTab.next("elements");
        adasTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 35)));
        String last = adasTab.next("elements");

        // Each person has their own voter value, the same on every tab, and a key per meter that follows from it.
        assertThat(adasVoter).isNotEqualTo(bobsVoter).matches("[0-9a-f]{64}");
        assertThat(JsonPath.<String>read(ada.socket(board).next("init"), "$.voter")).isEqualTo(adasVoter);
        assertThat(JsonPath.<List<String>>read(last, "$.elements[0].data.votes[*].key"))
            .containsExactly(key(adasVoter, this.meter), key(bobsVoter, this.meter));
        assertThat(JsonPath.<List<Integer>>read(last, "$.elements[0].data.votes[*].value")).containsExactly(35, 80);
        // An anonymous slider carries no name.
        assertThat(last).doesNotContain("\"name\"");

        // Taking one's slider back leaves the others'.
        bobsTab.next("elements");
        bobsTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "unset")));
        assertThat(JsonPath.<List<Integer>>read(bobsTab.next("elements"), "$.elements[0].data.votes[*].value"))
            .containsExactly(35);
    }

    @Test
    void aNamedMeterWritesTheNameAndTheHistoryNamesThePerson() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(meter(100, true, List.of()));
        tab.next("elements");
        tab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 60)));
        String named = tab.next("elements");
        tab.put(meter(100, false, List.of()));
        tab.next("elements");
        tab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 70)));
        tab.next("elements");

        assertThat(JsonPath.<String>read(named, "$.elements[0].data.votes[0].name")).isNotBlank();
        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=4");
        assertThat(page.<List<Integer>>read("$.steps[*].seq")).containsExactly(1, 2, 3, 4);
        assertThat(page.<String>read("$.steps[1].by")).isEqualTo(idOf("ada@example.com"));
        // An answer on an anonymous meter is recorded without a person.
        assertThat(page.<String>read("$.steps[3].by")).isNull();
        assertThat(page.<String>read("$.steps[3].guest")).isNull();
    }

    @Test
    void movingKeepsTheSlidersACopyStartsWithoutAndUndoBringsThemBack() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        String voter = JsonPath.read(tab.next("init"), "$.voter");
        tab.put(meter(100, false, List.of()));
        tab.next("elements");
        tab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 40)));
        tab.next("elements");

        // A move from a browser whose meter is older, even one that sends sliders of its own, keeps those stored.
        tab.put(meter(400, false, List.of(vote("a".repeat(32), 99))));
        String moved = tab.next("elements");
        assertThat(JsonPath.<Double>read(moved, "$.elements[0].data.x")).isEqualTo(400.0);
        assertThat(JsonPath.<List<String>>read(moved, "$.elements[0].data.votes[*].key"))
            .containsExactly(key(voter, this.meter));

        String copy = UUID.randomUUID().toString();
        Map<String, Object> copied = new HashMap<>(meter(600, false, List.of(vote(key(voter, this.meter), 40))));
        copied.put("id", copy);
        tab.put(copied);
        assertThat(JsonPath.<List<Object>>read(tab.next("elements"), "$.elements[0].data.votes")).isEmpty();

        tab.delete(this.meter);
        tab.next("elements");
        Map<String, Object> restored = new HashMap<>(meter(400, false, List.of(vote(key(voter, this.meter), 40))));
        restored.put("restore", true);
        tab.put(restored);
        assertThat(JsonPath.<List<Integer>>read(tab.next("elements"), "$.elements[0].data.votes[*].value"))
            .containsExactly(40);
    }

    @Test
    void aLockedMeterTakesAnswersButIsNotCleared() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        Map<String, Object> locked = meter(100, false, List.of());
        @SuppressWarnings("unchecked")
        Map<String, Object> data = new HashMap<>((Map<String, Object>) locked.get("data"));
        data.put("locked", true);
        tab.put(Map.of("id", this.meter, "type", "mood", "z", 1, "data", data));
        tab.next("elements");

        tab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 10)));
        assertThat(JsonPath.<List<Integer>>read(tab.next("elements"), "$.elements[0].data.votes[*].value"))
            .containsExactly(10);
        tab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "clear")));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("locked");
    }

    @Test
    void aViewerCannotAnswerAndNonsenseIsRefused() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Retro", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        adasTab.put(meter(100, false, List.of()));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");

        viewersTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 10)));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();

        adasTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "set", "value", 140)));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_mood");
        adasTab.send("mood", Map.of("element", this.meter, "op", Map.of("op", "shout")));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_mood");
    }

    private Map<String, Object> meter(int x, boolean named, List<Map<String, Object>> votes) {
        Map<String, Object> data = new HashMap<>(Map.of("x", x, "y", 80, "w", 360, "h", 120, "votes", votes));
        if (named) {
            data.put("named", true);
        }
        return Map.of("id", this.meter, "type", "mood", "z", 1, "data", data);
    }

    private static Map<String, Object> vote(String key, int value) {
        return Map.of("key", key, "value", value);
    }

    /** The key of a person's slider on a meter, as browsers compute it. */
    private static String key(String voter, String meter) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest((voter + ":" + meter).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 32);
        }
        catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
