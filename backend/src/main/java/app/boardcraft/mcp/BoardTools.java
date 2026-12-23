package app.boardcraft.mcp;

import app.boardcraft.mcp.BoardTools.ToolError.Kind;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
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
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.web.ApiException;
import app.boardcraft.boards.Boards;
import app.boardcraft.images.BoardImages;
import app.boardcraft.whiteboard.BoardElements;
import app.boardcraft.whiteboard.BoardRooms;
import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.ElementCheck;
import app.boardcraft.whiteboard.ElementCheck.Incoming;
import app.boardcraft.whiteboard.ElementReactions;
import app.boardcraft.whiteboard.NoteFit;
import app.boardcraft.whiteboard.ShapeFit;
import app.boardcraft.whiteboard.Refused;

/**
 * What an assistant can do on boards. Every call acts for one person, with
 * that person's role on the board and the scopes of the token, and goes
 * through the same checks and the same room as an edit in the web app.
 */
@Component
public class BoardTools {

    /** Elements one call may change. */
    static final int MOST_PER_CALL = 200;

    /** Elements one read returns. */
    static final int MOST_READ = 1_000;

    static final int MOST_HITS = 100;

    /** Changed elements a token may cause in a minute. */
    static final int ELEMENTS_PER_MINUTE = 2_000;

    static final double GAP = 24;

    /** New elements without a place are put in rows no wider than this. */
    private static final double ROW_WIDTH = 1_200;

    private static final double TEXT_WIDTH = 260;

    private static final double TEXT_HEIGHT = 48;

    private static final Map<String, double[]> SHAPE_SIZE = Map.of("rectangle", new double[] { 176, 104 },
            "ellipse", new double[] { 160, 112 }, "diamond", new double[] { 152, 152 });

    private static final Set<String> BOX_TYPES = Set.of("note", "shape", "icon", "emoji", "image", "video", "timer",
            "topic", "parking", "todo", "inbox", "pad", "dotpool", "dot", "mood", "poll", "link", "matrix", "wheel");

    private static final Set<String> WITH_TEXT = Set.of("note", "shape", "text", "topic");

    /** The format of the text in a shape: each part with the value that is stored as no value at all. */
    private static final Map<String, String> SHAPE_FORMAT = Map.of("align", "center", "valign", "middle", "font",
            "sans", "textSize", "m");

    private static final List<String> SHAPE_FLAGS = List.of("bold", "italic", "underline", "strike");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** A tool call that cannot be done; the message goes to the assistant. */
    public static final class ToolError extends RuntimeException {

        /** What went wrong, for callers that answer with a status, such as the public API. */
        public enum Kind {
            INVALID, NOT_FOUND, FORBIDDEN, LOCKED, RATE_LIMITED
        }

        private final Kind kind;

        public ToolError(String message) {
            this(Kind.INVALID, message);
        }

        public ToolError(Kind kind, String message) {
            super(message, null, false, false);
            this.kind = kind;
        }

        public Kind kind() {
            return this.kind;
        }

        static ToolError readOnly() {
            return new ToolError(Kind.FORBIDDEN, "This connection may only read boards.");
        }

        static ToolError notFound() {
            return new ToolError(Kind.NOT_FOUND, "Board not found.");
        }
    }

    private final BoardAccess access;

    private final BoardElements elements;

    private final BoardRooms rooms;

    private final InstanceSettings instance;

    private final RateWindows changes;

    private final RateWindows newBoards;

    private final ElementSpecs specs;

    private final ElementReactions reactions;

    private final Boards boards;

    private final BoardImages images;

    BoardTools(BoardAccess access, BoardElements elements, BoardRooms rooms, InstanceSettings instance, Clock clock,
            ElementSpecs specs, ElementReactions reactions, Boards boards, BoardImages images) {
        this.reactions = reactions;
        this.boards = boards;
        this.images = images;
        this.access = access;
        this.elements = elements;
        this.rooms = rooms;
        this.instance = instance;
        this.specs = specs;
        this.changes = new RateWindows(clock, Duration.ofMinutes(1), ELEMENTS_PER_MINUTE);
        this.newBoards = new RateWindows(clock, Duration.ofMinutes(1), BOARDS_PER_MINUTE);
    }

    // ---- Reading ---------------------------------------------------------------------

    ObjectNode listBoards(Bearer bearer) {
        return listBoards(bearer, JSON.createObjectNode());
    }

    /** The boards of the person, all of them or those whose name contains every word of {@code query}. */
    ObjectNode listBoards(Bearer bearer, JsonNode args) {
        String query = text(args.get("query"), 200);
        List<String> words = query == null || query.isBlank() ? List.of()
                : List.of(query.toLowerCase(Locale.ROOT).strip().split("\\s+"));
        ObjectNode result = JSON.createObjectNode();
        ArrayNode list = result.putArray("boards");
        for (Board board : overview(bearer)) {
            String name = board.name().toLowerCase(Locale.ROOT);
            if (!words.stream().allMatch(name::contains)) {
                continue;
            }
            list.addObject()
                .put("id", board.id().toString())
                .put("name", board.name())
                .put("role", board.role().key())
                .put("owner", board.owner().name())
                .put("lastEdited", board.lastEditedAt() != null ? board.lastEditedAt().toString() : null);
        }
        return result;
    }

    ObjectNode readBoard(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.VIEWER);
        double[] area = area(args.get("area"));
        Set<String> types = strings(args.get("types"));
        int offset = Math.max(0, args.path("offset").asInt(0));
        List<Element> all = this.elements.of(board.id());
        ObjectNode result = JSON.createObjectNode()
            .put("id", board.id().toString())
            .put("name", board.name())
            .put("role", board.role().key())
            .put("elementCount", all.size());
        // How large the board is, whatever part of it is returned: how many of which type, and where they lie.
        Map<String, Integer> kinds = new java.util.TreeMap<>();
        double[] around = null;
        for (Element element : all) {
            kinds.merge(element.type(), 1, Integer::sum);
            if (!element.type().equals("line")) {
                double[] box = bounds(element);
                around = around == null ? new double[] { box[0], box[1], box[0] + box[2], box[1] + box[3] }
                        : new double[] { Math.min(around[0], box[0]), Math.min(around[1], box[1]),
                                Math.max(around[2], box[0] + box[2]), Math.max(around[3], box[1] + box[3]) };
            }
        }
        ObjectNode byKind = result.putObject("kinds");
        kinds.forEach(byKind::put);
        if (around != null) {
            result.putObject("bounds").put("x", Math.round(around[0])).put("y", Math.round(around[1]))
                .put("w", Math.round(around[2] - around[0])).put("h", Math.round(around[3] - around[1]));
        }
        ArrayNode list = result.putArray("elements");
        Map<UUID, ObjectNode> notes = new HashMap<>();
        Map<UUID, ObjectNode> matrices = new HashMap<>();
        int skipped = 0;
        int left = 0;
        // The strokes of a drawing are read as one entry, unless pen strokes are asked for by type.
        Map<String, List<Element>> drawings = types.contains("pen") || args.path("strokes").asBoolean(false)
                ? Map.of() : drawings(all);
        Set<String> listed = new HashSet<>();
        for (Element element : all) {
            List<Element> drawing = element.type().equals("pen")
                    ? drawings.get(element.data().path("group").asString("")) : null;
            if (drawing != null) {
                String group = element.data().get("group").asString();
                ObjectNode node = drawing(group, drawing);
                if (!listed.add(group) || (!types.isEmpty() && !types.contains("drawing"))
                        || (area != null && !overlaps(new double[] { node.get("x").asDouble(),
                                node.get("y").asDouble(), node.get("w").asDouble(), node.get("h").asDouble() },
                                area))) {
                    continue;
                }
                if (skipped < offset) {
                    skipped++;
                }
                else if (list.size() >= MOST_READ) {
                    left++;
                }
                else {
                    list.add(node);
                }
                continue;
            }
            if (!types.isEmpty() && !types.contains(element.type())) {
                continue;
            }
            if (area != null && !overlaps(bounds(element), area)) {
                continue;
            }
            if (skipped < offset) {
                skipped++;
                continue;
            }
            if (list.size() >= MOST_READ) {
                left++;
                continue;
            }
            ObjectNode node = summary(element);
            if (element.type().equals("note")) {
                notes.put(element.id(), node);
            }
            if (element.type().equals("matrix")) {
                matrices.put(element.id(), node);
            }
            list.add(node);
        }
        quadrants(all, matrices, notes);
        // What people thought of a note, as counts: who reacted is nobody's business here.
        for (ElementReactions.Reaction reaction : this.reactions.of(board.id(), notes.keySet())) {
            ObjectNode node = notes.get(reaction.elementId());
            if (node != null && !reaction.people().isEmpty()) {
                node.withObject("reactions").put(reaction.emoji(), reaction.people().size());
            }
        }
        if (left > 0) {
            result.put("leftOut", left);
            result.put("nextOffset", offset + list.size());
            result.put("note", "%d more elements match. Read on with offset %d, or read a smaller area or fewer types."
                .formatted(left, offset + list.size()));
        }
        return result;
    }

    ObjectNode searchElements(Bearer bearer, JsonNode args) {
        String query = text(args.get("query"), 200);
        if (query == null || query.isBlank()) {
            throw new ToolError("Give a query.");
        }
        List<String> words = List.of(query.toLowerCase(Locale.ROOT).trim().split("\\s+"));
        List<Board> boards = args.hasNonNull("boardId") ? List.of(board(bearer, args, Role.VIEWER))
                : overview(bearer);
        ObjectNode result = JSON.createObjectNode();
        ArrayNode hits = result.putArray("hits");
        outer: for (Board board : boards) {
            for (Element element : this.elements.of(board.id())) {
                String haystack = searchable(element).toLowerCase(Locale.ROOT);
                if (haystack.isEmpty() || !words.stream().allMatch(haystack::contains)) {
                    continue;
                }
                if (hits.size() >= MOST_HITS) {
                    result.put("note", "Only the first %d hits are listed.".formatted(MOST_HITS));
                    break outer;
                }
                ObjectNode hit = summary(element);
                hit.put("boardId", board.id().toString()).put("boardName", board.name());
                hits.add(hit);
            }
        }
        return result;
    }

    ObjectNode searchIcons(Bearer bearer, JsonNode args) {
        String query = text(args.get("query"), 100);
        if (query == null || query.isBlank()) {
            throw new ToolError("Give a query.");
        }
        List<String> words = List.of(query.toLowerCase(Locale.ROOT).trim().split("[\\s-]+"));
        ObjectNode result = JSON.createObjectNode();
        ArrayNode icons = result.putArray("icons");
        app.boardcraft.whiteboard.IconNames.search(words, 30).forEach(icons::add);
        if (icons.isEmpty()) {
            result.put("note", "No icon has this name. Icon names are English; try another word.");
        }
        return result;
    }

    // ---- Editing ---------------------------------------------------------------------

    ObjectNode createElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        JsonNode specs = list(args.get("elements"));
        ElementSpecs.requireFewImages(specs);
        List<Element> existing = this.elements.of(board.id());
        Map<UUID, Element> byId = index(existing);
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0);
        Placer placer = new Placer(existing);
        Map<String, UUID> refs = new HashMap<>();
        List<UUID> ids = new ArrayList<>();
        for (JsonNode spec : specs) {
            UUID id = UUID.randomUUID();
            ids.add(id);
            String ref = text(spec.get("ref"), 100);
            if (ref != null) {
                if (refs.putIfAbsent(ref, id) != null) {
                    throw new ToolError("The ref \"%s\" is used twice.".formatted(ref));
                }
            }
        }
        List<Incoming> incoming = new ArrayList<>();
        Map<UUID, ObjectNode> made = new HashMap<>();
        List<Integer> lines = new ArrayList<>();
        int noteSize = this.instance.noteSize();
        Map<Integer, Double> grown = new HashMap<>();
        List<Pending> pending = new ArrayList<>();
        for (int i = 0; i < specs.size(); i++) {
            JsonNode spec = specs.get(i);
            String type = text(spec.get("type"), 20);
            if ("arrow".equals(type) || "line".equals(type)) {
                lines.add(i);
                continue;
            }
            ObjectNode data = JSON.createObjectNode();
            double w;
            double h;
            boolean hasHeight = !"text".equals(type);
            switch (type == null ? "" : type) {
                case "note" -> {
                    w = number(spec.get("w"), noteSize);
                    h = number(spec.get("h"), w);
                    data.put("color", text(spec.get("color"), 20, "yellow"));
                    data.put("text", text(spec.get("text"), 10_000, ""));
                    double fit = NoteFit.height(data.get("text").asString(), w, h);
                    if (fit > h) {
                        grown.put(i, fit - h);
                        h = fit;
                    }
                }
                case "shape" -> {
                    String shape = text(spec.get("shape"), 20, "rectangle");
                    double[] size = SHAPE_SIZE.getOrDefault(shape, SHAPE_SIZE.get("rectangle"));
                    w = number(spec.get("w"), size[0]);
                    h = number(spec.get("h"), size[1]);
                    data.put("shape", shape);
                    String color = text(spec.get("color"), 20, "ink");
                    data.put("color", color);
                    boolean fill = spec.hasNonNull("fill") ? spec.get("fill").asBoolean() : !color.equals("ink");
                    data.put("fill", fill);
                    data.put("fillOpacity", spec.hasNonNull("fillOpacity") ? spec.get("fillOpacity").asInt() : 20);
                    data.put("text", text(spec.get("text"), 10_000, ""));
                    putFormat(data, spec);
                    double fit = shapeHeight(data, w, h);
                    if (fit > h) {
                        grown.put(i, fit - h);
                        h = fit;
                    }
                }
                case "text" -> {
                    w = number(spec.get("w"), TEXT_WIDTH);
                    h = TEXT_HEIGHT;
                    data.put("color", text(spec.get("color"), 20, "ink"));
                    data.put("size", text(spec.get("size"), 2, "m"));
                    data.put("text", text(spec.get("text"), 10_000, ""));
                }
                default -> {
                    ElementSpecs.Spec special = this.specs.of(bearer, board, type, spec, noteSize, i);
                    data = special.data();
                    w = special.w();
                    h = special.h();
                    hasHeight = special.hasHeight();
                }
            }
            boolean placed = spec.hasNonNull("x") && spec.hasNonNull("y");
            double[] place = placed
                    ? new double[] { number(spec.get("x"), 0), number(spec.get("y"), 0) } : placer.next(w, h);
            data.put("x", place[0]).put("y", place[1]).put("w", w);
            if (hasHeight) {
                data.put("h", h);
            }
            if (!type.equals("shape")) {
                noFormat(spec, "Element %d".formatted(i + 1), type);
            }
            putRotation(data, spec.get("rotation"));
            z += 1;
            pending.add(new Pending(i, type, z, data, placed));
        }
        makeRoomBelow(pending, grown);
        for (Pending one : pending) {
            Incoming element = checked(ids.get(one.index()), one.type(), one.z(), one.data(), one.index());
            incoming.add(element);
            made.put(element.id(), element.data());
        }
        for (int i : lines) {
            JsonNode spec = specs.get(i);
            ObjectNode data = JSON.createObjectNode();
            data.set("from", lineEnd(spec.get("from"), byId, made, refs, "to", spec.get("to"), i));
            data.set("to", lineEnd(spec.get("to"), byId, made, refs, "from", spec.get("from"), i));
            data.put("color", text(spec.get("color"), 20, "ink"));
            data.put("width", spec.hasNonNull("width") ? spec.get("width").asDouble() : 2);
            String heads = text(spec.get("heads"), 10, "line".equals(text(spec.get("type"), 20)) ? "none" : "end");
            data.put("startHead", heads.equals("both") || heads.equals("start"));
            data.put("endHead", heads.equals("both") || heads.equals("end"));
            data.put("route", text(spec.get("route"), 20, "straight"));
            data.put("dash", text(spec.get("dash"), 20, "solid"));
            String label = text(spec.get("label"), 200);
            if (label != null) {
                data.put("label", label);
            }
            z += 1;
            incoming.add(checked(ids.get(i), "line", z, data, i));
        }
        List<Element> stored = apply(bearer, board, incoming, List.of());
        ObjectNode result = JSON.createObjectNode();
        ArrayNode created = result.putArray("created");
        Map<UUID, String> refOf = new HashMap<>();
        refs.forEach((ref, id) -> refOf.put(id, ref));
        Map<UUID, Element> storedById = index(stored);
        for (UUID id : ids) {
            Element element = storedById.get(id);
            if (element != null) {
                ObjectNode node = summary(element);
                if (refOf.containsKey(id)) {
                    node.put("ref", refOf.get(id));
                }
                created.add(node);
            }
        }
        if (!grown.isEmpty()) {
            result.put("note", ("%d sticky notes or shapes were made taller to fit their text at a readable size; "
                    + "elements of this call below them moved down. Plan with their heights from now on, and keep "
                    + "the text of a note or shape short.").formatted(grown.size()));
        }
        return result;
    }

    /**
     * Moves a pen stroke to the x and y of a change. A stroke has points and no
     * place of its own: it moves by the difference to the place that
     * {@link #summary} gives for it, in whole numbers, so that the strokes of a
     * drawing that are moved by the same amount keep their exact places
     * relative to each other.
     */
    private static void movePen(Element element, ObjectNode data, JsonNode change) {
        if (change.hasNonNull("w") || change.hasNonNull("h")) {
            throw new ToolError(("Element %s is a pen stroke, which has no size to set. Delete the drawing and draw "
                    + "it again with draw_with_pen in the size wanted.").formatted(element.id()));
        }
        if (!change.hasNonNull("x") && !change.hasNonNull("y")) {
            return;
        }
        double[] box = bounds(element);
        double dx = change.hasNonNull("x") ? change.get("x").asDouble() - Math.round(box[0]) : 0;
        double dy = change.hasNonNull("y") ? change.get("y").asDouble() - Math.round(box[1]) : 0;
        ArrayNode moved = data.putArray("points");
        JsonNode points = element.data().path("points");
        for (int i = 0; i + 1 < points.size(); i += 2) {
            moved.add(points.get(i).asDouble() + dx);
            moved.add(points.get(i + 1).asDouble() + dy);
        }
    }

    /** An element of a create_elements call before it is checked. */
    private record Pending(int index, String type, double z, ObjectNode data, boolean placed) {
    }

    /**
     * Moves the elements of one call that were placed below a note or shape
     * that grew for its text down by as much as it grew, so that a column of
     * notes the model laid out for their usual size does not overlap. Elements placed in
     * free space by the server already had the grown height.
     */
    private static void makeRoomBelow(List<Pending> pending, Map<Integer, Double> grown) {
        List<Pending> taller = pending.stream().filter((one) -> one.placed() && grown.containsKey(one.index()))
                .sorted(java.util.Comparator.comparingDouble((Pending one) -> one.data().get("y").asDouble()))
                .toList();
        for (Pending note : taller) {
            double by = grown.get(note.index());
            ObjectNode data = note.data();
            double left = data.get("x").asDouble();
            double right = left + data.get("w").asDouble();
            double oldBottom = data.get("y").asDouble() + data.get("h").asDouble() - by;
            for (Pending other : pending) {
                ObjectNode at = other.data();
                if (other == note || !other.placed() || !at.has("x") || !at.has("y")) {
                    continue;
                }
                double x = at.get("x").asDouble();
                double w = at.path("w").asDouble(0);
                if (at.get("y").asDouble() >= oldBottom - 1 && x < right && x + w > left) {
                    at.put("y", at.get("y").asDouble() + by);
                }
            }
        }
    }

    ObjectNode updateElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        JsonNode changes = list(args.get("elements"));
        Map<UUID, Element> byId = index(this.elements.of(board.id()));
        List<Incoming> incoming = new ArrayList<>();
        Set<UUID> seen = new HashSet<>();
        for (int i = 0; i < changes.size(); i++) {
            JsonNode change = changes.get(i);
            Element element = existing(byId, change.get("id"), i);
            if (!seen.add(element.id())) {
                throw new ToolError("Element %s is named twice.".formatted(element.id()));
            }
            unlocked(element);
            ObjectNode data = element.data().deepCopy();
            String type = element.type();
            if (change.has("text")) {
                if (!WITH_TEXT.contains(type)) {
                    throw new ToolError("Element %s (%s) has no text.".formatted(element.id(), type));
                }
                data.put("text", text(change.get("text"), 10_000, ""));
            }
            if (change.has("color")) {
                if (!data.has("color")) {
                    throw new ToolError("Element %s (%s) has no colour.".formatted(element.id(), type));
                }
                data.put("color", text(change.get("color"), 20, ""));
            }
            if (type.equals("pen")) {
                movePen(element, data, change);
            }
            for (String field : type.equals("pen") ? List.<String>of() : List.of("x", "y", "w", "h")) {
                if (change.hasNonNull(field)) {
                    if (!data.has(field)) {
                        throw new ToolError("Element %s (%s) has no %s.".formatted(element.id(), type, field));
                    }
                    data.put(field, change.get(field).asDouble());
                }
            }
            if (change.has("rotation")) {
                putRotation(data, change.get("rotation"));
            }
            if (type.equals("shape")) {
                if (change.has("shape")) {
                    data.put("shape", text(change.get("shape"), 20, ""));
                }
                if (change.has("fill")) {
                    data.put("fill", change.get("fill").asBoolean());
                }
                if (change.has("fillOpacity")) {
                    data.put("fillOpacity", change.get("fillOpacity").asInt());
                }
                putFormat(data, change);
            }
            else {
                noFormat(change, "Element %s".formatted(element.id()), type);
            }
            ElementSpecs.change(element, data, change);
            if (type.equals("note") && !change.hasNonNull("h") && (change.has("text") || change.hasNonNull("w"))) {
                data.put("h", NoteFit.height(data.path("text").asString(""), data.path("w").asDouble(),
                        data.path("h").asDouble()));
            }
            if (type.equals("shape") && changesShapeText(change)) {
                data.put("h", shapeHeight(data, data.path("w").asDouble(), data.path("h").asDouble()));
            }
            if (type.equals("text") && change.has("size")) {
                data.put("size", text(change.get("size"), 2, ""));
            }
            if (type.equals("line")) {
                if (change.has("label")) {
                    String label = text(change.get("label"), 200);
                    if (label == null || label.isEmpty()) {
                        data.remove("label");
                    }
                    else {
                        data.put("label", label);
                    }
                }
                if (change.has("from")) {
                    data.set("from", lineEnd(change.get("from"), byId, Map.of(), Map.of(), "to", data.get("to"), i));
                }
                if (change.has("to")) {
                    data.set("to", lineEnd(change.get("to"), byId, Map.of(), Map.of(), "from", data.get("from"), i));
                }
                for (String field : List.of("route", "dash")) {
                    if (change.has(field)) {
                        data.put(field, text(change.get(field), 20, ""));
                    }
                }
                if (change.has("heads")) {
                    String heads = text(change.get("heads"), 10, "end");
                    data.put("startHead", heads.equals("both") || heads.equals("start"));
                    data.put("endHead", heads.equals("both") || heads.equals("end"));
                }
            }
            incoming.add(checked(element.id(), type, element.z(), data, i));
        }
        return changedResult("updated", apply(bearer, board, incoming, List.of()));
    }

    ObjectNode deleteElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        JsonNode ids = list(args.get("ids"));
        Map<UUID, Element> byId = index(this.elements.of(board.id()));
        Set<UUID> doomed = new LinkedHashSet<>();
        for (int i = 0; i < ids.size(); i++) {
            Element element = existing(byId, ids.get(i), i);
            unlocked(element);
            doomed.add(element.id());
        }
        List<Element> gone = apply(bearer, board, List.of(), List.copyOf(doomed));
        ObjectNode result = JSON.createObjectNode();
        ArrayNode list = result.putArray("deleted");
        gone.forEach((element) -> list.add(element.id().toString()));
        return result;
    }

    ObjectNode groupElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        List<Element> members = members(board, args.get("ids"));
        if (members.size() < 2) {
            throw new ToolError("A group needs at least two elements.");
        }
        String group = UUID.randomUUID().toString();
        List<Incoming> incoming = new ArrayList<>();
        for (Element element : members) {
            groupable(element);
            ObjectNode data = element.data().deepCopy();
            data.put("group", group);
            data.remove("stacked");
            incoming.add(checked(element.id(), element.type(), element.z(), data, 0));
        }
        ObjectNode result = changedResult("grouped", apply(bearer, board, incoming, List.of()));
        return result.put("group", group);
    }

    ObjectNode ungroupElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        List<Element> all = this.elements.of(board.id());
        List<Element> named = members(board, args.get("ids"));
        Set<String> groups = new HashSet<>();
        named.forEach((element) -> {
            if (element.data().hasNonNull("group")) {
                groups.add(element.data().get("group").asString());
            }
        });
        List<Incoming> incoming = new ArrayList<>();
        for (Element element : all) {
            JsonNode group = element.data().get("group");
            if (group == null || !groups.contains(group.asString())
                    || element.data().path("stacked").asBoolean(false)) {
                continue;
            }
            unlocked(element);
            ObjectNode data = element.data().deepCopy();
            data.remove("group");
            incoming.add(checked(element.id(), element.type(), element.z(), data, 0));
        }
        if (incoming.isEmpty()) {
            throw new ToolError("None of these elements is in a group that can be ungrouped.");
        }
        return changedResult("ungrouped", apply(bearer, board, incoming, List.of()));
    }

    /**
     * Locks or unlocks elements and changes nothing else. Elements that are in
     * the wanted state already are left out and named.
     */
    ObjectNode lockElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        JsonNode wanted = args.get("locked");
        if (wanted == null || !wanted.isBoolean()) {
            throw new ToolError("Say locked: true to lock or locked: false to unlock.");
        }
        boolean lock = wanted.asBoolean();
        List<Incoming> incoming = new ArrayList<>();
        List<Element> asWanted = new ArrayList<>();
        for (Element element : members(board, args.get("ids"))) {
            if (element.data().path("locked").asBoolean(false) == lock) {
                asWanted.add(element);
                continue;
            }
            ObjectNode data = element.data().deepCopy();
            if (lock) {
                data.put("locked", true);
            }
            else {
                data.remove("locked");
            }
            incoming.add(checked(element.id(), element.type(), element.z(), data, 0));
        }
        ObjectNode result = changedResult(lock ? "locked" : "unlocked",
                incoming.isEmpty() ? List.of() : apply(bearer, board, incoming, List.of()));
        if (!asWanted.isEmpty()) {
            ArrayNode already = result.putArray(lock ? "alreadyLocked" : "alreadyUnlocked");
            asWanted.forEach((element) -> already.add(element.id().toString()));
        }
        return result;
    }

    ObjectNode arrangeElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        List<Element> members = members(board, args.get("ids"));
        String layout = text(args.get("layout"), 10, "row");
        if (!Set.of("row", "column", "grid").contains(layout)) {
            throw new ToolError("layout must be row, column or grid.");
        }
        double gap = args.hasNonNull("gap") ? Math.max(0, Math.min(1_000, args.get("gap").asDouble())) : GAP;
        int columns = switch (layout) {
            case "row" -> members.size();
            case "column" -> 1;
            default -> args.hasNonNull("columns") ? Math.max(1, args.get("columns").asInt())
                    : (int) Math.ceil(Math.sqrt(members.size()));
        };
        double left = Double.POSITIVE_INFINITY;
        double top = Double.POSITIVE_INFINITY;
        for (Element element : members) {
            unlocked(element);
            if (!element.data().has("x") || !element.data().has("y") || element.type().equals("pen")) {
                throw new ToolError("Element %s (%s) cannot be arranged.".formatted(element.id(), element.type()));
            }
            left = Math.min(left, element.data().get("x").asDouble());
            top = Math.min(top, element.data().get("y").asDouble());
        }
        List<Incoming> incoming = new ArrayList<>();
        double x = left;
        double y = top;
        double rowHeight = 0;
        for (int i = 0; i < members.size(); i++) {
            Element element = members.get(i);
            if (i > 0 && i % columns == 0) {
                x = left;
                y += rowHeight + gap;
                rowHeight = 0;
            }
            double[] box = bounds(element);
            ObjectNode data = element.data().deepCopy();
            data.put("x", x).put("y", y);
            incoming.add(checked(element.id(), element.type(), element.z(), data, i));
            x += box[2] + gap;
            rowHeight = Math.max(rowHeight, box[3]);
        }
        return changedResult("arranged", apply(bearer, board, incoming, List.of()));
    }

    /** Brings elements to the front or sends them to the back, as the two actions of the app do. */
    ObjectNode orderElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        String to = text(args.get("to"), 10, "");
        if (!to.equals("front") && !to.equals("back")) {
            throw new ToolError("to must be front or back.");
        }
        List<Element> existing = this.elements.of(board.id());
        Set<UUID> wanted = new HashSet<>();
        members(board, args.get("ids")).forEach((element) -> wanted.add(element.id()));
        List<Element> moving = new ArrayList<>();
        List<Element> locked = new ArrayList<>();
        existing.stream().sorted(java.util.Comparator.comparingDouble(Element::z)).forEach((element) -> {
            if (wanted.contains(element.id())) {
                (element.data().path("locked").asBoolean(false) ? locked : moving).add(element);
            }
        });
        double top = existing.stream().mapToDouble(Element::z).max().orElse(0) + 1;
        double bottom = existing.stream().mapToDouble(Element::z).min().orElse(0) - moving.size();
        List<Incoming> incoming = new ArrayList<>();
        for (int i = 0; i < moving.size(); i++) {
            Element element = moving.get(i);
            incoming.add(checked(element.id(), element.type(), (to.equals("front") ? top : bottom) + i,
                    element.data().deepCopy(), i));
        }
        ObjectNode result = changedResult(to.equals("front") ? "broughtToFront" : "sentToBack",
                incoming.isEmpty() ? List.of() : apply(bearer, board, incoming, List.of()));
        if (!locked.isEmpty()) {
            ArrayNode skipped = result.putArray("lockedAndLeft");
            locked.forEach((element) -> skipped.add(element.id().toString()));
        }
        return result;
    }

    /** Copies elements beside themselves, once or several times, as "Duplicate" does in the app. */
    ObjectNode duplicateElements(Bearer bearer, JsonNode args) {
        Board board = board(bearer, args, Role.EDITOR);
        int copies = args.hasNonNull("copies") ? args.get("copies").asInt() : 1;
        if (copies < 1 || copies > 20) {
            throw new ToolError("copies must be between 1 and 20.");
        }
        double dx = args.hasNonNull("dx") ? args.get("dx").asDouble() : args.hasNonNull("dy") ? 0 : 24;
        double dy = args.hasNonNull("dy") ? args.get("dy").asDouble() : args.hasNonNull("dx") ? 0 : 24;
        List<Element> everything = this.elements.of(board.id());
        Set<UUID> ids = new LinkedHashSet<>();
        members(board, args.get("ids")).forEach((element) -> ids.add(element.id()));
        List<Element> originals = ElementCopies.originals(everything, ids);
        if (originals.size() * copies > MOST_PER_CALL) {
            throw new ToolError(("That would create %d elements; at most %d per call. Copy fewer elements or make "
                    + "fewer copies.").formatted(originals.size() * copies, MOST_PER_CALL));
        }
        double z = everything.stream().mapToDouble(Element::z).max().orElse(0);
        List<Incoming> incoming = new ArrayList<>();
        Map<UUID, UUID> originalOf = new HashMap<>();
        Map<UUID, ObjectNode> topics = new LinkedHashMap<>();
        Map<UUID, Element> stored = new HashMap<>();
        for (Element element : everything) {
            if (element.type().equals("topic")) {
                topics.put(element.id(), element.data().deepCopy());
                stored.put(element.id(), element);
            }
        }
        Set<UUID> maps = new LinkedHashSet<>();
        Map<UUID, Double> zOf = new HashMap<>();
        List<ElementCopies.Copy> made = new ArrayList<>();
        for (int number = 1; number <= copies; number++) {
            for (ElementCopies.Copy copy : ElementCopies.of(originals, everything, number, copies, dx * number,
                    dy * number)) {
                z += 1;
                zOf.put(copy.id(), z);
                originalOf.put(copy.id(), copy.original());
                made.add(copy);
                if (copy.type().equals("topic")) {
                    topics.put(copy.id(), copy.data());
                }
                if (copy.sibling() != null) {
                    maps.add(copy.sibling());
                }
            }
        }
        // A map that got a topic beside an existing one is laid out again; this moves its other topics too.
        for (UUID centre : maps) {
            StructureTools.places(topics, centre).forEach((id, at) -> {
                ObjectNode data = topics.get(id);
                Element was = stored.get(id);
                boolean moved = data.path("x").asDouble() != at[0] || data.path("y").asDouble() != at[1];
                data.put("x", at[0]).put("y", at[1]);
                if (was != null && moved) {
                    incoming.add(checked(id, "topic", was.z(), data, 0));
                }
            });
        }
        for (ElementCopies.Copy copy : made) {
            incoming.add(checked(copy.id(), copy.type(), zOf.get(copy.id()), copy.data(), incoming.size(),
                    copy.original()));
        }
        List<Element> changed = apply(bearer, board, incoming, List.of());
        ObjectNode result = JSON.createObjectNode();
        ArrayNode list = result.putArray("copied");
        Map<UUID, Element> byId = index(changed);
        for (ElementCopies.Copy copy : made) {
            Element element = byId.get(copy.id());
            // Ink and the notes of a table come along without being listed.
            if (element != null && !element.type().equals("pen")) {
                list.add(summary(element).put("copyOf", copy.original().toString()));
            }
        }
        return result;
    }

    // ---- Across boards ---------------------------------------------------------------

    /** The most boards one person creates through assistants in a minute. */
    static final int BOARDS_PER_MINUTE = 10;

    ObjectNode createBoard(Bearer bearer, JsonNode args) {
        if (!bearer.mayWrite()) {
            throw ToolError.readOnly();
        }
        if (bearer.board() != null) {
            throw new ToolError(Kind.FORBIDDEN, "This token is for one board only and cannot create boards.");
        }
        String name = text(args.get("name"), 200);
        if (name == null || name.isBlank()) {
            throw new ToolError("Give the board a name.");
        }
        if (this.newBoards.take(bearer.accountId().toString(), 1) > 0) {
            throw new ToolError(Kind.RATE_LIMITED, "Too many new boards in a short time. Wait a minute.");
        }
        Board board;
        try {
            board = this.boards.create(bearer.accountId(), name.strip(), null);
        }
        catch (ApiException ex) {
            throw new ToolError("The board could not be created: " + ex.getMessage());
        }
        ObjectNode result = JSON.createObjectNode();
        result.putObject("created").put("id", board.id().toString()).put("name", board.name()).put("role", "owner");
        return result;
    }

    /**
     * Copies elements of one board of the person to another one they may edit: with what belongs to them, as a
     * duplicate takes it along, unlocked and under new ids, with their images. Nothing on the target is changed.
     */
    ObjectNode copyToBoard(Bearer bearer, JsonNode args) {
        if (!bearer.mayWrite()) {
            throw ToolError.readOnly();
        }
        Board from = boardNamed(bearer, args.get("fromBoard"), Role.VIEWER, "fromBoard");
        Board to = boardNamed(bearer, args.get("toBoard"), Role.EDITOR, "toBoard");
        if (from.id().equals(to.id())) {
            throw new ToolError("Both are the same board. Use duplicate_elements to copy within a board.");
        }
        List<Element> everything = this.elements.of(from.id());
        Set<UUID> ids = new LinkedHashSet<>();
        members(from, args.get("ids")).forEach((element) -> ids.add(element.id()));
        List<Element> originals = new ArrayList<>(ElementCopies.originals(everything, ids));
        // A video file belongs to its board's store and does not travel; a linked video does.
        int leftOut = originals.size();
        originals.removeIf((element) -> element.type().equals("video")
                && element.data().path("provider").asString("").equals("file"));
        leftOut -= originals.size();
        if (originals.isEmpty()) {
            throw new ToolError("None of these elements can be copied to another board.");
        }
        if (originals.size() > MOST_PER_CALL) {
            throw new ToolError("That would create %d elements; at most %d per call. Copy fewer elements."
                .formatted(originals.size(), MOST_PER_CALL));
        }
        // Where the copies go: to the place named, or into free space to the right of what is on the target.
        double[] box = null;
        for (Element element : originals) {
            if (!element.type().equals("line") && !element.type().equals("pen")) {
                double[] one = bounds(element);
                box = box == null ? new double[] { one[0], one[1] }
                        : new double[] { Math.min(box[0], one[0]), Math.min(box[1], one[1]) };
            }
        }
        List<Element> there = this.elements.of(to.id());
        double right = 0;
        double top = 0;
        boolean any = false;
        for (Element element : there) {
            if (!element.type().equals("line") && !element.type().equals("pen")) {
                double[] one = bounds(element);
                right = any ? Math.max(right, one[0] + one[2]) : one[0] + one[2];
                top = any ? Math.min(top, one[1]) : one[1];
                any = true;
            }
        }
        double x = args.hasNonNull("x") ? args.get("x").asDouble() : any ? right + 96 : 0;
        double y = args.hasNonNull("y") ? args.get("y").asDouble() : top;
        double dx = box != null ? Math.round(x - box[0]) : 0;
        double dy = box != null ? Math.round(y - box[1]) : 0;
        Map<UUID, Element> byId = index(everything);
        List<ElementCopies.Copy> copies = ElementCopies.of(originals, everything, 1, 1, dx, dy);
        Set<UUID> copied = new HashSet<>();
        originals.forEach((element) -> copied.add(element.id()));
        Set<UUID> pictures = new LinkedHashSet<>();
        for (ElementCopies.Copy copy : copies) {
            UUID image = uuid(copy.data().get("image"));
            if (copy.type().equals("image") && image != null) {
                pictures.add(image);
            }
        }
        Map<UUID, UUID> images = pictures.isEmpty() ? Map.of()
                : this.images.copyImages(pictures, to.id(), bearer.accountId());
        double z = there.stream().mapToDouble(Element::z).max().orElse(0);
        List<Incoming> incoming = new ArrayList<>();
        for (ElementCopies.Copy copy : copies) {
            ObjectNode data = copy.data();
            if (copy.type().equals("line")) {
                // An end at an element that stays behind becomes a free end where that element was.
                for (String side : List.of("from", "to")) {
                    UUID at = uuid(data.path(side).path("element"));
                    Element stays = at != null && !copied.contains(at) ? byId.get(at) : null;
                    if (at != null && !copied.contains(at)) {
                        double[] one = stays != null && !stays.type().equals("line") ? bounds(stays)
                                : new double[] { 0, 0, 0, 0 };
                        ObjectNode end = data.putObject(side);
                        end.put("x", Math.round(one[0] + one[2] / 2 + dx)).put("y", Math.round(one[1] + one[3] / 2 + dy));
                    }
                }
            }
            if (copy.type().equals("topic") && copy.sibling() != null) {
                // A branch without its parent is a map of its own on the other board.
                Element original = byId.get(copy.original());
                data.remove(List.of("parent", "order", "side"));
                data.put("x", original.data().path("x").asDouble() + dx).put("y", original.data().path("y").asDouble() + dy);
            }
            if (copy.type().equals("image")) {
                UUID image = images.get(uuid(data.get("image")));
                if (image == null) {
                    leftOut++;
                    continue;
                }
                data.put("image", image.toString());
            }
            z += 1;
            incoming.add(checked(copy.id(), copy.type(), z, data, incoming.size()));
        }
        List<Element> changed = apply(bearer, to, incoming, List.of());
        ObjectNode result = JSON.createObjectNode();
        ArrayNode list = result.putArray("copied");
        Map<UUID, Element> stored = index(changed);
        for (ElementCopies.Copy copy : copies) {
            Element element = stored.get(copy.id());
            if (element != null && !element.type().equals("pen")) {
                list.add(summary(element).put("copyOf", copy.original().toString()));
            }
        }
        result.putObject("board").put("id", to.id().toString()).put("name", to.name());
        if (leftOut > 0) {
            result.put("leftOut", leftOut);
            result.put("note", "%d elements were not copied: uploaded video files and images that are gone stay on their board."
                .formatted(leftOut));
        }
        return result;
    }

    private Board boardNamed(Bearer bearer, JsonNode id, Role minimum, String field) {
        UUID board = uuid(id);
        if (board == null) {
            throw new ToolError("Give %s, a board id as list_boards shows it.".formatted(field));
        }
        if (!bearer.reaches(board)) {
            throw ToolError.notFound();
        }
        try {
            return this.access.require(board, bearer.accountId(), minimum);
        }
        catch (ApiException ex) {
            if (ex.status().value() == 404) {
                throw ToolError.notFound();
            }
            throw new ToolError(Kind.FORBIDDEN, "Your role on the board to copy to does not allow editing.");
        }
    }

    // ---- Shared ----------------------------------------------------------------------

    List<Element> apply(Bearer bearer, Board board, List<Incoming> puts, List<UUID> deletes) {
        int count = puts.size() + deletes.size();
        long wait = this.changes.take(bearer.tokenId().toString(), count);
        if (wait > 0) {
            throw new ToolError(Kind.RATE_LIMITED, "Too many changes in a short time. Try again in %d seconds.".formatted(wait));
        }
        try {
            return this.rooms.apply(board.id(), bearer.accountId(), puts, deletes, bearer.request());
        }
        catch (Refused refused) {
            throw new ToolError(refused.getMessage().equals("locked") ? Kind.LOCKED : Kind.INVALID,
                    switch (refused.getMessage()) {
                case "too_many_elements" -> "The board would have too many elements.";
                case "videos_off" -> "Videos are switched off.";
                default -> "The board refused the change (%s).".formatted(refused.getMessage());
            });
        }
    }

    /**
     * The board named by {@code boardId} in the arguments, if the token reaches it and the person has at least
     * the role.
     * @throws ToolError when not
     */
    public Board board(Bearer bearer, JsonNode args, Role minimum) {
        if (minimum == Role.EDITOR && !bearer.mayWrite()) {
            throw ToolError.readOnly();
        }
        UUID id = uuid(args.get("boardId"));
        if (id == null) {
            throw new ToolError("Give a boardId, as list_boards shows it.");
        }
        if (!bearer.reaches(id)) {
            throw ToolError.notFound();
        }
        try {
            return this.access.require(id, bearer.accountId(), minimum);
        }
        catch (ApiException ex) {
            if (ex.status().value() == 404) {
                throw ToolError.notFound();
            }
            throw new ToolError(Kind.FORBIDDEN, "Your role on this board does not allow editing.");
        }
    }

    /** The boards the person is a member of that the token reaches, the one worked on last first. */
    List<Board> overview(Bearer bearer) {
        return this.access.overview(bearer.accountId()).stream().filter((board) -> bearer.reaches(board.id())).toList();
    }

    List<Element> members(Board board, JsonNode ids) {
        JsonNode list = list(ids);
        Map<UUID, Element> byId = index(this.elements.of(board.id()));
        List<Element> members = new ArrayList<>();
        Set<UUID> seen = new HashSet<>();
        for (int i = 0; i < list.size(); i++) {
            Element element = existing(byId, list.get(i), i);
            if (seen.add(element.id())) {
                members.add(element);
            }
        }
        return members;
    }

    static void unlocked(Element element) {
        if (element.data().path("locked").asBoolean(false)) {
            throw new ToolError(Kind.LOCKED, ("Element %s is locked. It can be unlocked with lock_elements, but only if the person asked "
                    + "for it to be unlocked.").formatted(element.id()));
        }
    }

    private static void groupable(Element element) {
        unlocked(element);
        if (element.type().equals("topic")) {
            throw new ToolError("Element %s is a mind map topic, which cannot be grouped.".formatted(element.id()));
        }
    }

    static Element existing(Map<UUID, Element> byId, JsonNode idNode, int index) {
        UUID id = uuid(idNode);
        Element element = id != null ? byId.get(id) : null;
        if (element == null) {
            throw new ToolError("Element %d: there is no element %s on this board."
                .formatted(index + 1, idNode != null ? idNode.asString("") : ""));
        }
        return element;
    }

    static Incoming checked(UUID id, String type, double z, ObjectNode data, int index) {
        return checked(id, type, z, data, index, null);
    }

    /** @param copyOf the note a new note is a copy of, whose reactions it takes along; or null */
    static Incoming checked(UUID id, String type, double z, ObjectNode data, int index, UUID copyOf) {
        ObjectNode element = JSON.createObjectNode().put("id", id.toString()).put("type", type).put("z", z);
        if (copyOf != null && type.equals("note")) {
            element.put("copyOf", copyOf.toString());
        }
        element.set("data", data);
        try {
            return ElementCheck.check(element);
        }
        catch (Refused refused) {
            throw new ToolError(("Element %d (%s) is not valid. Check colours, sizes and other values against the "
                    + "tool description.").formatted(index + 1, type));
        }
    }

    /**
     * An end of a line: an element (by id, or by the ref of an element made in
     * the same call), docked at a side or at the side facing the other end, or a
     * point.
     */
    private static ObjectNode lineEnd(JsonNode spec, Map<UUID, Element> byId, Map<UUID, ObjectNode> made,
            Map<String, UUID> refs, String otherName, JsonNode other, int index) {
        if (spec == null || !spec.isObject()) {
            throw new ToolError("Element %d: an arrow needs from and to.".formatted(index + 1));
        }
        ObjectNode end = JSON.createObjectNode();
        UUID target = target(spec, refs);
        if (target == null) {
            if (!spec.hasNonNull("x") || !spec.hasNonNull("y")) {
                throw new ToolError("Element %d: an end is an element (id or ref) or a point (x, y).".formatted(index + 1));
            }
            return end.put("x", spec.get("x").asDouble()).put("y", spec.get("y").asDouble());
        }
        ObjectNode data = made.get(target);
        if (data == null) {
            Element element = byId.get(target);
            if (element == null) {
                throw new ToolError("Element %d: there is no element %s to connect.".formatted(index + 1, target));
            }
            data = element.data();
        }
        double[] box = box(data);
        String side = text(spec.get("side"), 10);
        if (side == null) {
            side = facing(box, otherCentre(other, byId, made, refs));
        }
        double[] point = switch (side) {
            case "top" -> new double[] { box[0] + box[2] / 2, box[1] };
            case "bottom" -> new double[] { box[0] + box[2] / 2, box[1] + box[3] };
            case "left" -> new double[] { box[0], box[1] + box[3] / 2 };
            case "right" -> new double[] { box[0] + box[2], box[1] + box[3] / 2 };
            default -> throw new ToolError("Element %d: side must be top, right, bottom or left.".formatted(index + 1));
        };
        return end.put("x", point[0]).put("y", point[1]).put("element", target.toString()).put("side", side);
    }

    private static UUID target(JsonNode spec, Map<String, UUID> refs) {
        if (spec == null) {
            return null;
        }
        if (spec.hasNonNull("ref")) {
            UUID id = refs.get(spec.get("ref").asString(""));
            if (id == null) {
                throw new ToolError("There is no element with the ref \"%s\" in this call.".formatted(spec.get("ref").asString("")));
            }
            return id;
        }
        if (spec.hasNonNull("element")) {
            UUID id = uuid(spec.get("element"));
            if (id == null) {
                throw new ToolError("\"%s\" is no element id.".formatted(spec.get("element").asString("")));
            }
            return id;
        }
        return null;
    }

    private static double[] otherCentre(JsonNode other, Map<UUID, Element> byId, Map<UUID, ObjectNode> made,
            Map<String, UUID> refs) {
        if (other == null || !other.isObject()) {
            return null;
        }
        UUID target;
        try {
            target = target(other, refs);
        }
        catch (ToolError ex) {
            return null;
        }
        if (target == null) {
            return other.hasNonNull("x") && other.hasNonNull("y")
                    ? new double[] { other.get("x").asDouble(), other.get("y").asDouble() } : null;
        }
        ObjectNode data = made.get(target);
        if (data == null && byId.containsKey(target)) {
            data = byId.get(target).data();
        }
        if (data == null) {
            return null;
        }
        double[] box = box(data);
        return new double[] { box[0] + box[2] / 2, box[1] + box[3] / 2 };
    }

    /** The side of the box that faces a point, right when there is none. */
    private static String facing(double[] box, double[] point) {
        if (point == null) {
            return "right";
        }
        double dx = point[0] - (box[0] + box[2] / 2);
        double dy = point[1] - (box[1] + box[3] / 2);
        if (Math.abs(dx) * box[3] >= Math.abs(dy) * box[2]) {
            return dx >= 0 ? "right" : "left";
        }
        return dy >= 0 ? "bottom" : "top";
    }

    private static double[] box(JsonNode data) {
        double x = data.path("x").asDouble();
        double y = data.path("y").asDouble();
        double w = data.path("w").asDouble(TEXT_WIDTH);
        double h = data.has("h") ? data.get("h").asDouble() : TEXT_HEIGHT;
        return new double[] { x, y, w, h };
    }

    /** Where an element lies: x, y, width, height. Free text is given an estimated height. */
    static double[] bounds(Element element) {
        JsonNode data = element.data();
        if (element.type().equals("line")) {
            double x1 = data.path("from").path("x").asDouble();
            double y1 = data.path("from").path("y").asDouble();
            double x2 = data.path("to").path("x").asDouble();
            double y2 = data.path("to").path("y").asDouble();
            return new double[] { Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1) };
        }
        if (element.type().equals("pen")) {
            JsonNode points = data.path("points");
            double minX = Double.POSITIVE_INFINITY;
            double minY = Double.POSITIVE_INFINITY;
            double maxX = Double.NEGATIVE_INFINITY;
            double maxY = Double.NEGATIVE_INFINITY;
            for (int i = 0; i + 1 < points.size(); i += 2) {
                minX = Math.min(minX, points.get(i).asDouble());
                maxX = Math.max(maxX, points.get(i).asDouble());
                minY = Math.min(minY, points.get(i + 1).asDouble());
                maxY = Math.max(maxY, points.get(i + 1).asDouble());
            }
            return points.size() < 2 ? new double[] { 0, 0, 0, 0 } : new double[] { minX, minY, maxX - minX, maxY - minY };
        }
        return box(data);
    }

    private static boolean overlaps(double[] a, double[] b) {
        return a[0] <= b[0] + b[2] && a[0] + a[2] >= b[0] && a[1] <= b[1] + b[3] && a[1] + a[3] >= b[1];
    }

    /**
     * The drawings on a board: the pen strokes of each group that has two or
     * more of them, by the id of the group, in the order of the board.
     */
    static Map<String, List<Element>> drawings(List<Element> all) {
        Map<String, List<Element>> byGroup = new LinkedHashMap<>();
        for (Element element : all) {
            String group = element.data().path("group").asString("");
            if (element.type().equals("pen") && !group.isEmpty()) {
                byGroup.computeIfAbsent(group, (id) -> new ArrayList<>()).add(element);
            }
        }
        byGroup.values().removeIf((strokes) -> strokes.size() < 2);
        return byGroup;
    }

    /**
     * A drawing as an assistant reads it: one entry for all its strokes, under
     * the id of their group, with the box around them, how many they are and
     * their colours. A drawing of hundreds of strokes would otherwise fill
     * what a model reads of a board.
     */
    static ObjectNode drawing(String group, List<Element> strokes) {
        double[] around = null;
        Set<String> colours = new java.util.TreeSet<>();
        boolean locked = false;
        for (Element stroke : strokes) {
            double[] box = bounds(stroke);
            around = around == null ? new double[] { box[0], box[1], box[0] + box[2], box[1] + box[3] }
                    : new double[] { Math.min(around[0], box[0]), Math.min(around[1], box[1]),
                            Math.max(around[2], box[0] + box[2]), Math.max(around[3], box[1] + box[3]) };
            colours.add(stroke.data().path("color").asString("ink"));
            locked |= stroke.data().path("locked").asBoolean(false);
        }
        ObjectNode node = JSON.createObjectNode().put("id", group).put("type", "drawing");
        node.put("x", Math.round(around[0])).put("y", Math.round(around[1]))
            .put("w", Math.round(around[2] - around[0])).put("h", Math.round(around[3] - around[1]))
            .put("strokes", strokes.size());
        ArrayNode list = node.putArray("colors");
        colours.forEach(list::add);
        if (locked) {
            node.put("locked", true);
        }
        return node;
    }

    /** An element as an assistant reads it: what it is, where, and what it says. */
    public static ObjectNode summary(Element element) {
        JsonNode data = element.data();
        ObjectNode node = JSON.createObjectNode().put("id", element.id().toString()).put("type", element.type());
        if (element.type().equals("line")) {
            node.set("from", end(data.path("from")));
            node.set("to", end(data.path("to")));
            String heads = data.path("startHead").asBoolean() ? (data.path("endHead").asBoolean() ? "both" : "start")
                    : (data.path("endHead").asBoolean() ? "end" : "none");
            node.put("heads", heads);
            copy(data, node, "label", "color", "route", "dash");
        }
        else {
            double[] box = bounds(element);
            node.put("x", Math.round(box[0])).put("y", Math.round(box[1])).put("w", Math.round(box[2]));
            if (!element.type().equals("text")) {
                node.put("h", Math.round(box[3]));
            }
            copy(data, node, "text", "title", "color", "shape", "size", "rotation", "emoji", "icon", "name", "fill");
            if (element.type().equals("shape")) {
                copy(data, node, "align", "valign", "font", "textSize", "bold", "italic", "underline", "strike");
            }
            copy(data, node, "label", "mode", "seconds", "colors", "named", "provider", "columns", "rows");
            if (element.type().equals("todo")) {
                ArrayNode entries = node.putArray("entries");
                data.path("entries").forEach((entry) -> entries.addObject()
                    .put("id", entry.path("id").asString(""))
                    .put("text", entry.path("text").asString(""))
                    .put("done", entry.path("done").asBoolean(false)));
                if (data.path("hideDone").asBoolean(false)) {
                    node.put("hideDone", true);
                }
            }
            if (element.type().equals("note") && data.has("cell")) {
                ObjectNode cell = node.putObject("cell");
                copy(data.get("cell"), cell, "table", "column", "row");
            }
            if (element.type().equals("topic")) {
                copy(data, node, "parent", "side");
            }
            if (element.type().equals("mood")) {
                mood(data, node);
            }
            if (element.type().equals("ranking")) {
                ranking(data, node);
            }
            if (element.type().equals("poll")) {
                poll(data, node);
            }
            if (element.type().equals("timeline")) {
                copy(data, node, "start", "end", "scale");
                node.set("milestones", data.path("milestones").deepCopy());
                node.set("phases", data.path("phases").deepCopy());
            }
            if (element.type().equals("note") && data.has("dated")) {
                ObjectNode dated = node.putObject("dated");
                copy(data.get("dated"), dated, "timeline", "date");
            }
            if (element.type().equals("link")) {
                copy(data, node, "url", "site");
                String description = data.path("description").asString("");
                if (!description.isBlank()) {
                    node.put("description", description.length() > 300 ? description.substring(0, 300) + "…"
                            : description);
                }
            }
            if (element.type().equals("matrix")) {
                copy(data, node, "xAxis", "yAxis");
                ArrayNode quadrants = node.putArray("quadrants");
                for (int index = 0; index < QUADRANTS.size(); index++) {
                    quadrants.addObject().put("position", QUADRANTS.get(index))
                        .put("title", data.path("quadrants").path(index).path("title").asString(""));
                }
            }
            if (element.type().equals("wheel")) {
                ArrayNode texts = node.putArray("entries");
                String winner = data.path("spin").path("winner").asString(null);
                for (JsonNode entry : data.path("entries")) {
                    texts.add(entry.path("text").asString(""));
                    if (entry.path("id").asString("").equals(winner)) {
                        node.put("lastPick", entry.path("text").asString(""));
                    }
                }
            }
        }
        if (data.path("locked").asBoolean(false)) {
            node.put("locked", true);
        }
        copy(data, node, "group");
        return node;
    }

    /**
     * What a ranking says: its entries in the shared order, and with own orders the
     * result by average place and how many people sorted, never who sorted how.
     */
    private static void ranking(JsonNode data, ObjectNode node) {
        List<String> ids = new ArrayList<>();
        Map<String, String> texts = new HashMap<>();
        ArrayNode entries = node.putArray("entries");
        data.path("entries").forEach((entry) -> {
            String id = entry.path("id").asString("");
            ids.add(id);
            texts.put(id, entry.path("text").asString(""));
            entries.addObject().put("id", id).put("text", entry.path("text").asString(""));
        });
        copy(data, node, "top");
        for (String flag : List.of("frozen", "own")) {
            if (data.path(flag).asBoolean(false)) {
                node.put(flag, true);
            }
        }
        JsonNode ranks = data.path("ranks");
        if (!data.path("own").asBoolean(false) || ranks.isEmpty()) {
            return;
        }
        Map<String, Double> sum = new HashMap<>();
        for (JsonNode rank : ranks) {
            List<String> order = new ArrayList<>();
            rank.path("order").forEach((id) -> {
                if (texts.containsKey(id.asString("")) && !order.contains(id.asString(""))) {
                    order.add(id.asString(""));
                }
            });
            ids.stream().filter((id) -> !order.contains(id)).forEach(order::add);
            for (int place = 0; place < order.size(); place++) {
                sum.merge(order.get(place), place + 1.0, Double::sum);
            }
        }
        int people = ranks.size();
        List<String> result = new ArrayList<>(ids);
        result.sort(java.util.Comparator.comparingDouble((String id) -> sum.getOrDefault(id, 0.0))
            .thenComparingInt(ids::indexOf));
        node.put("people", people);
        ArrayNode places = node.putArray("result");
        result.forEach((id) -> places.addObject()
            .put("text", texts.get(id))
            .put("average", Math.round(sum.getOrDefault(id, 0.0) / people * 10) / 10.0));
    }

    /**
     * What a poll says: its question and answers, its settings, how many voted,
     * and, unless its result is hidden, the votes per answer; on a named poll
     * also who chose it, as the poll shows it. A hidden result stays hidden.
     */
    private static void poll(JsonNode data, ObjectNode node) {
        node.put("question", data.path("question").asString(""));
        for (String flag : List.of("multi", "named", "hidden", "closed")) {
            if (data.path(flag).asBoolean(false)) {
                node.put(flag, true);
            }
        }
        boolean hidden = data.path("hidden").asBoolean(false);
        boolean named = data.path("named").asBoolean(false);
        JsonNode votes = data.path("votes");
        node.put("voters", votes.size());
        ArrayNode options = node.putArray("options");
        for (JsonNode option : data.path("options")) {
            String id = option.path("id").asString("");
            ObjectNode one = options.addObject().put("id", id).put("text", option.path("text").asString(""));
            if (hidden) {
                continue;
            }
            int count = 0;
            ArrayNode names = named ? one.putArray("people") : null;
            for (JsonNode vote : votes) {
                for (JsonNode choice : vote.path("choices")) {
                    if (choice.asString("").equals(id)) {
                        count++;
                        if (names != null && vote.hasNonNull("name")) {
                            names.add(vote.get("name").asString(""));
                        }
                    }
                }
            }
            one.put("votes", count);
        }
        if (hidden) {
            node.put("note", "The result is hidden on the board until someone shows it.");
        }
    }

    /** The quadrants of a 2×2 matrix, in the order the matrix keeps them. */
    static final List<String> QUADRANTS = List.of("top-left", "top-right", "bottom-left", "bottom-right");

    /** The band at the left and the bottom of a 2×2 matrix that holds its axes, as the web app draws it. */
    static final double AXIS_BAND = 44;

    /**
     * The quadrant of a 2×2 matrix that a point lies in, as the web app finds it: inside the matrix's frame, split
     * at the middle of the part without the axis bands. -1 outside the frame.
     */
    static int quadrantOf(JsonNode matrix, double x, double y) {
        double left = matrix.path("x").asDouble();
        double top = matrix.path("y").asDouble();
        double w = matrix.path("w").asDouble();
        double h = matrix.path("h").asDouble();
        if (x < left || x > left + w || y < top || y > top + h) {
            return -1;
        }
        boolean right = x >= left + AXIS_BAND + Math.round(Math.max(w - AXIS_BAND, 0) / 2);
        boolean below = y >= top + Math.round(Math.max(h - AXIS_BAND, 0) / 2);
        return (below ? 2 : 0) + (right ? 1 : 0);
    }

    /**
     * Which sticky notes lie in which quadrant of each 2×2 matrix, by their middle: listed on the matrices that are
     * read, and named on the notes that are read.
     */
    private static void quadrants(List<Element> all, Map<UUID, ObjectNode> matrices, Map<UUID, ObjectNode> notes) {
        for (Element matrix : all) {
            if (!matrix.type().equals("matrix")) {
                continue;
            }
            ObjectNode matrixNode = matrices.get(matrix.id());
            for (Element note : all) {
                if (!note.type().equals("note")) {
                    continue;
                }
                double[] box = bounds(note);
                int index = quadrantOf(matrix.data(), box[0] + box[2] / 2, box[1] + box[3] / 2);
                if (index < 0) {
                    continue;
                }
                if (matrixNode != null) {
                    JsonNode quadrant = matrixNode.path("quadrants").get(index);
                    if (quadrant instanceof ObjectNode listed) {
                        listed.withArray("notes").add(note.id().toString());
                    }
                }
                ObjectNode noteNode = notes.get(note.id());
                if (noteNode != null && !noteNode.has("matrix")) {
                    noteNode.putObject("matrix").put("id", matrix.id().toString()).put("quadrant", QUADRANTS.get(index));
                }
            }
        }
    }

    /** The fewest sliders of an anonymous mood meter whose values are told: fewer could be tied to a person. */
    static final int MOOD_FEWEST = 3;

    /**
     * What a mood meter says: how many sliders, and their average, lowest and highest value from 0 to 100. Single
     * values only where the meter shows names anyway.
     */
    private static void mood(JsonNode data, ObjectNode node) {
        JsonNode votes = data.path("votes");
        boolean named = data.path("named").asBoolean(false);
        node.put("answers", votes.size());
        if (votes.isEmpty()) {
            return;
        }
        if (!named && votes.size() < MOOD_FEWEST) {
            node.put("tooFew", true);
            return;
        }
        int lowest = 100;
        int highest = 0;
        long sum = 0;
        for (JsonNode vote : votes) {
            int value = vote.path("value").asInt(0);
            lowest = Math.min(lowest, value);
            highest = Math.max(highest, value);
            sum += value;
        }
        node.put("average", Math.round((double) sum / votes.size())).put("lowest", lowest).put("highest", highest);
        if (named) {
            ArrayNode values = node.putArray("values");
            votes.forEach((vote) -> values.addObject().put("name", vote.path("name").asString(""))
                .put("value", vote.path("value").asInt(0)));
        }
    }

    private static ObjectNode end(JsonNode end) {
        ObjectNode node = JSON.createObjectNode();
        if (end.hasNonNull("element")) {
            node.put("element", end.get("element").asString());
            if (end.hasNonNull("side")) {
                node.put("side", end.get("side").asString());
            }
            return node;
        }
        return node.put("x", Math.round(end.path("x").asDouble())).put("y", Math.round(end.path("y").asDouble()));
    }

    static void copy(JsonNode from, ObjectNode to, String... fields) {
        for (String field : fields) {
            JsonNode value = from.get(field);
            if (value != null && !value.isNull() && !(value.isString() && value.asString().isEmpty())) {
                to.set(field, value.deepCopy());
            }
        }
    }

    private static String searchable(Element element) {
        JsonNode data = element.data();
        StringBuilder text = new StringBuilder();
        for (String field : List.of("text", "label", "title", "name")) {
            if (data.hasNonNull(field)) {
                text.append(data.get(field).asString("")).append('\n');
            }
        }
        data.path("entries").forEach((entry) -> text.append(entry.path("text").asString("")).append('\n'));
        return text.toString();
    }

    static ObjectNode changedResult(String key, List<Element> stored) {
        ObjectNode result = JSON.createObjectNode();
        ArrayNode list = result.putArray(key);
        stored.forEach((element) -> list.add(summary(element)));
        return result;
    }

    /**
     * Sets the parts of a shape's text format that are named. A part set to its
     * default goes, so that the shape is stored as one that never had it.
     */
    private static void putFormat(ObjectNode data, JsonNode from) {
        SHAPE_FORMAT.forEach((field, standard) -> {
            if (from.has(field)) {
                String value = text(from.get(field), 20);
                if (value == null || value.equals(standard)) {
                    data.remove(field);
                }
                else {
                    data.put(field, value);
                }
            }
        });
        for (String flag : SHAPE_FLAGS) {
            if (from.has(flag)) {
                if (from.get(flag).asBoolean(false)) {
                    data.put(flag, true);
                }
                else {
                    data.remove(flag);
                }
            }
        }
    }

    /** The height a shape needs for its text in its format, or its height if that is enough. */
    private static double shapeHeight(ObjectNode data, double w, double h) {
        return ShapeFit.height(data.path("shape").asString("rectangle"), data.path("text").asString(""),
                data.path("textSize").asString(null), data.path("font").asString(null),
                data.path("bold").asBoolean(false), w, h);
    }

    /**
     * Whether a change of a shape touches what its text needs or the room it
     * has: its text, its format, its size or its kind. A shape is never made
     * lower than its text needs, as the web app grows it once the text is typed
     * or formatted there.
     */
    private static boolean changesShapeText(JsonNode change) {
        return change.has("text") || change.hasNonNull("w") || change.hasNonNull("h") || change.has("shape")
                || change.has("textSize")
                || change.has("font") || change.has("bold");
    }

    /** Only shapes have a text format: says so for any other kind that is given one. */
    private static void noFormat(JsonNode from, String which, String type) {
        for (String field : List.of("align", "valign", "font", "textSize", "bold", "italic", "underline", "strike")) {
            if (from.has(field)) {
                throw new ToolError(("%s (%s) has no text format: only shapes take %s. A free text has size and "
                        + "color, a sticky note has color only.").formatted(which, type, field));
            }
        }
    }

    static void putRotation(ObjectNode data, JsonNode rotation) {
        if (rotation == null || rotation.isNull()) {
            data.remove("rotation");
        }
        else {
            data.put("rotation", rotation.asDouble());
        }
    }

    static Map<UUID, Element> index(List<Element> elements) {
        Map<UUID, Element> byId = new LinkedHashMap<>();
        elements.forEach((element) -> byId.put(element.id(), element));
        return byId;
    }

    static JsonNode list(JsonNode node) {
        if (node == null || !node.isArray() || node.isEmpty()) {
            throw new ToolError("Give a non-empty list.");
        }
        if (node.size() > MOST_PER_CALL) {
            throw new ToolError("At most %d elements per call.".formatted(MOST_PER_CALL));
        }
        return node;
    }

    private static double[] area(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        return new double[] { node.path("x").asDouble(), node.path("y").asDouble(), node.path("w").asDouble(),
                node.path("h").asDouble() };
    }

    private static Set<String> strings(JsonNode node) {
        Set<String> values = new HashSet<>();
        if (node != null && node.isArray()) {
            node.forEach((value) -> values.add(value.asString("")));
        }
        return values;
    }

    static UUID uuid(JsonNode node) {
        if (node == null || !node.isString()) {
            return null;
        }
        try {
            return UUID.fromString(node.asString());
        }
        catch (IllegalArgumentException ex) {
            return null;
        }
    }

    static String text(JsonNode node, int max) {
        if (node == null || node.isNull()) {
            return null;
        }
        String value = node.isString() ? node.asString() : node.toString();
        if (value.length() > max) {
            throw new ToolError("A value is longer than %d characters.".formatted(max));
        }
        return value;
    }

    static String text(JsonNode node, int max, String missing) {
        String value = text(node, max);
        return value != null ? value : missing;
    }

    static double number(JsonNode node, double missing) {
        return node != null && node.isNumber() ? node.asDouble() : missing;
    }

    /** Places new elements in free space to the right of what is on the board, in rows. */
    static final class Placer {

        private final double left;

        private double x;

        private double y;

        private double rowHeight;

        Placer(List<Element> existing) {
            double maxX = Double.NEGATIVE_INFINITY;
            double minY = Double.POSITIVE_INFINITY;
            for (Element element : existing) {
                double[] box = bounds(element);
                maxX = Math.max(maxX, box[0] + box[2]);
                minY = Math.min(minY, box[1]);
            }
            this.left = existing.isEmpty() ? 0 : Math.ceil((maxX + 4 * GAP) / GAP) * GAP;
            this.x = this.left;
            this.y = existing.isEmpty() ? 0 : Math.floor(minY / GAP) * GAP;
        }

        double[] next(double w, double h) {
            if (this.x > this.left && this.x + w > this.left + ROW_WIDTH) {
                this.x = this.left;
                this.y += this.rowHeight + GAP;
                this.rowHeight = 0;
            }
            double[] place = { this.x, this.y };
            this.x += w + GAP;
            this.rowHeight = Math.max(this.rowHeight, h);
            return place;
        }
    }

    static boolean isBoxType(String type) {
        return BOX_TYPES.contains(type);
    }
}
