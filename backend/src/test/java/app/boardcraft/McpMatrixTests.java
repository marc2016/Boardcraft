package app.boardcraft;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** 2×2 matrices made and filled through the tools of assistants (#398). */
class McpMatrixTests extends IntegrationTest {

    private static final String AT = "$.elements[?(@.id == '%s')]";

    @Test
    void aMatrixIsCreatedWithItsAxesAndQuadrants() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "matrix", "x", 0, "y", 0, "xAxis", "Effort", "yAxis", "Value", "quadrants",
                        List.of("Quick wins", "Big bets", "Fill-ins", "Time sinks"), "quadrantColors",
                        List.of("green", "blue", "yellow", "red")))));
        assertThat(created.failed()).as(created.result()).isFalse();
        String matrix = JsonPath.read(created.result(), "$.created[0].id");
        assertThat(JsonPath.<String>read(created.result(), "$.created[0].type")).isEqualTo("matrix");
        // As large as a new matrix in the app: room for a few notes in each quadrant.
        assertThat(JsonPath.<Number>read(created.result(), "$.created[0].w").doubleValue()).isGreaterThanOrEqualTo(400);

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(matrix) + ".xAxis")).containsExactly("Effort");
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(matrix) + ".yAxis")).containsExactly("Value");
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(matrix) + ".quadrants[*].title"))
            .containsExactly("Quick wins", "Big bets", "Fill-ins", "Time sinks");

        // Renaming one quadrant keeps the others.
        Assistant.Answer renamed = claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", matrix, "quadrants", List.of("Now"), "yAxis", "Impact"))));
        assertThat(renamed.failed()).as(renamed.result()).isFalse();
        read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(matrix) + ".quadrants[*].title"))
            .containsExactly("Now", "Big bets", "Fill-ins", "Time sinks");
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(matrix) + ".yAxis")).containsExactly("Impact");

        // Five quadrants are no matrix.
        Assistant.Answer five = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "matrix", "quadrants", List.of("a", "b", "c", "d", "e")))));
        assertThat(five.failed()).isTrue();
        assertThat(five.result()).contains("at most 4");
    }

    @Test
    void notesAreSortedIntoQuadrants() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "matrix", "x", 0, "y", 0, "xAxis", "Effort", "yAxis", "Value"),
                        Map.of("type", "note", "text", "Newsletter", "x", 2000, "y", 0))))
            .result();
        String matrix = JsonPath.read(created, "$.created[0].id");
        String newsletter = JsonPath.read(created, "$.created[1].id");

        Assistant.Answer sorted = claude.call("sort_into_matrix",
                Map.of("boardId", board, "matrix", matrix, "notes",
                        List.of(Map.of("id", newsletter, "quadrant", "bottom-right"),
                                Map.of("text", "Fix the login", "quadrant", "top-left"),
                                Map.of("text", "Dark mode", "quadrant", "top-right"))));
        assertThat(sorted.failed()).as(sorted.result()).isFalse();
        assertThat(JsonPath.<List<String>>read(sorted.result(), "$.sorted[*].type")).containsOnly("note");

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, AT.formatted(newsletter) + ".matrix.quadrant"))
            .containsExactly("bottom-right");
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.text == 'Fix the login')].matrix.quadrant"))
            .containsExactly("top-left");
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.text == 'Dark mode')].matrix.quadrant"))
            .containsExactly("top-right");

        // A quadrant that names nothing is refused with the names that work.
        Assistant.Answer wrong = claude.call("sort_into_matrix", Map.of("boardId", board, "matrix", matrix, "notes",
                List.of(Map.of("text", "Somewhere", "quadrant", "middle"))));
        assertThat(wrong.failed()).isTrue();
        assertThat(wrong.result()).contains("top-left");
    }

    @Test
    void aFullQuadrantMakesTheMatrixGrow() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "matrix", "x", 0, "y", 0, "w", 400, "h", 300))))
            .result();
        String matrix = JsonPath.read(created, "$.created[0].id");
        claude.call("sort_into_matrix", Map.of("boardId", board, "matrix", matrix, "notes",
                List.of(Map.of("text", "Already here", "quadrant", "bottom-right"))));

        List<Map<String, Object>> many = new ArrayList<>();
        for (int i = 1; i <= 12; i++) {
            many.add(Map.of("text", "Idea " + i, "quadrant", "top-left"));
        }
        Assistant.Answer sorted = claude.call("sort_into_matrix",
                Map.of("boardId", board, "matrix", matrix, "notes", many));
        assertThat(sorted.failed()).as(sorted.result()).isFalse();
        assertThat(sorted.result()).contains("grew");

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<Number>>read(read, AT.formatted(matrix) + ".w").getFirst().doubleValue())
            .isGreaterThan(400);
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.text =~ /Idea .*/)].matrix.quadrant"))
            .hasSize(12)
            .containsOnly("top-left");
        // What lay in the matrix stays in its quadrant.
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.text == 'Already here')].matrix.quadrant"))
            .containsExactly("bottom-right");
        List<Map<String, Object>> notes = JsonPath.read(read, "$.elements[?(@.type == 'note')]");
        for (Map<String, Object> one : notes) {
            for (Map<String, Object> other : notes) {
                if (one != other) {
                    assertThat(overlap(one, other)).as("%s and %s", one.get("text"), other.get("text")).isFalse();
                }
            }
        }
    }

    @Test
    void aLockedMatrixDoesNotGrow() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "matrix", "x", 0, "y", 0, "w", 400, "h", 300))))
            .result();
        String matrix = JsonPath.read(created, "$.created[0].id");
        claude.call("lock_elements", Map.of("boardId", board, "ids", List.of(matrix), "locked", true));
        List<Map<String, Object>> many = new ArrayList<>();
        for (int i = 1; i <= 8; i++) {
            many.add(Map.of("text", "Idea " + i, "quadrant", "top-left"));
        }
        Assistant.Answer refused = claude.call("sort_into_matrix",
                Map.of("boardId", board, "matrix", matrix, "notes", many));
        assertThat(refused.failed()).isTrue();
        assertThat(refused.result()).contains("locked");
    }

    private static boolean overlap(Map<String, Object> a, Map<String, Object> b) {
        double ax = ((Number) a.get("x")).doubleValue();
        double ay = ((Number) a.get("y")).doubleValue();
        double bx = ((Number) b.get("x")).doubleValue();
        double by = ((Number) b.get("y")).doubleValue();
        return ax < bx + ((Number) b.get("w")).doubleValue() && bx < ax + ((Number) a.get("w")).doubleValue()
                && ay < by + ((Number) b.get("h")).doubleValue() && by < ay + ((Number) a.get("h")).doubleValue();
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
