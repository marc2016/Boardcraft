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
        // The answer gives the drawing as one entry, and so does reading the board.
        assertThat(JsonPath.<List<String>>read(drawn.result(), "$.drawn[*].type")).containsExactly("drawing");
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.strokes")).isEqualTo(2);
        String group = JsonPath.read(drawn.result(), "$.drawn[0].id");
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[*].id")).containsExactly(group);
        assertThat(JsonPath.<Integer>read(read, "$.elements[0].strokes")).isEqualTo(2);
        assertThat(JsonPath.<List<String>>read(read, "$.elements[0].colors")).containsExactly("ink", "orange");
        assertThat(JsonPath.<Integer>read(read, "$.elements[0].w")).isEqualTo(300);
        // Its strokes are read by their type.
        String strokes = claude.call("read_board", Map.of("boardId", board, "types", List.of("pen"))).result();
        assertThat(JsonPath.<List<String>>read(strokes, "$.elements[*].group")).containsExactly(group, group);
        assertThat(JsonPath.<Integer>read(strokes, "$.elements[1].x")).isEqualTo(280);
        assertThat(JsonPath.<Integer>read(strokes, "$.elements[1].w")).isEqualTo(120);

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
        assertThat(JsonPath.<List<String>>read(drawn, "$.drawn[*].type")).containsExactly("pen");
        assertThat(drawn).doesNotContain("group");
    }

    @Test
    void aDetailedDrawingIsMadeInSeveralCallsOnOneCanvasAndMovesAsOne() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        Map<String, Object> canvas = Map.of("w", 400, "h", 300);

        // The canvas is 800 wide on the board: twice the size of the paths, whatever the strokes of a call cover.
        String first = claude.call("draw_with_pen", Map.of("boardId", board, "canvas", canvas, "x", 1000, "y", 500,
                "w", 800, "strokes", List.of(Map.of("path", "M100 100 h50"), Map.of("path", "M100 120 h50"))))
            .result();
        assertThat(JsonPath.<Integer>read(first, "$.canvas.x")).isEqualTo(1000);
        assertThat(JsonPath.<Integer>read(first, "$.canvas.w")).isEqualTo(800);
        assertThat(JsonPath.<Integer>read(first, "$.canvas.h")).isEqualTo(600);
        assertThat(JsonPath.<Integer>read(first, "$.drawn[0].x")).isEqualTo(1200);
        assertThat(JsonPath.<Integer>read(first, "$.drawn[0].y")).isEqualTo(700);
        String drawing = JsonPath.read(first, "$.drawn[0].id");

        Assistant.Answer second = claude.call("draw_with_pen", Map.of("boardId", board, "canvas", canvas, "x", 1000,
                "y", 500, "w", 800, "drawing", drawing, "strokes", List.of(Map.of("path", "M300 200 v50"))));
        assertThat(second.failed()).as(second.result()).isFalse();
        assertThat(JsonPath.<List<String>>read(second.result(), "$.drawn[*].id")).containsExactly(drawing);
        assertThat(JsonPath.<Integer>read(second.result(), "$.drawn[0].strokes")).isEqualTo(3);
        assertThat(JsonPath.<Integer>read(second.result(), "$.strokes")).isEqualTo(1);
        String now = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(now, "$.elements[*].data.group")).containsOnly(drawing).hasSize(3);
        assertThat(pairs(JsonPath.read(now, "$.elements[2].data.points"))).contains("1600.0 900.0", "1600.0 1000.0");

        // A drawing that is not there takes no strokes.
        Assistant.Answer unknown = claude.call("draw_with_pen", Map.of("boardId", board, "drawing",
                java.util.UUID.randomUUID().toString(), "strokes", List.of(Map.of("path", "M0 0 h5"))));
        assertThat(unknown.failed()).isTrue();
        assertThat(unknown.result()).contains("no drawing");

        // The whole drawing moves in one call: its box started at 1200, 700.
        Assistant.Answer moved = claude.call("move_drawing",
                Map.of("boardId", board, "drawing", drawing, "x", 200, "y", 0));
        assertThat(moved.failed()).as(moved.result()).isFalse();
        assertThat(JsonPath.<Integer>read(moved.result(), "$.moved[0].x")).isEqualTo(200);
        String after = ada.socket(board).next("init");
        assertThat(pairs(JsonPath.read(after, "$.elements[2].data.points"))).contains("600.0 200.0", "600.0 300.0");
        assertThat(claude.call("move_drawing", Map.of("boardId", board, "drawing", drawing, "x", 0, "y", 0))
            .failed()).isFalse();
        Assistant reader = assistant(personalToken(ada, "read"));
        assertThat(reader.call("move_drawing", Map.of("boardId", board, "drawing", drawing, "x", 5, "y", 5)).failed())
            .isTrue();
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
                List.of(Map.of("path", CIRCLE), Map.of("path", SQUARE)))).status()).isEqualTo(200);
        // It lists elements, so the strokes of the drawing one by one.
        assertThat(script.get("/api/v1/boards/" + board + "/elements").body()).contains("\"type\":\"pen\"")
            .doesNotContain("\"drawing\"");
        String strokes = claude.call("read_board", Map.of("boardId", board, "strokes", true)).result();
        claude.call("delete_elements", Map.of("boardId", board, "ids", JsonPath.<List<String>>read(strokes, "$.elements[*].id")));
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
        String read = claude.call("read_board", Map.of("boardId", board, "types", List.of("pen"))).result();
        for (Map<String, Object> stroke : JsonPath.<List<Map<String, Object>>>read(read, "$.elements")) {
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
        String first = JsonPath.read(read, "$.elements[0].id");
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

    @Test
    void anAreaIsFilledAndLabelsBelongToTheDrawing() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Assistant claude = assistant(personalToken(ada, "write"));
        Socket tab = ada.socket(board);
        tab.next("init");

        // A room of 400 by 300 with a light fill, its name in the middle and a title that lies on the top wall.
        Assistant.Answer drawn = claude.call("draw_with_pen",
                Map.of("boardId", board, "x", 1000, "y", 500, "canvas", Map.of("w", 400, "h", 300), "strokes",
                        List.of(Map.of("path", "M0 0 H400 V300 H0 Z", "fill", "yellow", "fillOpacity", 40)),
                        "labels",
                        List.of(Map.of("text", "Schlafzimmer", "x", 200, "y", 150),
                                Map.of("text", "Grundriss", "x", 200, "y", 0, "size", "l"),
                                Map.of("text", "12 m²", "x", 390, "y", 280, "anchor", "end", "color", "grey"))));
        assertThat(drawn.failed()).as(drawn.result()).isFalse();
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.strokes")).isEqualTo(1);
        assertThat(JsonPath.<Integer>read(drawn.result(), "$.labels")).isEqualTo(3);
        // Only the title lies on a line.
        assertThat(JsonPath.<List<String>>read(drawn.result(), "$.covered[*].text")).containsExactly("Grundriss");
        assertThat(JsonPath.<String>read(drawn.result(), "$.covered[0].by")).isEqualTo("a line of the drawing");

        String live = tab.next("elements");
        assertThat(JsonPath.<List<String>>read(live, "$.elements[*].type")).containsExactly("pen", "text", "text",
                "text");
        assertThat(JsonPath.<String>read(live, "$.elements[0].data.fill")).isEqualTo("yellow");
        assertThat(JsonPath.<Integer>read(live, "$.elements[0].data.fillOpacity")).isEqualTo(40);
        // Stroke and labels are one group, so they move together in the app.
        String group = JsonPath.read(live, "$.elements[0].data.group");
        assertThat(JsonPath.<List<String>>read(live, "$.elements[*].data.group")).containsOnly(group);
        // The name is centred on the middle of the room, one line high and wide enough not to be broken.
        double x = JsonPath.<Number>read(live, "$.elements[1].data.x").doubleValue();
        double y = JsonPath.<Number>read(live, "$.elements[1].data.y").doubleValue();
        double w = JsonPath.<Number>read(live, "$.elements[1].data.w").doubleValue();
        double words = app.boardcraft.whiteboard.TextEstimate.widthOf("Schlafzimmer", 16);
        assertThat(x + words / 2).isCloseTo(1200, within(1.0));
        assertThat(y + 16 * 1.3 / 2).isCloseTo(650, within(1.0));
        assertThat(w).isGreaterThan(words * 1.1);
        // The measure ends at its point.
        double measure = JsonPath.<Number>read(live, "$.elements[3].data.x").doubleValue();
        assertThat(measure + app.boardcraft.whiteboard.TextEstimate.widthOf("12 m²", 16)).isCloseTo(1390, within(1.0));
        assertThat(JsonPath.<String>read(live, "$.elements[3].data.color")).isEqualTo("grey");

        // The drawing moves with its labels.
        Assistant.Answer more = claude.call("draw_with_pen",
                Map.of("boardId", board, "x", 1000, "y", 500, "canvas", Map.of("w", 400, "h", 300), "drawing", group,
                        "strokes", List.of(Map.of("path", "M200 0 V300"))));
        assertThat(more.failed()).as(more.result()).isFalse();
        tab.next("elements");
        Assistant.Answer moved = claude.call("move_drawing", Map.of("boardId", board, "drawing", group, "x", 0, "y", 0));
        assertThat(moved.failed()).as(moved.result()).isFalse();
        assertThat(JsonPath.<Integer>read(moved.result(), "$.labels")).isEqualTo(3);
        String after = tab.next("elements");
        assertThat(JsonPath.<List<String>>read(after, "$.elements[*].type")).containsExactlyInAnyOrder("pen", "pen",
                "text", "text", "text");
        String texts = claude.call("read_board", Map.of("boardId", board, "types", List.of("text"))).result();
        int by = JsonPath.<Integer>read(more.result(), "$.drawn[0].x");
        assertThat(JsonPath.<List<Integer>>read(texts, "$.elements[?(@.text == 'Schlafzimmer')].x").getFirst()
            .doubleValue()).isCloseTo(x - by, within(1.0));

        // Labels alone can be added to a drawing; a fill that is no colour of shapes is refused.
        Assistant.Answer labelled = claude.call("draw_with_pen", Map.of("boardId", board, "drawing", group, "x", 0,
                "y", 0, "canvas", Map.of("w", 400, "h", 300), "labels", List.of(Map.of("text", "Bad", "x", 100, "y", 250))));
        assertThat(labelled.failed()).as(labelled.result()).isFalse();
        assertThat(JsonPath.<Integer>read(labelled.result(), "$.strokes")).isZero();
        assertThat(script(personalToken(ada, "write"))
            .post("/api/v1/tools/draw_with_pen",
                    Map.of("boardId", board, "strokes", List.of(Map.of("path", "M0 0 H10 V10 Z", "fill", "gold"))))
            .body()).contains("is no fill colour");
    }
}
