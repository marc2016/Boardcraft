package app.boardcraft.mcp;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.boards.Board;
import app.boardcraft.boards.Role;
import app.boardcraft.mcp.BoardTools.ToolError;
import app.boardcraft.whiteboard.BoardElements;
import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.ElementCheck.Incoming;

/**
 * Drawing with the pen for assistants (#419): a drawing given as SVG path data
 * becomes pen strokes as the app draws them, see {@link PenPaths}. The strokes
 * of a drawing form a group, so that it moves as one; a detailed drawing is
 * made in several calls on one canvas, each adding strokes to the group.
 */
@Component
class DrawTools {

    /** The longest path data of one entry. */
    static final int LONGEST_PATH = 20_000;

    /** The most points of all strokes of one call. */
    static final int MOST_POINTS = 40_000;

    /** The widest and highest drawing, in board units. */
    static final double LARGEST = 10_000;

    /** The pen's medium width in the app. */
    static final double WIDTH = 4;

    /** The colours of the pen, as {@code ElementCheck} takes them for a stroke. */
    private static final Set<String> COLOURS = Set.of("ink", "grey", "red", "orange", "green", "blue", "purple");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardTools tools;

    private final BoardElements elements;

    DrawTools(BoardTools tools, BoardElements elements) {
        this.tools = tools;
        this.elements = elements;
    }

    /** The size of the canvas of a drawing in the units of its paths, or null without one. */
    private static double[] canvas(JsonNode canvas) {
        if (canvas == null || canvas.isNull()) {
            return null;
        }
        double w = BoardTools.number(canvas.path("w"), 0);
        double h = BoardTools.number(canvas.path("h"), 0);
        if (!(w >= 1 && h >= 1 && w <= 100_000 && h <= 100_000)) {
            throw new ToolError("canvas is the size of the drawing in the units of its paths: w and h, 1 or more.");
        }
        return new double[] { w, h };
    }

    /**
     * Moves a whole drawing, so that the top left of the box around its strokes
     * lies at x and y. Every stroke moves by the same amount.
     */
    ObjectNode move(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        UUID drawing = BoardTools.uuid(args.get("drawing"));
        List<Element> strokes = drawing == null ? null
                : BoardTools.drawings(this.elements.of(board.id())).get(drawing.toString());
        if (strokes == null) {
            throw new ToolError("There is no drawing %s on this board. read_board gives drawings with type drawing."
                .formatted(args.path("drawing").asString("")));
        }
        if (!args.hasNonNull("x") || !args.hasNonNull("y")) {
            throw new ToolError("Give x and y: where the top left of the drawing goes.");
        }
        ObjectNode was = BoardTools.drawing(drawing.toString(), strokes);
        double dx = args.get("x").asDouble() - was.get("x").asDouble();
        double dy = args.get("y").asDouble() - was.get("y").asDouble();
        List<Incoming> incoming = new ArrayList<>();
        for (int i = 0; i < strokes.size(); i++) {
            Element stroke = strokes.get(i);
            BoardTools.unlocked(stroke);
            ObjectNode data = stroke.data().deepCopy();
            ArrayNode moved = data.putArray("points");
            JsonNode points = stroke.data().path("points");
            for (int at = 0; at + 1 < points.size(); at += 2) {
                moved.add(points.get(at).asDouble() + dx);
                moved.add(points.get(at + 1).asDouble() + dy);
            }
            incoming.add(BoardTools.checked(stroke.id(), "pen", stroke.z(), data, i));
        }
        List<Element> stored = this.tools.apply(bearer, board, incoming, List.of());
        ObjectNode result = JSON.createObjectNode();
        result.putArray("moved").add(BoardTools.drawing(drawing.toString(), stored));
        return result;
    }

    /** One stroke before it has its place on the board. */
    private record Stroke(PenPaths.Subpath path, String color, double width, boolean highlight) {
    }

    ObjectNode draw(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        JsonNode given = args.get("strokes");
        if (given == null || !given.isArray() || given.isEmpty()) {
            throw new ToolError("Give strokes: a list of paths to draw.");
        }
        List<Stroke> strokes = new ArrayList<>();
        for (int i = 0; i < given.size(); i++) {
            JsonNode stroke = given.get(i);
            String which = "Stroke %d".formatted(i + 1);
            String d = stroke.path("path").isString() ? stroke.get("path").asString() : "";
            if (d.isBlank()) {
                throw new ToolError("%s has no path. Give SVG path data, such as \"M10 10 C20 0 40 0 50 10\"."
                    .formatted(which));
            }
            if (d.length() > LONGEST_PATH) {
                throw new ToolError("%s: path data is at most %d characters. Draw it as several strokes."
                    .formatted(which, LONGEST_PATH));
            }
            String color = BoardTools.text(stroke.get("color"), 20, "ink");
            if (!COLOURS.contains(color)) {
                throw new ToolError("%s: \"%s\" is no pen colour. The pen draws in ink, grey, red, orange, green, "
                    .formatted(which, color) + "blue and purple.");
            }
            double width = BoardTools.number(stroke.get("width"), WIDTH);
            if (!(width >= 1 && width <= 32)) {
                throw new ToolError("%s: the width of a stroke is from 1 to 32.".formatted(which));
            }
            boolean highlight = stroke.path("highlight").asBoolean(false);
            List<PenPaths.Subpath> subpaths;
            try {
                subpaths = PenPaths.parse(d);
            }
            catch (PenPaths.Unreadable ex) {
                throw new ToolError(("%s: the path cannot be read: %s. Give SVG path data with the commands M, L, "
                        + "H, V, C, S, Q, T, A and Z.").formatted(which, ex.getMessage()));
            }
            if (subpaths.isEmpty()) {
                throw new ToolError("%s: the path draws nothing.".formatted(which));
            }
            for (PenPaths.Subpath subpath : subpaths) {
                strokes.add(new Stroke(subpath, color, width, highlight));
            }
            if (strokes.size() > BoardTools.MOST_PER_CALL) {
                throw new ToolError(("At most %d strokes per call, and every part of a path that starts with M is "
                        + "a stroke. Draw the rest in another call.").formatted(BoardTools.MOST_PER_CALL));
            }
        }

        // The size: as wide as asked for, or one unit of the paths for one of the board. With a canvas the
        // paths keep their place on it, so that a drawing made in several calls fits together.
        double[] own = PenPaths.box(strokes.stream().map(Stroke::path).toList());
        double[] canvas = canvas(args.get("canvas"));
        double scale = 1;
        if (args.hasNonNull("w")) {
            double w = BoardTools.number(args.get("w"), 0);
            if (!(w >= 1)) {
                throw new ToolError("w is the width of the drawing on the board, 1 or more.");
            }
            double across = canvas != null ? canvas[0] : own[2] - own[0] > 1e-6 ? own[2] - own[0] : own[3] - own[1];
            if (across > 1e-6) {
                scale = w / across;
            }
        }
        double wide = Math.max(own[2] - own[0], canvas != null ? canvas[0] : 0) * scale;
        double high = Math.max(own[3] - own[1], canvas != null ? canvas[1] : 0) * scale;
        if (wide > LARGEST || high > LARGEST) {
            throw new ToolError(("The drawing would be %.0f by %.0f board units; at most %.0f each way. Give a "
                    + "smaller w.").formatted(wide, high, LARGEST));
        }
        List<List<Double>> runs = new ArrayList<>();
        int total = 0;
        double left = Double.POSITIVE_INFINITY;
        double top = Double.POSITIVE_INFINITY;
        double right = Double.NEGATIVE_INFINITY;
        double bottom = Double.NEGATIVE_INFINITY;
        for (Stroke stroke : strokes) {
            List<Double> points = PenPaths.points(stroke.path(), scale);
            total += points.size() / 2;
            if (total > MOST_POINTS) {
                throw new ToolError(("The drawing has too much detail for one call (more than %d points). Draw "
                        + "it smaller, or in several calls.").formatted(MOST_POINTS));
            }
            for (int i = 0; i < points.size(); i += 2) {
                left = Math.min(left, points.get(i));
                right = Math.max(right, points.get(i));
                top = Math.min(top, points.get(i + 1));
                bottom = Math.max(bottom, points.get(i + 1));
            }
            runs.add(points);
        }

        // The place: where asked for, or free space to the right of what is on the board. It is the place of
        // the canvas if there is one, else of the box around the strokes.
        List<Element> existing = this.elements.of(board.id());
        if (canvas != null) {
            left = 0;
            top = 0;
            right = canvas[0] * scale;
            bottom = canvas[1] * scale;
        }
        boolean placed = args.hasNonNull("x") && args.hasNonNull("y");
        double[] place = placed
                ? new double[] { BoardTools.number(args.get("x"), 0), BoardTools.number(args.get("y"), 0) }
                : new BoardTools.Placer(existing).next(right - left, bottom - top);
        double dx = Math.round((place[0] - left) * 10) / 10.0;
        double dy = Math.round((place[1] - top) * 10) / 10.0;
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0);
        // The group: that of the drawing that is drawn on, or a new one for two strokes or more.
        String group = strokes.size() > 1 ? UUID.randomUUID().toString() : null;
        List<Element> before = List.of();
        if (args.hasNonNull("drawing")) {
            UUID drawing = BoardTools.uuid(args.get("drawing"));
            before = existing.stream()
                .filter((element) -> element.type().equals("pen") && drawing != null
                        && drawing.toString().equals(element.data().path("group").asString("")))
                .toList();
            if (before.isEmpty()) {
                throw new ToolError("There is no drawing %s on this board. Give the id that draw_with_pen answered "
                    .formatted(args.get("drawing").asString("")) + "with, or leave drawing out for a new one.");
            }
            before.forEach(BoardTools::unlocked);
            group = drawing.toString();
        }
        List<Incoming> incoming = new ArrayList<>();
        List<UUID> ids = new ArrayList<>();
        for (int i = 0; i < strokes.size(); i++) {
            Stroke stroke = strokes.get(i);
            ObjectNode data = JSON.createObjectNode();
            ArrayNode points = data.putArray("points");
            List<Double> run = runs.get(i);
            for (int at = 0; at < run.size(); at += 2) {
                points.add(Math.round((run.get(at) + dx) * 10) / 10.0);
                points.add(Math.round((run.get(at + 1) + dy) * 10) / 10.0);
            }
            data.put("color", stroke.color()).put("width", stroke.width()).put("highlight", stroke.highlight());
            if (group != null) {
                data.put("group", group);
            }
            z += 1;
            UUID id = UUID.randomUUID();
            ids.add(id);
            incoming.add(BoardTools.checked(id, "pen", z, data, i));
        }
        var stored = BoardTools.index(this.tools.apply(bearer, board, incoming, List.of()));
        ObjectNode result = JSON.createObjectNode();
        ArrayNode drawn = result.putArray("drawn");
        List<Element> all = new ArrayList<>(before);
        ids.forEach((id) -> {
            if (stored.containsKey(id)) {
                all.add(stored.get(id));
            }
        });
        if (group != null && all.size() > 1) {
            // One entry for the whole drawing, as read_board gives it; its id is what "drawing" takes.
            drawn.add(BoardTools.drawing(group, all));
        }
        else {
            all.forEach((element) -> drawn.add(BoardTools.summary(element)));
        }
        result.put("strokes", ids.size());
        result.putObject(canvas != null ? "canvas" : "box").put("x", Math.round(left + dx)).put("y", Math.round(top + dy))
            .put("w", Math.round(right - left)).put("h", Math.round(bottom - top));
        return result;
    }
}
