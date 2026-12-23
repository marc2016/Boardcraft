package app.boardcraft;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** Drawing with the pen through the tools of assistants (#419). */
class McpDrawTests extends IntegrationTest {

    private static final String CIRCLE = "M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z";

    private static final String SQUARE = "M120 0 h80 v80 h-80 Z";

    @Test
    void aDrawingBecomesGroupedPenStrokesAtItsPlaceAndSize() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        Socket tab = ada.socket(board);
        tab.next("init");

        Assistant.Answer drawn = claude.call("draw_with_pen", Map.of("boardId", board, "x", 100, "y", 200, "w", 300,
                "strokes", List.of(Map.of("path", CIRCLE, "color", "orange", "width", 6),
                        Map.of("path", SQUARE, "highlight", true, "width", 16))));
        assertThat(drawn.failed()).as(drawn.result()).isFalse();
        // Circle and square are 200 units wide together: at 300 everything is one and a half times as large.
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.box.x")).isEqualTo(100);
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.box.y")).isEqualTo(200);
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.box.w")).isEqualTo(300);
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.box.h")).isEqualTo(150);
        assertThat(JsonPath.<List<String>>read(drawn.result(), "$.drawn[*].type")).containsExactly("pen", "pen");
        String group = JsonPath.read(drawn.result(), "$.group");
        assertThat(JsonPath.<List<String>>read(drawn.result(), "$.drawn[*].group")).containsExactly(group, group);
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.drawn[1].x")).isEqualTo(280);
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.drawn[1].w")).isEqualTo(120);

        // Everybody on the board gets them as strokes of the pen: points, colour, width, see-through or not.
        String live = tab.next("elements");
        assertThat(JsonPath.<List<String>>read(live, "$.elements[*].type")).containsExactly("pen", "pen");
        assertThat(JsonPath.<String>read(live, "$.elements[0].data.color")).isEqualTo("orange");
        assertThat(JsonPath.<Number>read(live, "$.elements[0].data.width").doubleValue()).isEqualTo(6);
        assertThat(JsonPath.<Boolean>read(live, "$.elements[0].data.highlight")).isFalse();
        assertThat(JsonPath.<String>read(live, "$.elements[1].data.color")).isEqualTo("ink");
        assertThat(JsonPath.<Boolean>read(live, "$.elements[1].data.highlight")).isTrue();
        List<Number> circle = JsonPath.read(live, "$.elements[0].data.points");
        assertThat(circle.size() / 2).isGreaterThan(100);
        for (int i = 0; i < circle.size(); i += 2) {
            assertThat(Math.hypot(circle.get(i).doubleValue() - 175, circle.get(i + 1).doubleValue() - 275))
                .isCloseTo(75, within(0.3));
        }
        // The square passes through its corners.
        List<Number> square = JsonPath.read(live, "$.elements[1].data.points");
        assertThat(pairs(square)).contains("280.0 200.0", "400.0 200.0", "400.0 320.0", "280.0 320.0");
    }

    @Test
    void withoutAPlaceADrawingGoesIntoFreeSpaceAndOneStrokeIsNoGroup() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Here", "x", 0, "y", 0, "w", 144, "h", 144))));

        String drawn = claude.call("draw_with_pen",
                Map.of("boardId", board, "strokes", List.of(Map.of("path", "M10 10 L60 40")))).result();
        assertThat(JsonPath.<Integer>read(drawn, "$.box.x")).isGreaterThan(144);
        assertThat(JsonPath.<Integer>read(drawn, "$.box.w")).isEqualTo(50);
        assertThat(JsonPath.<Integer>read(drawn, "$.box.h")).isEqualTo(30);
        assertThat(drawn).doesNotContain("group");
    }

    @Test
    void whatCannotBeDrawnIsRefusedAndNothingOfTheCallIsDrawn() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer broken = claude.call("draw_with_pen", Map.of("boardId", board, "strokes",
                List.of(Map.of("path", CIRCLE), Map.of("path", "M10 10 X5"))));
        assertThat(broken.failed()).isTrue();
        assertThat(broken.result()).contains("Stroke 2").contains("\"X\"");

        // The MCP server holds the arguments against the tool's schema before the tool sees them.
        assertThat(refusal(claude, board, Map.of("path", CIRCLE, "color", "yellow"))).contains("color");
        assertThat(refusal(claude, board, Map.of("path", CIRCLE, "width", 40))).contains("width");
        assertThat(refusal(claude, board, Map.of("color", "red"))).contains("path");
        assertThat(refusal(claude, board, Map.of("path", " "))).contains("has no path");
        assertThat(refusal(claude, board, Map.of("path", "M0 0 L20000 0"))).contains("at most 10000");
        // The public API passes them on as they are.
        Script script = script(personalToken(ada, "write"));
        assertThat(script.post("/api/v1/tools/draw_with_pen", Map.of("boardId", board, "strokes",
                List.of(Map.of("path", CIRCLE, "color", "yellow")))).body()).contains("no pen colour");
        assertThat(script.post("/api/v1/tools/draw_with_pen", Map.of("boardId", board, "strokes",
                List.of(Map.of("path", CIRCLE, "width", 40)))).body()).contains("from 1 to 32");
        // Every move is a stroke: 201 are one too many.
        assertThat(refusal(claude, board, Map.of("path", "M0 0 l1 1 ".repeat(201)))).contains("At most 200 strokes");
        // 100 circles of about 1,050 points each.
        List<Map<String, Object>> many = new ArrayList<>();
        for (int i = 0; i < 100; i++) {
            many.add(Map.of("path", "M0 500 A500 500 0 1 1 1000 500 A500 500 0 1 1 0 500"));
        }
        Assistant.Answer detailed = claude.call("draw_with_pen", Map.of("boardId", board, "strokes", many));
        assertThat(detailed.failed()).isTrue();
        assertThat(detailed.result()).contains("too much detail");

        assertThat(JsonPath.<List<Object>>read(claude.call("read_board", Map.of("boardId", board)).result(),
                "$.elements")).isEmpty();

        // A token that only reads draws nothing.
        Assistant reader = assistant(personalToken(ada, "read"));
        assertThat(reader.call("draw_with_pen", Map.of("boardId", board, "strokes", List.of(Map.of("path", CIRCLE))))
            .failed()).isTrue();
        assertThat(JsonPath.<List<Object>>read(claude.call("read_board", Map.of("boardId", board)).result(),
                "$.elements")).isEmpty();
    }

    @Test
    void aDrawingIsMovedStrokeByStrokeAndKeepsItsForm() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        // Places that are no whole numbers: read_board rounds them, the move must not.
        String drawn = claude.call("draw_with_pen", Map.of("boardId", board, "x", 10.4, "y", 20.6, "strokes",
                List.of(Map.of("path", "M0 0 L30.3 40.7"), Map.of("path", "M50.6 5.5 L80 90")))).result();
        Socket before = ada.socket(board);
        String was = before.next("init");

        List<Map<String, Object>> moves = new ArrayList<>();
        for (Map<String, Object> stroke : JsonPath.<List<Map<String, Object>>>read(drawn, "$.drawn")) {
            moves.add(Map.of("id", stroke.get("id"), "x", ((Number) stroke.get("x")).intValue() + 500, "y",
                    ((Number) stroke.get("y")).intValue() - 100));
        }
        Assistant.Answer moved = claude.call("update_elements", Map.of("boardId", board, "elements", moves));
        assertThat(moved.failed()).as(moved.result()).isFalse();

        String now = ada.socket(board).next("init");
        for (int stroke = 0; stroke < 2; stroke++) {
            List<Number> from = JsonPath.read(was, "$.elements[%d].data.points".formatted(stroke));
            List<Number> to = JsonPath.read(now, "$.elements[%d].data.points".formatted(stroke));
            assertThat(to).hasSameSizeAs(from);
            for (int i = 0; i < from.size(); i += 2) {
                assertThat(to.get(i).doubleValue() - from.get(i).doubleValue()).isCloseTo(500, within(1e-6));
                assertThat(to.get(i + 1).doubleValue() - from.get(i + 1).doubleValue()).isCloseTo(-100, within(1e-6));
            }
        }
        // A stroke has no size to set, and its colour changes like any other.
        String first = JsonPath.read(drawn, "$.drawn[0].id");
        Assistant.Answer sized = claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", first, "w", 200))));
        assertThat(sized.failed()).isTrue();
        assertThat(sized.result()).contains("pen stroke");
        assertThat(claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", first, "color", "red"))))
            .failed()).isFalse();
    }

    private static String refusal(Assistant assistant, String board, Map<String, Object> stroke) {
        Assistant.Answer answer = assistant.call("draw_with_pen", Map.of("boardId", board, "strokes", List.of(stroke)));
        assertThat(answer.failed()).as(answer.result()).isTrue();
        return answer.result();
    }

    private static List<String> pairs(List<Number> points) {
        List<String> pairs = new ArrayList<>();
        for (int i = 0; i < points.size(); i += 2) {
            pairs.add(points.get(i).doubleValue() + " " + points.get(i + 1).doubleValue());
        }
        return pairs;
    }

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
