package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Locked elements on the board socket: the server keeps them as they are, apart from what follows from others. */
class LockTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private final String note = UUID.randomUUID().toString();

    private final String other = UUID.randomUUID().toString();

    @Test
    void aLockedNoteKeepsItsText() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = sharedBoard(ada, "Plan", "bob@example.com", "editor");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        adasTab.put(note(note, 0, 0, "Agenda", true));
        adasTab.next("elements");
        Socket bobsTab = bob.socket(board);
        bobsTab.next("init");

        bobsTab.put(note(note, 0, 0, "Changed", true));

        assertThat(JsonPath.<String>read(bobsTab.next("refused"), "$.code")).isEqualTo("locked");
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();
        assertThat(texts(ada.socket(board).next("init"))).containsExactly("Agenda");
    }

    @Test
    void nothingOfARefusedChangeIsStored() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(note, 0, 0, "Agenda", true), note(other, 300, 0, "Free", false));
        tab.next("elements");

        tab.put(note(note, 0, 0, "Agenda", false, "blue"), note(other, 300, 0, "Changed", false));

        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("locked");
        assertThat(texts(ada.socket(board).next("init"))).containsExactlyInAnyOrder("Agenda", "Free");
    }

    @Test
    void aLockedNoteIsNotDeleted() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(note, 0, 0, "Agenda", true), note(other, 300, 0, "Free", false));
        tab.next("elements");

        tab.delete(other, note);

        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("locked");
        assertThat(texts(ada.socket(board).next("init"))).containsExactlyInAnyOrder("Agenda", "Free");
    }

    @Test
    void anUnlockedNoteCanBeChangedAgain() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(note, 0, 0, "Agenda", true));
        tab.next("elements");

        tab.put(note(note, 0, 0, "Agenda", false));
        assertThat(JsonPath.<Map<String, Object>>read(tab.next("elements"), "$.elements[0].data"))
            .doesNotContainKey("locked");
        tab.put(note(note, 40, 0, "Changed", false));
        tab.next("elements");

        assertThat(texts(ada.socket(board).next("init"))).containsExactly("Changed");
    }

    @Test
    void aLockedElementIsPlacedByOthers() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(note, 0, 0, "Agenda", true));
        tab.next("elements");

        // Carried by a room, or placed in a table: moved as a whole and brought forward.
        Map<String, Object> placed = new HashMap<>(note(note, 120, -40, "Agenda", true));
        placed.put("z", 7);
        tab.put(placed);

        String stored = tab.next("elements");
        assertThat(JsonPath.<Double>read(stored, "$.elements[0].data.x")).isEqualTo(120.0);
        assertThat(JsonPath.<Double>read(stored, "$.elements[0].z")).isEqualTo(7.0);
    }

    @Test
    void aLockedLineGetsAFreeEndWhenItsElementGoes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.next("init");
        String line = UUID.randomUUID().toString();
        tab.put(note(other, 300, 0, "Free", false),
                line(line, Map.of("x", 0, "y", 0), Map.of("x", 300, "y", 80, "element", other)));
        tab.next("elements");

        tab.put(line(line, Map.of("x", 0, "y", 0), Map.of("x", 300, "y", 80)));
        tab.next("elements");
        tab.put(line(line, Map.of("x", 0, "y", 0), Map.of("x", 500, "y", 80)));

        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("locked");
    }

    @Test
    void aLockedListIsTickedButNotWritten() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.next("init");
        String list = UUID.randomUUID().toString();
        String entry = UUID.randomUUID().toString();
        tab.put(Map.of("id", list, "type", "todo", "z", 1, "data",
                Map.of("x", 0, "y", 0, "w", 240, "color", "yellow", "title", "Plan", "locked", true, "entries",
                        List.of(Map.of("id", entry, "text", "Book room", "done", false)))));
        tab.next("elements");

        tab.send("todo", Map.of("element", list, "op", Map.of("op", "done", "entry", entry, "done", true)));
        String ticked = tab.next("elements");
        assertThat(JsonPath.<List<Boolean>>read(ticked, "$.elements[0].data.entries[*].done")).containsExactly(true);
        assertThat(JsonPath.<Boolean>read(ticked, "$.elements[0].data.locked")).isTrue();
        tab.send("todo", Map.of("element", list, "op", Map.of("op", "text", "entry", entry, "text", "Cancel")));

        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("locked");
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    private static List<String> texts(String init) {
        return JsonPath.read(init, "$.elements[*].data.text");
    }

    private static Map<String, Object> note(String id, double x, double y, String text, boolean locked) {
        return note(id, x, y, text, locked, "yellow");
    }

    private static Map<String, Object> note(String id, double x, double y, String text, boolean locked,
            String color) {
        Map<String, Object> data = new HashMap<>(
                Map.of("x", x, "y", y, "w", 160, "h", 160, "color", color, "text", text));
        if (locked) {
            data.put("locked", true);
        }
        return Map.of("id", id, "type", "note", "z", 1, "data", data);
    }

    private static Map<String, Object> line(String id, Map<String, Object> from, Map<String, Object> to) {
        return Map.of("id", id, "type", "line", "z", 2, "data",
                Map.of("from", from, "to", to, "color", "ink", "width", 2, "startHead", false, "endHead", true,
                        "locked", true));
    }
}
