package app.boardcraft.mcp;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.Board;
import app.boardcraft.boards.Role;
import app.boardcraft.mcp.BoardTools.ToolError;
import app.boardcraft.whiteboard.BoardElements;
import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.ElementCheck.Incoming;
import app.boardcraft.whiteboard.NoteFit;

/**
 * 2×2 matrices for assistants (#398): what a new matrix is made of, and
 * sorting sticky notes into its quadrants. A note belongs to the quadrant its
 * middle lies in, as in the web app ({@code frontend/src/whiteboard/matrix.ts}
 * and {@code matrixLayout.ts}); the server lays the sorted notes out in a grid
 * below the quadrant's title, and makes the matrix larger where they do not fit,
 * keeping what lay in it at its place relative to the quadrants.
 */
@Component
class MatrixTools {

    /** How many notes wide and high a quadrant of a new matrix is, as in the app. */
    static final double NEW_ACROSS = 3.25;

    static final double NEW_DOWN = 2.4;

    static final double MIN_W = 400;

    static final double MIN_H = 300;

    /** The line at the top of each quadrant that holds its title and count, and the space around its content. */
    static final double TITLE_LINE = 40;

    static final double PADDING = 12;

    /** The space between the notes laid out in a quadrant. */
    static final double GAP = 16;

    /** The longest name of an axis or title of a quadrant. */
    static final int NAME = 80;

    /** The most times a matrix grows by a column or a row of notes in one call. */
    private static final int MOST_GROWTH = 60;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardTools tools;

    private final BoardElements elements;

    private final InstanceSettings instance;

    MatrixTools(BoardTools tools, BoardElements elements, InstanceSettings instance) {
        this.tools = tools;
        this.elements = elements;
        this.instance = instance;
    }

    /** The data of a new matrix without its place: colour, axes and quadrants, from a spec of create_elements. */
    static ElementSpecs.Spec spec(JsonNode spec, int noteSize) {
        ObjectNode data = JSON.createObjectNode();
        data.put("color", BoardTools.text(spec.get("color"), 20, "blue"));
        data.put("xAxis", name(spec.get("xAxis")));
        data.put("yAxis", name(spec.get("yAxis")));
        data.set("quadrants", quadrants(spec.get("quadrants"), spec.get("quadrantColors"), null));
        if (spec.path("hideCounts").asBoolean(false)) {
            data.put("hideCounts", true);
        }
        double w = Math.max(BoardTools.AXIS_BAND + 2 * Math.round(noteSize * NEW_ACROSS), MIN_W);
        double h = Math.max(BoardTools.AXIS_BAND + 2 * Math.round(noteSize * NEW_DOWN), MIN_H);
        return new ElementSpecs.Spec(data, BoardTools.number(spec.get("w"), w), BoardTools.number(spec.get("h"), h),
                true);
    }

    /**
     * The four quadrants from a list of up to four titles or {title, color},
     * top left, top right, bottom left, bottom right; missing ones keep what
     * {@code before} has, or are blank. {@code colors} gives the quadrants own
     * shape colours in the same order; an empty one takes the matrix's colour.
     */
    static ArrayNode quadrants(JsonNode given, JsonNode colors, JsonNode before) {
        if (given != null && !given.isNull() && (!given.isArray() || given.size() > 4)) {
            throw new ToolError("Give the quadrants as a list of up to four titles, in the order top-left, "
                    + "top-right, bottom-left, bottom-right.");
        }
        if (colors != null && !colors.isNull() && (!colors.isArray() || colors.size() > 4)) {
            throw new ToolError("Give quadrantColors as a list of up to four shape colours, in the order of the "
                    + "quadrants.");
        }
        ArrayNode quadrants = JSON.createArrayNode();
        for (int i = 0; i < 4; i++) {
            JsonNode old = before == null ? null : before.path(i);
            ObjectNode quadrant = old != null && old.isObject() ? ((ObjectNode) old).deepCopy()
                    : JSON.createObjectNode().put("title", "");
            JsonNode one = given == null || given.isNull() ? null : given.get(i);
            if (one != null && !one.isNull()) {
                if (one.isObject()) {
                    if (one.has("title")) {
                        quadrant.put("title", name(one.get("title")));
                    }
                    if (one.has("color")) {
                        String color = BoardTools.text(one.get("color"), 20);
                        if (color == null || color.isEmpty()) {
                            quadrant.remove("color");
                        }
                        else {
                            quadrant.put("color", color);
                        }
                    }
                }
                else {
                    quadrant.put("title", name(one));
                }
            }
            JsonNode color = colors == null || colors.isNull() ? null : colors.get(i);
            if (color != null && !color.isNull()) {
                String name = BoardTools.text(color, 20, "");
                if (name.isEmpty()) {
                    quadrant.remove("color");
                }
                else {
                    quadrant.put("color", name);
                }
            }
            quadrants.add(quadrant);
        }
        return quadrants;
    }

    /** A name of an axis or quadrant: one line of at most 80 characters. */
    static String name(JsonNode node) {
        String text = BoardTools.text(node, 1_000, "").replaceAll("[\\r\\n]+", " ").strip();
        return text.substring(0, Math.min(text.length(), NAME));
    }

    /** The quadrant a spec names: top-left, top-right, bottom-left, bottom-right, or 1 to 4. */
    static int quadrantNamed(JsonNode node, int index) {
        String name = node == null ? "" : node.asString("").strip().toLowerCase(Locale.ROOT).replace(' ', '-');
        int at = BoardTools.QUADRANTS.indexOf(name);
        if (at < 0 && name.matches("[1-4]")) {
            at = Integer.parseInt(name) - 1;
        }
        if (at < 0) {
            throw new ToolError(("Note %d: quadrant must be top-left, top-right, bottom-left or bottom-right (or 1 "
                    + "to 4), not \"%s\".").formatted(index + 1, node == null ? "" : node.asString("")));
        }
        return at;
    }

    ObjectNode sortIntoMatrix(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        Map<UUID, Element> byId = BoardTools.index(existing);
        Element matrix = BoardTools.existing(byId, args.get("matrix"), 0);
        if (!matrix.type().equals("matrix")) {
            throw new ToolError("Element %s is a %s, not a 2×2 matrix.".formatted(matrix.id(), matrix.type()));
        }
        JsonNode list = BoardTools.list(args.get("notes"));
        int noteSize = this.instance.noteSize();
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0);
        // The notes of the call by quadrant, in the given order: existing ones by id, new ones by text.
        List<List<Sorted>> wanted = List.of(new ArrayList<>(), new ArrayList<>(), new ArrayList<>(), new ArrayList<>());
        Set<UUID> seen = new HashSet<>();
        for (int i = 0; i < list.size(); i++) {
            JsonNode spec = list.get(i);
            int quadrant = quadrantNamed(spec.get("quadrant"), i);
            if (spec.hasNonNull("id")) {
                Element note = BoardTools.existing(byId, spec.get("id"), i);
                if (!note.type().equals("note")) {
                    throw new ToolError("Element %s is a %s; only sticky notes are sorted into a matrix."
                        .formatted(note.id(), note.type()));
                }
                BoardTools.unlocked(note);
                if (!seen.add(note.id())) {
                    throw new ToolError("Note %s is named twice.".formatted(note.id()));
                }
                wanted.get(quadrant).add(new Sorted(note.id(), note, note.data().deepCopy(), note.z()));
            }
            else {
                ObjectNode data = JSON.createObjectNode();
                String text = BoardTools.text(spec.get("text"), 10_000, "");
                data.put("color", BoardTools.text(spec.get("color"), 20, "yellow")).put("text", text);
                double h = Math.max(noteSize, NoteFit.height(text, noteSize, noteSize));
                data.put("w", noteSize).put("h", h);
                z += 1;
                wanted.get(quadrant).add(new Sorted(UUID.randomUUID(), null, data, z));
            }
        }
        ObjectNode box = matrix.data().deepCopy();
        // What stays where it is: everything in the matrix but the notes of the call that change quadrant.
        Map<UUID, Element> contents = new LinkedHashMap<>();
        for (Element element : existing) {
            if (inMatrix(box, element) && !seen.contains(element.id())) {
                contents.put(element.id(), element);
            }
        }
        List<List<Sorted>> moving = List.of(new ArrayList<>(), new ArrayList<>(), new ArrayList<>(),
                new ArrayList<>());
        for (int q = 0; q < 4; q++) {
            for (Sorted one : wanted.get(q)) {
                if (one.was() != null && BoardTools.quadrantOf(box, middle(one.data())[0], middle(one.data())[1]) == q) {
                    // Already there: it stays where it lies.
                    contents.put(one.id(), one.was());
                }
                else {
                    moving.get(q).add(one);
                }
            }
        }
        double noteW = noteSize;
        double noteH = noteSize;
        for (List<Sorted> quadrant : moving) {
            for (Sorted one : quadrant) {
                noteW = Math.max(noteW, one.data().path("w").asDouble(noteSize));
                noteH = Math.max(noteH, one.data().path("h").asDouble(noteSize));
            }
        }
        ObjectNode before = box.deepCopy();
        List<List<double[]>> slots = slots(box, contents.values(), noteW, noteH);
        int growth = 0;
        while (!fits(slots, moving)) {
            if (matrix.data().path("locked").asBoolean(false)) {
                throw new ToolError(("The matrix %s is locked and has no room for these notes. It can be unlocked "
                        + "with lock_elements, but only if the person asked for it.").formatted(matrix.id()));
            }
            if (++growth > MOST_GROWTH) {
                throw new ToolError("Too many notes for one quadrant of the matrix.");
            }
            // Grow by a column of notes in each half, or by a row, whichever keeps the quadrants squarer.
            double qw = (box.path("w").asDouble() - BoardTools.AXIS_BAND) / 2;
            double qh = (box.path("h").asDouble() - BoardTools.AXIS_BAND) / 2;
            if (qw / (noteW + GAP) <= qh / (noteH + GAP)) {
                box.put("w", box.path("w").asDouble() + 2 * (noteW + GAP));
            }
            else {
                box.put("h", box.path("h").asDouble() + 2 * (noteH + GAP));
            }
            slots = slots(box, kept(contents.values(), before, box), noteW, noteH);
        }
        List<Incoming> incoming = new ArrayList<>();
        if (!box.equals(matrix.data())) {
            incoming.add(BoardTools.checked(matrix.id(), "matrix", matrix.z(), box, 0));
            for (Element element : contents.values()) {
                ObjectNode moved = keptInPlace(element, before, box);
                if (moved != null) {
                    incoming.add(BoardTools.checked(element.id(), element.type(), element.z(), moved,
                            incoming.size()));
                }
            }
        }
        for (int q = 0; q < 4; q++) {
            List<double[]> free = slots.get(q);
            List<Sorted> quadrant = moving.get(q);
            for (int i = 0; i < quadrant.size(); i++) {
                Sorted one = quadrant.get(i);
                double[] at = free.get(i);
                ObjectNode data = one.data();
                data.put("x", Math.round(at[0])).put("y", Math.round(at[1]));
                // A note in a matrix lies on its own: out of a table, a timeline, a group or a stack.
                data.remove("cell");
                data.remove("dated");
                data.remove("group");
                data.remove("stacked");
                data.remove("rotation");
                incoming.add(BoardTools.checked(one.id(), "note", one.z(), data, incoming.size()));
            }
        }
        List<Element> stored = incoming.isEmpty() ? List.of() : this.tools.apply(bearer, board, incoming, List.of());
        Set<UUID> sorted = new HashSet<>();
        wanted.forEach((quadrant) -> quadrant.forEach((one) -> sorted.add(one.id())));
        ObjectNode result = BoardTools.changedResult("sorted",
                stored.stream().filter((element) -> sorted.contains(element.id())).toList());
        if (!box.equals(matrix.data())) {
            result.put("grown", ("The matrix grew to %.0f by %.0f to make room; what lay in it kept its place in "
                    + "the quadrants.").formatted(box.path("w").asDouble(), box.path("h").asDouble()));
        }
        return result;
    }

    /** A note to sort: its id, what it was if it exists, its data and its layer. */
    private record Sorted(UUID id, Element was, ObjectNode data, double z) {
    }

    private static boolean fits(List<List<double[]>> slots, List<List<Sorted>> moving) {
        for (int q = 0; q < 4; q++) {
            if (slots.get(q).size() < moving.get(q).size()) {
                return false;
            }
        }
        return true;
    }

    /** The places of notes of this size that are free in each quadrant, row by row. */
    private static List<List<double[]>> slots(JsonNode matrix, Iterable<Element> contents, double noteW, double noteH) {
        List<double[]> taken = new ArrayList<>();
        for (Element element : contents) {
            if (!element.type().equals("line")) {
                taken.add(BoardTools.bounds(element));
            }
        }
        return slots(matrix, taken, noteW, noteH);
    }

    private static List<List<double[]>> slots(JsonNode matrix, List<double[]> taken, double noteW, double noteH) {
        List<List<double[]>> all = new ArrayList<>();
        for (double[] quadrant : quadrantBoxes(matrix)) {
            List<double[]> free = new ArrayList<>();
            double left = quadrant[0] + PADDING;
            double top = quadrant[1] + TITLE_LINE;
            double right = quadrant[0] + quadrant[2] - PADDING;
            double bottom = quadrant[1] + quadrant[3] - PADDING;
            for (double y = top; y + noteH <= bottom; y += noteH + GAP) {
                for (double x = left; x + noteW <= right; x += noteW + GAP) {
                    double[] slot = { x, y, noteW, noteH };
                    if (taken.stream().noneMatch((box) -> overlaps(box, slot))) {
                        free.add(slot);
                    }
                }
            }
            all.add(free);
        }
        return all;
    }

    /** Where the contents lie once the matrix is {@code after}. */
    private static List<double[]> kept(Iterable<Element> contents, JsonNode before, JsonNode after) {
        List<double[]> boxes = new ArrayList<>();
        for (Element element : contents) {
            if (element.type().equals("line")) {
                continue;
            }
            double[] box = BoardTools.bounds(element);
            double[] shift = element.data().path("locked").asBoolean(false) ? new double[2]
                    : shift(box, before, after);
            boxes.add(new double[] { box[0] + shift[0], box[1] + shift[1], box[2], box[3] });
        }
        return boxes;
    }

    /**
     * The element moved so that its middle keeps its place relative to the
     * quadrant area, as the app does when a matrix is resized; null when it
     * stays. Lines follow what they are docked to and are not moved, nor are
     * locked elements.
     */
    private static ObjectNode keptInPlace(Element element, JsonNode before, JsonNode after) {
        if (element.type().equals("line") || element.data().path("locked").asBoolean(false)) {
            return null;
        }
        double[] shift = shift(BoardTools.bounds(element), before, after);
        if (shift[0] == 0 && shift[1] == 0) {
            return null;
        }
        return TidyTools.moved(element, shift[0], shift[1]);
    }

    private static double[] shift(double[] box, JsonNode before, JsonNode after) {
        double[] from = quadrantArea(before);
        double[] to = quadrantArea(after);
        double mx = box[0] + box[2] / 2;
        double my = box[1] + box[3] / 2;
        double fx = from[2] == 0 ? 0.5 : (mx - from[0]) / from[2];
        double fy = from[3] == 0 ? 0.5 : (my - from[1]) / from[3];
        return new double[] { Math.round(to[0] + fx * to[2] - mx), Math.round(to[1] + fy * to[3] - my) };
    }

    /** The part that holds the quadrants: all but the axis bands at the left and the bottom. */
    static double[] quadrantArea(JsonNode matrix) {
        double x = matrix.path("x").asDouble();
        double y = matrix.path("y").asDouble();
        return new double[] { x + BoardTools.AXIS_BAND, y, Math.max(matrix.path("w").asDouble() - BoardTools.AXIS_BAND, 0),
                Math.max(matrix.path("h").asDouble() - BoardTools.AXIS_BAND, 0) };
    }

    /** The boxes of the four quadrants, in their order, as the app draws them. */
    static List<double[]> quadrantBoxes(JsonNode matrix) {
        double[] area = quadrantArea(matrix);
        double left = Math.round(area[2] / 2);
        double top = Math.round(area[3] / 2);
        return List.of(new double[] { area[0], area[1], left, top },
                new double[] { area[0] + left, area[1], area[2] - left, top },
                new double[] { area[0], area[1] + top, left, area[3] - top },
                new double[] { area[0] + left, area[1] + top, area[2] - left, area[3] - top });
    }

    /** Whether an element lies in the matrix by its middle; rooms and matrices never do. */
    private static boolean inMatrix(JsonNode matrix, Element element) {
        if (element.type().equals("room") || element.type().equals("matrix")) {
            return false;
        }
        double[] box = BoardTools.bounds(element);
        return BoardTools.quadrantOf(matrix, box[0] + box[2] / 2, box[1] + box[3] / 2) >= 0;
    }

    private static double[] middle(JsonNode data) {
        return new double[] { data.path("x").asDouble() + data.path("w").asDouble() / 2,
                data.path("y").asDouble() + data.path("h").asDouble() / 2 };
    }

    private static boolean overlaps(double[] a, double[] b) {
        return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    }
}
