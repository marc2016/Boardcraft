package app.boardcraft;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Tidying up a board in one step through the tools of assistants. */
class McpTidyTests extends IntegrationTest {

    @Test
    void aMessyBoardIsTidiedWithoutOverlapsAndBlocksStayTogether() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements", List.of(
                Map.of("type", "note", "ref", "a", "text", "A", "x", 0, "y", 0),
                Map.of("type", "note", "ref", "b", "text", "B", "x", 50, "y", 40, "color", "blue"),
                Map.of("type", "note", "text", "C", "x", 90, "y", 20),
                Map.of("type", "shape", "text", "Frame", "x", 30, "y", 60),
                Map.of("type", "note", "text", "Kept", "x", 400, "y", 0),
                Map.of("type", "arrow", "from", Map.of("ref", "a"), "to", Map.of("ref", "b")))))
            .result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");
        claude.call("group_elements", Map.of("boardId", board, "ids", List.of(ids.get(0), ids.get(2))));
        claude.call("lock_elements", Map.of("boardId", board, "ids", List.of(ids.get(4)), "locked", true));
        Map<String, Object> keptBefore = element(claude, board, ids.get(4));
        Map<String, Object> aBefore = element(claude, board, ids.get(0));
        Map<String, Object> cBefore = element(claude, board, ids.get(2));

        String tidied = claude.call("tidy_up", Map.of("boardId", board, "mode", "compact")).result();
        assertThat(JsonPath.<Integer>read(tidied, "$.lockedAndLeft")).isEqualTo(1);
        noOverlaps(claude, board);
        // The locked note stayed; the group kept its shape.
        assertThat(element(claude, board, ids.get(4))).containsAllEntriesOf(Map.of("x", keptBefore.get("x"), "y",
                keptBefore.get("y")));
        Map<String, Object> a = element(claude, board, ids.get(0));
        Map<String, Object> c = element(claude, board, ids.get(2));
        assertThat(num(c, "x") - num(a, "x")).isEqualTo(num(cBefore, "x") - num(aBefore, "x"));
        assertThat(num(c, "y") - num(a, "y")).isEqualTo(num(cBefore, "y") - num(aBefore, "y"));
        // The arrow still joins A and B.
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'line')].from.element"))
            .containsExactly(ids.get(0));

        String byColour = claude.call("tidy_up", Map.of("boardId", board, "mode", "by_color")).result();
        assertThat(JsonPath.<List<Object>>read(byColour, "$.clusters")).hasSize(3);
        noOverlaps(claude, board);
    }

    @Test
    void clustersGetHeadingsAndOnlyTheNamedElementsMove() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        List<Map<String, Object>> notes = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            notes.add(Map.of("type", "note", "text", "Idea " + i, "x", i * 20, "y", i * 10));
        }
        notes.add(Map.of("type", "note", "text", "Elsewhere", "x", 2000, "y", 2000));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements", notes)).result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");

        String tidied = claude.call("tidy_up", Map.of("boardId", board, "mode", "clusters", "ids", ids.subList(0, 6),
                "clusters", List.of(Map.of("name", "Speed", "ids", ids.subList(0, 3)),
                        Map.of("name", "Quality", "ids", ids.subList(3, 5)))))
            .result();
        assertThat(JsonPath.<List<String>>read(tidied, "$.clusters[*].name")).containsExactly("Speed", "Quality");
        // The sixth idea is in no cluster and forms one of its own.
        assertThat(JsonPath.<List<Object>>read(tidied, "$.clusters")).hasSize(3);
        assertThat(JsonPath.<List<String>>read(tidied, "$.headings")).hasSize(2);
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'text')].text"))
            .containsExactlyInAnyOrder("Speed", "Quality");
        assertThat(element(claude, board, ids.get(6))).containsAllEntriesOf(Map.of("x", 2000, "y", 2000));
        noOverlaps(claude, board);

        assertThat(claude.call("tidy_up", Map.of("boardId", board, "mode", "clusters")).failed()).isTrue();
        assertThat(claude.call("tidy_up", Map.of("boardId", board, "mode", "spiral")).failed()).isTrue();
        assertThat(assistant(personalToken(ada, "read")).call("tidy_up", Map.of("boardId", board)).failed())
            .isTrue();
    }

    private static double num(Map<String, Object> element, String field) {
        return ((Number) element.get(field)).doubleValue();
    }

    private static Map<String, Object> element(Assistant claude, String board, String id) {
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        return JsonPath.<List<Map<String, Object>>>read(read, "$.elements[?(@.id == '" + id + "')]").getFirst();
    }

    private static void noOverlaps(Assistant claude, String board) {
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        List<Map<String, Object>> all = JsonPath.read(read, "$.elements[?(@.type != 'line')]");
        for (Map<String, Object> one : all) {
            for (Map<String, Object> other : all) {
                if (one == other || one.get("group") != null && one.get("group").equals(other.get("group"))) {
                    continue;
                }
                boolean overlap = num(one, "x") < num(other, "x") + num(other, "w")
                        && num(one, "x") + num(one, "w") > num(other, "x")
                        && num(one, "y") < num(other, "y") + height(other)
                        && num(one, "y") + height(one) > num(other, "y");
                assertThat(overlap).as("%s on %s", one.get("text"), other.get("text")).isFalse();
            }
        }
    }

    private static double height(Map<String, Object> element) {
        return element.get("h") instanceof Number h ? h.doubleValue() : 48;
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude " + access, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
