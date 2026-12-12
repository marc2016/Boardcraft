package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** To-do lists on a board: entries change one at a time, and nobody overwrites anybody. */
class TodoListTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private final String list = UUID.randomUUID().toString();

    private final String first = UUID.randomUUID().toString();

    private final String second = UUID.randomUUID().toString();

    @Test
    void ticksOfTwoPeopleBothTakeEffect() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = sharedBoard(ada, "Plan", "bob@example.com", "editor");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        adasTab.put(todo(100, false, false));
        adasTab.next("elements");
        Socket bobsTab = bob.socket(board);
        bobsTab.next("init");

        long tick = adasTab.send("todo", Map.of("element", list, "op", done(first)));
        bobsTab.send("todo", Map.of("element", list, "op", done(second)));

        // Both ticks arrive at once: Bob's may be handled first and reach Ada before her own echo.
        String echo = adasTab.next("elements");
        if (!adasId.equals(JsonPath.read(echo, "$.by"))) {
            echo = adasTab.next("elements");
        }
        assertThat(JsonPath.<String>read(echo, "$.by")).isEqualTo(adasId);
        assertThat(JsonPath.<Integer>read(echo, "$.seq")).isEqualTo((int) tick);
        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<Boolean>>read(init, "$.elements[0].data.entries[*].done")).containsExactly(true,
                true);
    }

    @Test
    void movingAListKeepsTheTicksOfOthers() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.put(todo(100, false, false));
        tab.next("elements");
        tab.send("todo", Map.of("element", list, "op", done(first)));
        tab.next("elements");

        // A move sent by somebody whose list is older: its entries are not taken.
        tab.put(todo(400, false, false));
        String moved = tab.next("elements");

        assertThat(JsonPath.<Double>read(moved, "$.elements[0].data.x")).isEqualTo(400.0);
        assertThat(JsonPath.<List<Boolean>>read(moved, "$.elements[0].data.entries[*].done")).containsExactly(true,
                false);
    }

    @Test
    void aListBroughtBackKeepsTheEntriesSent() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.put(todo(100, false, false));
        tab.next("elements");
        tab.delete(list);
        tab.next("elements");

        Map<String, Object> restored = new HashMap<>(todo(100, true, false));
        restored.put("restore", true);
        tab.put(restored);

        assertThat(JsonPath.<List<Boolean>>read(tab.next("elements"), "$.elements[0].data.entries[*].done"))
            .containsExactly(true, false);
    }

    @Test
    void aChangeOfAnEntryThatIsGoneChangesNothing() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.put(todo(100, false, false));
        tab.next("elements");
        tab.send("todo", Map.of("element", list, "op", Map.of("op", "remove", "entry", first)));
        tab.next("elements");

        tab.send("todo", Map.of("element", list, "op", done(first)));
        String answer = tab.next("elements");

        assertThat(JsonPath.<Integer>read(answer, "$.elements[0].version")).isEqualTo(2);
        assertThat(JsonPath.<List<String>>read(answer, "$.elements[0].data.entries[*].id")).containsExactly(second);
    }

    @Test
    void aViewerCannotTick() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Plan", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.put(todo(100, false, false));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");

        viewersTab.send("todo", Map.of("element", list, "op", done(first)));

        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();
    }

    @Test
    void anInvalidChangeIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plan");
        Socket tab = ada.socket(board);
        tab.put(todo(100, false, false));
        tab.next("elements");

        tab.send("todo", Map.of("element", list, "op", Map.of("op", "shuffle")));

        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_todo");
    }

    private Map<String, Object> todo(double x, boolean firstDone, boolean secondDone) {
        return Map.of("id", list, "type", "todo", "z", 1, "data",
                Map.of("x", x, "y", 80, "w", 240, "color", "yellow", "title", "Plan", "entries",
                        List.of(Map.of("id", first, "text", "Book room", "done", firstDone),
                                Map.of("id", second, "text", "Send invite", "done", secondDone))));
    }

    private static Map<String, Object> done(String entry) {
        return Map.of("op", "done", "entry", entry, "done", true);
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
