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
 * of one call form a group, so that the drawing moves as one.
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

        // The size: as wide as asked for, or one unit of the paths for one of the board.
        double[] own = PenPaths.box(strokes.stream().map(Stroke::path).toList());
        double scale = 1;
        if (args.hasNonNull("w")) {
            double w = BoardTools.number(args.get("w"), 0);
            if (!(w >= 1)) {
                throw new ToolError("w is the width of the drawing on the board, 1 or more.");
            }
            double across = own[2] - own[0] > 1e-6 ? own[2] - own[0] : own[3] - own[1];
            if (across > 1e-6) {
                scale = w / across;
            }
        }
        if ((own[2] - own[0]) * scale > LARGEST || (own[3] - own[1]) * scale > LARGEST) {
            throw new ToolError(("The drawing would be %.0f by %.0f board units; at most %.0f each way. Give a "
                    + "smaller w.").formatted((own[2] - own[0]) * scale, (own[3] - own[1]) * scale, LARGEST));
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

        // The place: where asked for, or free space to the right of what is on the board.
        List<Element> existing = this.elements.of(board.id());
        boolean placed = args.hasNonNull("x") && args.hasNonNull("y");
        double[] place = placed
                ? new double[] { BoardTools.number(args.get("x"), 0), BoardTools.number(args.get("y"), 0) }
                : new BoardTools.Placer(existing).next(right - left, bottom - top);
        double dx = Math.round((place[0] - left) * 10) / 10.0;
        double dy = Math.round((place[1] - top) * 10) / 10.0;
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0);
        String group = strokes.size() > 1 ? UUID.randomUUID().toString() : null;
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
        for (UUID id : ids) {
            Element element = stored.get(id);
            if (element != null) {
                drawn.add(BoardTools.summary(element));
            }
        }
        if (group != null) {
            result.put("group", group);
        }
        result.putObject("box").put("x", Math.round(left + dx)).put("y", Math.round(top + dy))
            .put("w", Math.round(right - left)).put("h", Math.round(bottom - top));
        return result;
    }
}
