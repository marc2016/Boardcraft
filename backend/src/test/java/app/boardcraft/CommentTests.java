package app.boardcraft;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Comments on elements on the live connection of a board (#11). */
class CommentTests extends IntegrationTest {

    @Test
    void editorsAndViewersCommentAndEverybodySeesIt() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Talk", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        assertThat(JsonPath.<List<Object>>read(viewersTab.next("init"), "$.comments")).isEmpty();

        String first = UUID.randomUUID().toString();
        long seq = adasTab.send("comment", Map.of("element", note, "id", first, "text", "  Why this?  "));

        for (Socket tab : List.of(adasTab, viewersTab)) {
            String comments = tab.next("comments");
            assertThat(JsonPath.<String>read(comments, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<List<String>>read(comments, "$.elements")).containsExactly(note);
            assertThat(JsonPath.<List<String>>read(comments, "$.comments[*].id")).containsExactly(first);
            assertThat(JsonPath.<List<String>>read(comments, "$.comments[*].text")).containsExactly("Why this?");
            assertThat(JsonPath.<List<String>>read(comments, "$.comments[*].name"))
                .containsExactly("Name of ada@example.com");
        }
        assertThat(seq).isPositive();

        // A viewer answers.
        String second = UUID.randomUUID().toString();
        viewersTab.send("comment", Map.of("element", note, "id", second, "text", "Because."));
        assertThat(JsonPath.<List<String>>read(adasTab.next("comments"), "$.comments[*].id"))
            .containsExactly(first, second);
        viewersTab.next("comments");

        // The viewer cannot delete Ada's comment, but their own; the owner can delete any.
        viewersTab.send("uncomment", Map.of("id", first));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        viewersTab.send("uncomment", Map.of("id", second));
        assertThat(JsonPath.<List<String>>read(adasTab.next("comments"), "$.comments[*].id")).containsExactly(first);
        viewersTab.next("comments");

        // Kept when the board is opened again.
        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.comments[*].text")).containsExactly("Why this?");
        assertThat(JsonPath.<List<String>>read(init, "$.comments[*].element")).containsExactly(note);

        // Deleted with its element and back when it is restored.
        adasTab.delete(note);
        adasTab.next("elements");
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.comments")).isEmpty();
        Map<String, Object> restored = new HashMap<>(note(note));
        restored.put("restore", true);
        adasTab.put(restored);
        assertThat(JsonPath.<List<String>>read(viewersTab.next("comments"), "$.comments[*].id"))
            .containsExactly(first);
    }

    @Test
    void whatIsNotACommentIsRefusedAndTheSameCommentCountsOnce() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        tab.next("init");
        String note = UUID.randomUUID().toString();
        String line = UUID.randomUUID().toString();
        tab.put(note(note), Map.of("id", line, "type", "line", "z", 2, "data",
                Map.of("from", Map.of("x", 0, "y", 0), "to", Map.of("x", 5, "y", 5), "color", "ink", "width", 2,
                        "startHead", false, "endHead", true)));
        tab.next("elements");

        for (Map<String, Object> wrong : List.of(
                Map.<String, Object>of("element", note, "id", UUID.randomUUID().toString(), "text", "   "),
                Map.<String, Object>of("element", note, "id", UUID.randomUUID().toString(), "text", "x".repeat(2001)),
                Map.<String, Object>of("element", note, "id", "42", "text", "Hi"),
                Map.<String, Object>of("element", line, "id", UUID.randomUUID().toString(), "text", "Hi"))) {
            tab.send("comment", wrong);
            assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_comment");
        }

        String id = UUID.randomUUID().toString();
        tab.send("comment", Map.of("element", note, "id", id, "text", "Once"));
        tab.next("comments");
        tab.send("comment", Map.of("element", note, "id", id, "text", "Once"));
        assertThat(JsonPath.<List<String>>read(tab.next("comments"), "$.comments[*].id")).containsExactly(id);
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_comments").query(Integer.class).single()).isOne();
    }

    /** A board of the owner with one more member. */
    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    private static Map<String, Object> note(String id) {
        return Map.of("id", id, "type", "note", "z", 1, "data",
                Map.of("x", 100, "y", 80, "w", 160, "h", 160, "color", "yellow", "text", "Idea"));
    }
}
