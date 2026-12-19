package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The order of layers and copies of elements through the tools of assistants. */
class McpLayersAndCopiesTests extends IntegrationTest {

    @Test
    void elementsGoToTheFrontAndToTheBackButLockedOnesStay() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "A"), Map.of("type", "note", "text", "B"),
                        Map.of("type", "note", "text", "C"), Map.of("type", "shape", "text", "Frame"))))
            .result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");

        String back = claude.call("order_elements", Map.of("boardId", board, "ids", List.of(ids.get(3)), "to", "back"))
            .result();
        assertThat(JsonPath.<List<String>>read(back, "$.sentToBack[*].text")).containsExactly("Frame");
        assertThat(order(claude, board)).containsExactly("Frame", "A", "B", "C");

        // Two elements keep their order among themselves.
        claude.call("order_elements", Map.of("boardId", board, "ids", List.of(ids.get(1), ids.get(0)), "to", "front"));
        assertThat(order(claude, board)).containsExactly("Frame", "C", "A", "B");

        claude.call("lock_elements", Map.of("boardId", board, "ids", List.of(ids.get(2)), "locked", true));
        String front = claude
            .call("order_elements", Map.of("boardId", board, "ids", List.of(ids.get(2), ids.get(3)), "to", "front"))
            .result();
        assertThat(JsonPath.<List<String>>read(front, "$.lockedAndLeft")).containsExactly(ids.get(2));
        assertThat(order(claude, board)).containsExactly("C", "A", "B", "Frame");

        assertThat(claude.call("order_elements", Map.of("boardId", board, "ids", ids, "to", "up")).failed()).isTrue();
        assertThat(assistant(personalToken(ada, "read"))
            .call("order_elements", Map.of("boardId", board, "ids", ids, "to", "front"))
            .failed()).isTrue();
    }

    @Test
    void copiesLieInARowAndLinesBetweenCopiedElementsJoinTheCopies() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = createBoard(ada, "Plans");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "bob@example.com", "role", "viewer"))
            .status()).isEqualTo(201);
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Card", "x", 0, "y", 0)))).result();
        String note = JsonPath.read(created, "$.created[0].id");
        claude.call("lock_elements", Map.of("boardId", board, "ids", List.of(note), "locked", true));

        String copied = claude
            .call("duplicate_elements", Map.of("boardId", board, "ids", List.of(note), "copies", 3, "dx", 168))
            .result();
        assertThat(JsonPath.<List<Number>>read(copied, "$.copied[*].x").stream().map(Number::intValue).toList())
            .containsExactly(168, 336, 504);
        assertThat(JsonPath.<List<Number>>read(copied, "$.copied[*].y").stream().map(Number::intValue).toList())
            .containsOnly(0);
        assertThat(JsonPath.<List<String>>read(copied, "$.copied[*].copyOf")).containsOnly(note);
        // The copies of a locked note are not locked; the original stays locked.
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.locked == true)].id")).containsExactly(note);

        String shapes = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "shape", "ref", "a", "text", "From", "x", 0, "y", 400),
                        Map.of("type", "shape", "ref", "b", "text", "To", "x", 400, "y", 400),
                        Map.of("type", "arrow", "from", Map.of("ref", "a"), "to", Map.of("ref", "b")))))
            .result();
        List<String> ids = JsonPath.read(shapes, "$.created[*].id");
        claude.call("group_elements", Map.of("boardId", board, "ids", ids.subList(0, 2)));
        String twice = claude.call("duplicate_elements", Map.of("boardId", board, "ids", ids, "dy", 200)).result();
        List<String> copies = JsonPath.read(twice, "$.copied[?(@.type == 'shape')].id");
        String from = JsonPath.<List<String>>read(twice, "$.copied[?(@.type == 'line')].from.element").getFirst();
        String to = JsonPath.<List<String>>read(twice, "$.copied[?(@.type == 'line')].to.element").getFirst();
        assertThat(List.of(from, to)).containsExactlyElementsOf(copies);
        // The copies form a group of their own.
        List<String> groups = JsonPath.read(twice, "$.copied[?(@.type == 'shape')].group");
        String original = JsonPath
            .<List<String>>read(claude.call("read_board", Map.of("boardId", board)).result(),
                    "$.elements[?(@.text == 'From' && @.y == 400)].group")
            .getFirst();
        assertThat(groups).hasSize(2).containsOnly(groups.getFirst()).doesNotContain(original);

        // Too many, a viewer and a token that only reads create nothing.
        Assistant.Answer many = claude.call("duplicate_elements",
                Map.of("boardId", board, "ids", ids, "copies", 21));
        assertThat(many.failed()).isTrue();
        int before = JsonPath.<List<String>>read(claude.call("read_board", Map.of("boardId", board)).result(),
                "$.elements[*].id")
            .size();
        assertThat(assistant(personalToken(bob, "write"))
            .call("duplicate_elements", Map.of("boardId", board, "ids", ids))
            .failed()).isTrue();
        assertThat(assistant(personalToken(ada, "read"))
            .call("duplicate_elements", Map.of("boardId", board, "ids", ids))
            .failed()).isTrue();
        assertThat(JsonPath.<List<String>>read(claude.call("read_board", Map.of("boardId", board)).result(),
                "$.elements[*].id"))
            .hasSize(before);
    }

    @Test
    void topicsBringTheirBranchAndTablesTheirNotes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String map = claude
            .call("create_mind_map",
                    Map.of("boardId", board, "centre",
                            Map.of("text", "Launch", "children",
                                    List.of(Map.of("text", "Marketing", "children",
                                            List.of(Map.of("text", "Newsletter"))), Map.of("text", "Product")))))
            .result();
        String marketing = JsonPath.<List<String>>read(map, "$.created[?(@.text == 'Marketing')].id").getFirst();
        String centre = JsonPath.read(map, "$.centre");

        String branch = claude.call("duplicate_elements", Map.of("boardId", board, "ids", List.of(marketing)))
            .result();
        assertThat(JsonPath.<List<String>>read(branch, "$.copied[*].text")).containsExactlyInAnyOrder("Marketing",
                "Newsletter");
        // The copy hangs beside its original, and the map is laid out: no two topics on top of each other.
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.parent == '" + centre + "')].text"))
            .containsExactlyInAnyOrder("Marketing", "Marketing", "Product");
        List<Map<String, Object>> topics = JsonPath.read(read, "$.elements[*]");
        for (Map<String, Object> one : topics) {
            for (Map<String, Object> other : topics) {
                assertThat(one == other || !overlap(one, other)).as("%s on %s", one.get("text"), other.get("text"))
                    .isTrue();
            }
        }

        // A copied centre is a map of its own.
        String whole = claude.call("duplicate_elements", Map.of("boardId", board, "ids", List.of(centre), "dy", 900))
            .result();
        assertThat(JsonPath.<List<String>>read(whole, "$.copied[*].id")).hasSize(6);

        String table = JsonPath.read(claude.call("create_table", Map.of("boardId", board, "columns",
                List.of("Good", "Bad"), "cells",
                List.of(Map.of("column", "Good", "notes", List.of(Map.of("text", "Pairing")))), "x", 3000, "y", 0))
            .result(), "$.table");
        String tables = claude.call("duplicate_elements", Map.of("boardId", board, "ids", List.of(table), "dx", 1000))
            .result();
        String copy = JsonPath.<List<String>>read(tables, "$.copied[?(@.type == 'table')].id").getFirst();
        assertThat(JsonPath.<List<String>>read(tables, "$.copied[?(@.type == 'note')].cell.table"))
            .containsExactly(copy);
        // A note copied without its table leaves the cell.
        String inCell = JsonPath.<List<String>>read(tables, "$.copied[?(@.type == 'note')].id").getFirst();
        String alone = claude.call("duplicate_elements", Map.of("boardId", board, "ids", List.of(inCell))).result();
        assertThat(JsonPath.<List<Object>>read(alone, "$.copied[*].cell")).isEmpty();
    }

    private static List<String> order(Assistant claude, String board) {
        // read_board lists the elements from the lowest to the highest.
        return JsonPath.read(claude.call("read_board", Map.of("boardId", board)).result(), "$.elements[*].text");
    }

    private static boolean overlap(Map<String, Object> one, Map<String, Object> other) {
        double ax = ((Number) one.get("x")).doubleValue();
        double ay = ((Number) one.get("y")).doubleValue();
        double bx = ((Number) other.get("x")).doubleValue();
        double by = ((Number) other.get("y")).doubleValue();
        return ax < bx + ((Number) other.get("w")).doubleValue() && bx < ax + ((Number) one.get("w")).doubleValue()
                && ay < by + ((Number) other.get("h")).doubleValue() && by < ay + ((Number) one.get("h")).doubleValue();
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude " + access, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }

}
