package app.boardcraft;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

/** What assistants read of the results people left on a board, and of boards too large for one answer. */
class McpReadingResultsTests extends IntegrationTest {

    @Test
    void reactionsAreCountedAndMoodMetersGiveNoSingleAnonymousValue() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        for (String email : List.of("bob@example.com", "grace@example.com")) {
            assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", email, "role", "editor")).status())
                .isEqualTo(201);
        }
        Assistant claude = assistant(personalToken(ada, "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Pair more"), Map.of("type", "note", "text", "Fewer meetings"),
                        Map.of("type", "mood"), Map.of("type", "mood", "named", true))))
            .result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        Socket bobsTab = bob.socket(board);
        bobsTab.next("init");
        adasTab.send("react", Map.of("element", ids.get(0), "emoji", "thumbs-up", "on", true));
        adasTab.next("reactions");
        bobsTab.send("react", Map.of("element", ids.get(0), "emoji", "thumbs-up", "on", true));
        bobsTab.send("react", Map.of("element", ids.get(0), "emoji", "heart", "on", true));
        adasTab.next("reactions");
        adasTab.next("reactions");
        for (String meter : ids.subList(2, 4)) {
            adasTab.send("mood", Map.of("element", meter, "op", Map.of("op", "set", "value", 20)));
            adasTab.next("elements");
            bobsTab.send("mood", Map.of("element", meter, "op", Map.of("op", "set", "value", 80)));
            adasTab.next("elements");
        }

        String read = claude.call("read_board", Map.of("boardId", board)).result();

        assertThat(JsonPath.<Integer>read(read, "$.elements[0].reactions.thumbs-up")).isEqualTo(2);
        assertThat(JsonPath.<Integer>read(read, "$.elements[0].reactions.heart")).isEqualTo(1);
        assertThat(JsonPath.<Map<String, Object>>read(read, "$.elements[1]")).doesNotContainKey("reactions");
        // Who reacted is not told.
        assertThat(JsonPath.<Map<String, Object>>read(read, "$.elements[0]").toString()).doesNotContain("Name of");
        // Two sliders on an anonymous meter could be tied to their people: only their number is told.
        Map<String, Object> anonymous = JsonPath.read(read, "$.elements[2]");
        assertThat(anonymous).containsEntry("answers", 2).containsEntry("tooFew", true)
            .doesNotContainKeys("average", "lowest", "highest", "values");
        // A named meter shows its names on the board anyway.
        Map<String, Object> named = JsonPath.read(read, "$.elements[3]");
        assertThat(named).containsEntry("answers", 2).containsEntry("average", 50).containsEntry("lowest", 20)
            .containsEntry("highest", 80);
        assertThat(JsonPath.<List<Integer>>read(read, "$.elements[3].values[*].value")).containsExactly(20, 80);
        assertThat(JsonPath.<Map<String, Integer>>read(read, "$.kinds")).containsEntry("note", 2).containsEntry("mood", 2);
        assertThat(JsonPath.<Integer>read(read, "$.bounds.w")).isPositive();

        // With a third slider the anonymous meter gives its aggregates, and still no single value.
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        gracesTab.send("mood", Map.of("element", ids.get(2), "op", Map.of("op", "set", "value", 50)));
        gracesTab.next("elements");
        Map<String, Object> three = JsonPath
            .read(claude.call("read_board", Map.of("boardId", board, "types", List.of("mood"))).result(), "$.elements[0]");
        assertThat(three).containsEntry("answers", 3).containsEntry("average", 50).containsEntry("lowest", 20)
            .containsEntry("highest", 80).doesNotContainKeys("values", "tooFew");
    }

    @Test
    void aMatrixListsTheNotesInEachQuadrantAndTheNotesNameTheirQuadrant() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Priorities");
        Socket tab = ada.socket(board);
        tab.next("init");
        String matrix = UUID.randomUUID().toString();
        String quickWin = UUID.randomUUID().toString();
        String timeSink = UUID.randomUUID().toString();
        String outside = UUID.randomUUID().toString();
        // A matrix of 1044 by 844: its quadrants are 500 by 400 beside the axis band of 44.
        tab.put(Map.of("id", matrix, "type", "matrix", "z", 1, "data", Map.of("x", 0, "y", 0, "w", 1044, "h", 844,
                "color", "blue", "xAxis", "Effort", "yAxis", "Value", "quadrants",
                List.of(Map.of("title", "Quick wins", "color", "green"), Map.of("title", "Big bets"),
                        Map.of("title", "Fill-ins"), Map.of("title", "Time sinks")))),
                note(quickWin, 100, 100, "Dark mode"), note(timeSink, 900, 700, "Rewrite"),
                note(outside, 2000, 100, "Elsewhere"));
        tab.next("elements");
        Assistant claude = assistant(personalToken(ada, "read"));

        String read = claude.call("read_board", Map.of("boardId", board)).result();

        String at = "$.elements[?(@.id == '%s')]";
        assertThat(JsonPath.<List<String>>read(read, at.formatted(matrix) + ".xAxis")).containsExactly("Effort");
        assertThat(JsonPath.<List<String>>read(read, at.formatted(matrix) + ".quadrants[*].title").toString())
            .isEqualTo("[\"Quick wins\",\"Big bets\",\"Fill-ins\",\"Time sinks\"]");
        assertThat(JsonPath.<List<String>>read(read, at.formatted(matrix) + ".quadrants[0].notes[*]"))
            .containsExactly(quickWin);
        assertThat(JsonPath.<List<String>>read(read, at.formatted(matrix) + ".quadrants[3].notes[*]"))
            .containsExactly(timeSink);
        assertThat(JsonPath.<List<String>>read(read, at.formatted(matrix) + ".quadrants[1].notes")).isEmpty();
        assertThat(JsonPath.<List<String>>read(read, at.formatted(quickWin) + ".matrix.quadrant"))
            .containsExactly("top-left");
        assertThat(JsonPath.<List<String>>read(read, at.formatted(timeSink) + ".matrix.id")).containsExactly(matrix);
        assertThat(JsonPath.<List<Object>>read(read, at.formatted(outside) + ".matrix")).isEmpty();
    }

    /** A note of 100 whose middle lies at the point. */
    private static Map<String, Object> note(String id, int x, int y, String text) {
        return Map.of("id", id, "type", "note", "z", 2, "data",
                Map.of("x", x - 50, "y", y - 50, "w", 100, "h", 100, "color", "yellow", "text", text));
    }

    @Test
    void aLargeBoardIsReadInPages() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Everything");
        Assistant claude = assistant(personalToken(ada, "write"));
        for (int batch = 0; batch < 7; batch++) {
            List<Map<String, Object>> notes = new ArrayList<>();
            for (int i = 0; i < 200; i++) {
                notes.add(Map.of("type", "note", "text", "Note " + (batch * 200 + i), "x", i * 150, "y", batch * 150));
            }
            assertThat(claude.call("create_elements", Map.of("boardId", board, "elements", notes)).failed()).isFalse();
        }

        String first = claude.call("read_board", Map.of("boardId", board)).result();

        assertThat(JsonPath.<List<Object>>read(first, "$.elements")).hasSize(1000);
        assertThat(JsonPath.<Integer>read(first, "$.elementCount")).isEqualTo(1400);
        assertThat(JsonPath.<Integer>read(first, "$.kinds.note")).isEqualTo(1400);
        assertThat(JsonPath.<Integer>read(first, "$.leftOut")).isEqualTo(400);
        assertThat(JsonPath.<Integer>read(first, "$.nextOffset")).isEqualTo(1000);

        String second = claude.call("read_board", Map.of("boardId", board, "offset", 1000)).result();

        assertThat(JsonPath.<List<String>>read(second, "$.elements[*].text")).hasSize(400).contains("Note 1399")
            .doesNotContainAnyElementsOf(JsonPath.<List<String>>read(first, "$.elements[*].text"));
        assertThat(JsonPath.<Map<String, Object>>read(second, "$")).doesNotContainKeys("leftOut", "nextOffset");
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude " + access, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
