package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Sticky notes that assistants make are high enough for their text. */
class McpNoteTextTests extends IntegrationTest {

    private static final String LONG = "Wir sollten vor dem nächsten Release eine Woche nur für Fehler und kleine "
            + "Verbesserungen einplanen, damit die Rückmeldungen aus der Beta nicht liegen bleiben und alle wissen, "
            + "was als Nächstes kommt.";

    @Test
    void aNoteWithLongTextGrowsAndTheNotesOfTheCallBelowItMoveDown() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Short", "x", 0, "y", 0),
                        Map.of("type", "note", "text", LONG, "x", 200, "y", 0),
                        Map.of("type", "note", "text", "Below", "x", 200, "y", 168),
                        Map.of("type", "note", "text", "Beside", "x", 400, "y", 168))))
            .result();
        List<Number> heights = JsonPath.read(created, "$.created[*].h");
        List<Number> ys = JsonPath.read(created, "$.created[*].y");
        assertThat(heights.get(0).doubleValue()).isEqualTo(144);
        double grown = heights.get(1).doubleValue();
        assertThat(grown).isGreaterThan(144);
        // The note below the grown one keeps its gap of 24; the one beside stays.
        assertThat(ys.get(2).doubleValue()).isEqualTo(grown + 24);
        assertThat(ys.get(3).doubleValue()).isEqualTo(168);
        assertThat(JsonPath.<String>read(created, "$.note")).contains("1 sticky notes or shapes were made taller");

        // Giving a note longer text through update_elements makes it taller too.
        String shortId = JsonPath.read(created, "$.created[0].id");
        String updated = claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", shortId, "text", LONG)))).result();
        assertThat(JsonPath.<Number>read(updated, "$.updated[0].h").doubleValue()).isEqualTo(grown);
    }

    @Test
    void aShapeIsHighEnoughForItsTextInItsFormat() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "shape", "text", "Short", "x", 0, "y", 0),
                        Map.of("type", "shape", "text", LONG, "textSize", "l", "x", 200, "y", 0),
                        Map.of("type", "shape", "text", "Below", "x", 200, "y", 128))))
            .result();
        List<Number> heights = JsonPath.read(created, "$.created[*].h");
        List<Number> ys = JsonPath.read(created, "$.created[*].y");
        assertThat(heights.get(0).doubleValue()).isEqualTo(104);
        double grown = heights.get(1).doubleValue();
        assertThat(grown).isGreaterThan(300);
        assertThat(ys.get(2).doubleValue()).isEqualTo(grown + 24);

        // A larger text size through update_elements makes the shape taller too, even with a height given.
        String shortId = JsonPath.read(created, "$.created[0].id");
        String updated = claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", shortId, "text", LONG, "textSize", "xl", "h", 104)))).result();
        assertThat(JsonPath.<Number>read(updated, "$.updated[0].h").doubleValue()).isGreaterThan(grown);
    }

    @Test
    void notesInANewTableAreHighEnoughForTheirText() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "write"));
        String table = claude.call("create_table", Map.of("boardId", board, "columns", List.of("Ideas"), "cells",
                List.of(Map.of("column", "Ideas", "notes", List.of(Map.of("text", LONG), Map.of("text", "Short"))))))
            .result();
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        List<Number> heights = JsonPath.read(read, "$.elements[?(@.type == 'note')].h");
        assertThat(heights.stream().mapToDouble(Number::doubleValue).max().orElse(0)).isGreaterThan(144);
        assertThat(table).isNotBlank();
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude " + access, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
