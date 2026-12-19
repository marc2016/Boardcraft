package app.boardcraft.mcp;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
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
import app.boardcraft.whiteboard.BoardRooms;
import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.ElementCheck.Incoming;
import app.boardcraft.whiteboard.EmojiSet;
import app.boardcraft.whiteboard.IconNames;
import app.boardcraft.whiteboard.MindMapLayout;
import app.boardcraft.whiteboard.MindMapLayout.Node;
import app.boardcraft.whiteboard.MindMapLayout.Topic;
import app.boardcraft.whiteboard.NoteFit;
import app.boardcraft.whiteboard.Refused;
import app.boardcraft.whiteboard.TableCells;

/**
 * The tools for what is more than one element: mind maps, tables with the
 * notes in their cells, and the entries of to-do lists. The server lays maps
 * and tables out as the web app does ({@link MindMapLayout}, {@link TableCells}).
 */
@Component
class StructureTools {

    /** Topics one call may create, and how deep below its start. */
    static final int MOST_TOPICS = 200;

    static final int DEEPEST = 8;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardTools tools;

    private final BoardElements elements;

    private final BoardRooms rooms;

    private final InstanceSettings instance;

    StructureTools(BoardTools tools, BoardElements elements, BoardRooms rooms, InstanceSettings instance) {
        this.tools = tools;
        this.elements = elements;
        this.rooms = rooms;
        this.instance = instance;
    }

    // ---- Mind maps -------------------------------------------------------------------

    ObjectNode createMindMap(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        JsonNode centre = args.get("centre");
        if (centre == null || !centre.isObject()) {
            throw new ToolError("Give the centre of the map: {text, children: [...]}.");
        }
        List<Element> existing = this.elements.of(board.id());
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0);
        Map<UUID, ObjectNode> made = new LinkedHashMap<>();
        UUID centreId = UUID.randomUUID();
        made.put(centreId, topic(centre, null, "right", 0, true));
        grow(made, centreId, centre.path("children"), 1, true, 0, 0, List.of());
        // Laid out around 0, 0 first, to learn how much room the map takes.
        Map<UUID, double[]> places = places(made, centreId);
        double[] box = extent(made, places);
        double[] corner = args.hasNonNull("x") && args.hasNonNull("y")
                ? new double[] { args.get("x").asDouble(), args.get("y").asDouble() }
                : new BoardTools.Placer(existing).next(box[2], box[3]);
        List<Incoming> incoming = new ArrayList<>();
        for (Map.Entry<UUID, ObjectNode> entry : made.entrySet()) {
            double[] at = places.get(entry.getKey());
            entry.getValue().put("x", Math.round(at[0] - box[0] + corner[0])).put("y",
                    Math.round(at[1] - box[1] + corner[1]));
            z += 1;
            incoming.add(BoardTools.checked(entry.getKey(), "topic", z, entry.getValue(), incoming.size()));
        }
        ObjectNode result = BoardTools.changedResult("created", this.tools.apply(bearer, board, incoming, List.of()));
        return result.put("centre", centreId.toString());
    }

    ObjectNode addTopics(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        Map<UUID, Element> byId = BoardTools.index(existing);
        Element parent = BoardTools.existing(byId, args.get("parent"), 0);
        if (!parent.type().equals("topic")) {
            throw new ToolError("Element %s is a %s, not a topic of a mind map.".formatted(parent.id(), parent.type()));
        }
        JsonNode topics = args.get("topics");
        if (topics == null || !topics.isArray() || topics.isEmpty()) {
            throw new ToolError("Give the topics to add: [{text, children: [...]}].");
        }
        Map<UUID, ObjectNode> all = new LinkedHashMap<>();
        Map<UUID, Element> stored = new HashMap<>();
        for (Element element : existing) {
            if (element.type().equals("topic")) {
                all.put(element.id(), element.data().deepCopy());
                stored.put(element.id(), element);
            }
        }
        Map<UUID, Node> forest = MindMapLayout.forestOf(topicsOf(all));
        Node node = forest.get(parent.id());
        UUID centreId = node.centre();
        boolean main = node.depth() == 0;
        int right = 0;
        int left = 0;
        double order = 0;
        List<String> taken = new ArrayList<>();
        for (UUID child : node.children()) {
            ObjectNode data = all.get(child);
            order = Math.max(order, data.path("order").asDouble() + 1);
            if (main) {
                int size = MindMapLayout.branchOf(forest, child).size();
                String side = MindMapLayout.sideOf(data.path("side").asString("right"));
                right += side.equals("right") ? size : 0;
                left += side.equals("left") ? size : 0;
                taken.add(data.path("color").asString(""));
            }
        }
        if (node.depth() + depthOf(topics) > 12) {
            throw new ToolError("A mind map this deep cannot be read any more. Add fewer levels.");
        }
        Set<UUID> before = new HashSet<>(all.keySet());
        String side = main ? "right" : MindMapLayout.sideOf(all.get(parent.id()).path("side").asString("right"));
        grow(all, parent.id(), topics, 1, main, order, main ? right - left : 0, taken);
        if (!main) {
            // Below a main topic every topic lies on the side of its branch.
            String branchSide = node.side() != null ? node.side() : side;
            all.forEach((id, data) -> {
                if (!before.contains(id)) {
                    data.put("side", branchSide);
                }
            });
        }
        // A new topic is shown: a folded topic above it unfolds.
        all.get(parent.id()).put("folded", false);
        Map<UUID, double[]> places = places(all, centreId);
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0);
        List<Incoming> incoming = new ArrayList<>();
        for (Map.Entry<UUID, double[]> placed : places.entrySet()) {
            UUID id = placed.getKey();
            ObjectNode data = all.get(id);
            double[] at = placed.getValue();
            Element was = stored.get(id);
            boolean moved = was == null || was.data().path("x").asDouble() != at[0]
                    || was.data().path("y").asDouble() != at[1] || id.equals(parent.id());
            if (!moved) {
                continue;
            }
            data.put("x", at[0]).put("y", at[1]);
            double zOf = was != null ? was.z() : ++z;
            incoming.add(BoardTools.checked(id, "topic", zOf, data, incoming.size()));
        }
        List<Element> changed = this.tools.apply(bearer, board, incoming, List.of());
        ObjectNode result = JSON.createObjectNode();
        ArrayNode created = result.putArray("created");
        changed.stream().filter((element) -> !before.contains(element.id()))
            .forEach((element) -> created.add(BoardTools.summary(element)));
        return result;
    }

    /**
     * Adds the topics of a tree below {@code parent}, with sizes estimated from their texts.
     * @param main whether {@code parent} is a centre, whose children get a side and a colour
     * @param lean how many more topics the right of the centre holds than its left
     */
    private void grow(Map<UUID, ObjectNode> made, UUID parent, JsonNode children, int depth, boolean main,
            double firstOrder, int lean, List<String> takenColours) {
        if (children == null || children.isNull() || children.isMissingNode()) {
            return;
        }
        if (!children.isArray()) {
            throw new ToolError("children must be a list of topics.");
        }
        if (depth > DEEPEST) {
            throw new ToolError("At most %d levels below the start.".formatted(DEEPEST));
        }
        double order = firstOrder;
        List<String> taken = new ArrayList<>(takenColours);
        for (JsonNode child : children) {
            if (!child.isObject()) {
                throw new ToolError("A topic is an object: {text, children: [...]}.");
            }
            if (made.size() >= MOST_TOPICS && depth > 0 && newTopics(made) >= MOST_TOPICS) {
                throw new ToolError("At most %d topics per call.".formatted(MOST_TOPICS));
            }
            String side = "right";
            if (main) {
                String wanted = BoardTools.text(child.get("side"), 10);
                side = wanted != null ? wanted : lean > 0 ? "left" : "right";
                int size = 1 + count(child.path("children"));
                lean += side.equals("right") ? size : side.equals("left") ? -size : 0;
            }
            ObjectNode data = topic(child, parent, side, order++, false);
            if (main && !data.has("color")) {
                String colour = MindMapLayout.BRANCH_COLORS.stream()
                    .filter((candidate) -> !taken.contains(candidate))
                    .findFirst()
                    .orElse(MindMapLayout.BRANCH_COLORS.get(taken.size() % MindMapLayout.BRANCH_COLORS.size()));
                data.put("color", colour);
            }
            if (main) {
                taken.add(data.path("color").asString(""));
            }
            UUID id = UUID.randomUUID();
            data.put("new", true);
            made.put(id, data);
            grow(made, id, child.path("children"), depth + 1, false, 0, 0, List.of());
        }
    }

    private static long newTopics(Map<UUID, ObjectNode> made) {
        return made.values().stream().filter((data) -> data.has("new")).count();
    }

    private static int count(JsonNode children) {
        int count = 0;
        if (children != null && children.isArray()) {
            for (JsonNode child : children) {
                count += 1 + count(child.path("children"));
            }
        }
        return count;
    }

    private static int depthOf(JsonNode children) {
        int deepest = 0;
        if (children != null && children.isArray()) {
            for (JsonNode child : children) {
                deepest = Math.max(deepest, 1 + depthOf(child.path("children")));
            }
        }
        return deepest;
    }

    /** The data of a new topic, at 0, 0 until the layout places it. */
    private static ObjectNode topic(JsonNode spec, UUID parent, String side, double order, boolean centre) {
        ObjectNode data = JSON.createObjectNode();
        String text = BoardTools.text(spec.get("text"), 10_000, "");
        data.put("text", text);
        data.put("side", side);
        data.put("order", order);
        data.put("folded", false);
        if (parent != null) {
            data.put("parent", parent.toString());
        }
        String colour = BoardTools.text(spec.get("color"), 20);
        if (colour != null) {
            data.put("color", colour);
        }
        String mark = BoardTools.text(spec.get("mark"), 64);
        if (mark != null && !mark.isBlank()) {
            if (IconNames.contains(mark)) {
                data.put("icon", mark);
            }
            else if (EmojiSet.contains(mark)) {
                data.put("emoji", mark);
            }
            else {
                throw new ToolError(("The mark \"%s\" is neither an emoji of the app nor the name of an icon. "
                        + "Find icon names with search_icons.").formatted(mark));
            }
        }
        double[] size = MindMapLayout.sizeOf(text, centre, data.has("icon") || data.has("emoji"));
        data.put("x", 0).put("y", 0).put("w", size[0]).put("h", size[1]);
        return data;
    }

    private static List<Topic> topicsOf(Map<UUID, ObjectNode> all) {
        List<Topic> topics = new ArrayList<>();
        all.forEach((id, data) -> {
            UUID parent = null;
            try {
                parent = data.hasNonNull("parent") ? UUID.fromString(data.get("parent").asString()) : null;
            }
            catch (IllegalArgumentException ex) {
                // Stored by an older version: a centre.
            }
            topics.add(new Topic(id, parent, data.path("side").asString("right"), data.path("order").asDouble(),
                    data.path("folded").asBoolean(false), data.path("x").asDouble(), data.path("y").asDouble(),
                    data.path("w").asDouble(), data.path("h").asDouble()));
        });
        return topics;
    }

    /** Where the topics of the map go; the marker of new topics is taken off their data. */
    static Map<UUID, double[]> places(Map<UUID, ObjectNode> all, UUID centre) {
        all.values().forEach((data) -> data.remove("new"));
        return MindMapLayout.layoutOf(MindMapLayout.forestOf(topicsOf(all)), centre);
    }

    /** The box around the placed topics: x, y, width, height. */
    private static double[] extent(Map<UUID, ObjectNode> all, Map<UUID, double[]> places) {
        double minX = Double.POSITIVE_INFINITY;
        double minY = Double.POSITIVE_INFINITY;
        double maxX = Double.NEGATIVE_INFINITY;
        double maxY = Double.NEGATIVE_INFINITY;
        for (Map.Entry<UUID, double[]> placed : places.entrySet()) {
            ObjectNode data = all.get(placed.getKey());
            minX = Math.min(minX, placed.getValue()[0]);
            minY = Math.min(minY, placed.getValue()[1]);
            maxX = Math.max(maxX, placed.getValue()[0] + data.path("w").asDouble());
            maxY = Math.max(maxY, placed.getValue()[1] + data.path("h").asDouble());
        }
        return new double[] { minX, minY, maxX - minX, maxY - minY };
    }

    // ---- Tables ----------------------------------------------------------------------

    ObjectNode createTable(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        ObjectNode table = JSON.createObjectNode();
        table.set("columns", parts(args.get("columns"), "columns", 1));
        table.set("rows", parts(args.get("rows"), "rows", 0));
        table.put("color", BoardTools.text(args.get("color"), 20, "blue"));
        UUID tableId = UUID.randomUUID();
        int noteSize = this.instance.noteSize();
        Map<UUID, ObjectNode> notes = new LinkedHashMap<>();
        Map<String, Double> orders = new HashMap<>();
        for (JsonNode cell : args.path("cells")) {
            for (JsonNode spec : cell.path("notes")) {
                ObjectNode note = JSON.createObjectNode();
                note.put("w", BoardTools.number(spec.get("w"), noteSize));
                note.put("h", BoardTools.number(spec.get("h"), note.get("w").asDouble()));
                note.put("color", BoardTools.text(spec.get("color"), 20, "yellow"));
                note.put("text", BoardTools.text(spec.isObject() ? spec.get("text") : spec, 10_000, ""));
                note.put("h", NoteFit.height(note.get("text").asString(), note.get("w").asDouble(),
                        note.get("h").asDouble()));
                ObjectNode place = cellOf(table, tableId, cell);
                place.put("order", orders.merge(place.path("column").asString() + place.path("row").asString(""), 1.0,
                        Double::sum));
                note.set("cell", place);
                notes.put(UUID.randomUUID(), note);
            }
        }
        if (notes.size() + 1 > BoardTools.MOST_PER_CALL) {
            throw new ToolError("At most %d elements per call.".formatted(BoardTools.MOST_PER_CALL));
        }
        TableCells.Layout size = layout(table, tableId, 0, 0, notes);
        double[] corner = args.hasNonNull("x") && args.hasNonNull("y")
                ? new double[] { args.get("x").asDouble(), args.get("y").asDouble() }
                : new BoardTools.Placer(existing).next(size.w(), size.h());
        TableCells.Layout layout = layout(table, tableId, corner[0], corner[1], notes);
        table.put("x", corner[0]).put("y", corner[1]).put("w", layout.w()).put("h", layout.h());
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0) + 1;
        List<Incoming> incoming = new ArrayList<>();
        incoming.add(BoardTools.checked(tableId, "table", z, table, 0));
        for (Map.Entry<UUID, ObjectNode> note : notes.entrySet()) {
            double[] at = layout.notes().get(note.getKey());
            note.getValue().put("x", at[0]).put("y", at[1]);
            z += 1;
            incoming.add(BoardTools.checked(note.getKey(), "note", z, note.getValue(), incoming.size()));
        }
        ObjectNode result = BoardTools.changedResult("created", this.tools.apply(bearer, board, incoming, List.of()));
        return result.put("table", tableId.toString());
    }

    ObjectNode sortIntoTable(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        Map<UUID, Element> byId = BoardTools.index(existing);
        Element table = table(byId, args.get("table"));
        JsonNode list = BoardTools.list(args.get("notes"));
        Map<UUID, ObjectNode> changed = new LinkedHashMap<>();
        Map<String, Double> orders = new HashMap<>();
        for (Element element : existing) {
            JsonNode cell = element.data().path("cell");
            if (element.type().equals("note") && table.id().toString().equals(cell.path("table").asString(""))) {
                orders.merge(cell.path("column").asString() + cell.path("row").asString(""),
                        cell.path("order").asDouble(), Math::max);
            }
        }
        for (int i = 0; i < list.size(); i++) {
            JsonNode spec = list.get(i);
            Element note = BoardTools.existing(byId, spec.get("id"), i);
            if (!note.type().equals("note")) {
                throw new ToolError("Element %s is a %s; only sticky notes are sorted into tables.".formatted(note.id(),
                        note.type()));
            }
            ObjectNode data = note.data().deepCopy();
            ObjectNode place = cellOf(table.data(), table.id(), spec);
            place.put("order", orders.merge(place.path("column").asString() + place.path("row").asString(""), 1.0,
                    (highest, one) -> highest + 1));
            data.set("cell", place);
            // A note in a cell stands alone and upright.
            data.remove("group");
            data.remove("stacked");
            data.remove("rotation");
            changed.put(note.id(), data);
        }
        return BoardTools.changedResult("sorted", relayout(bearer, board, existing, table, table.data(), changed));
    }

    ObjectNode changeTable(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        Element stored = table(BoardTools.index(existing), args.get("table"));
        BoardTools.unlocked(stored);
        ObjectNode table = stored.data().deepCopy();
        boolean hadRows = !table.path("rows").isEmpty();
        for (JsonNode change : args.path("rename")) {
            part(table, change).put("name", BoardTools.text(change.get("name"), 200, ""));
        }
        Set<String> gone = new HashSet<>();
        for (JsonNode change : args.path("remove")) {
            String id = part(table, change).path("id").asString();
            gone.add(id);
            for (String kind : List.of("columns", "rows")) {
                ArrayNode parts = (ArrayNode) table.get(kind);
                for (int i = parts.size() - 1; i >= 0; i--) {
                    if (parts.get(i).path("id").asString().equals(id)) {
                        parts.remove(i);
                    }
                }
            }
        }
        for (JsonNode name : args.path("addColumns")) {
            ((ArrayNode) table.get("columns")).addObject().put("id", UUID.randomUUID().toString()).put("name",
                    BoardTools.text(name, 200, ""));
        }
        for (JsonNode name : args.path("addRows")) {
            ((ArrayNode) table.get("rows")).addObject().put("id", UUID.randomUUID().toString()).put("name",
                    BoardTools.text(name, 200, ""));
        }
        if (table.path("columns").isEmpty()) {
            throw new ToolError("A table keeps at least one column. Delete the table instead.");
        }
        boolean hasRows = !table.path("rows").isEmpty();
        String firstRow = hasRows ? table.get("rows").get(0).path("id").asString() : null;
        Map<UUID, ObjectNode> changed = new LinkedHashMap<>();
        for (Element element : existing) {
            JsonNode cell = element.data().path("cell");
            if (!element.type().equals("note") || !stored.id().toString().equals(cell.path("table").asString(""))) {
                continue;
            }
            ObjectNode data = element.data().deepCopy();
            ObjectNode place = (ObjectNode) data.get("cell");
            if (gone.contains(cell.path("column").asString("")) || gone.contains(cell.path("row").asString("-"))) {
                // The notes of a removed column or row stay on the board as free notes.
                data.remove("cell");
            }
            else if (hasRows && !hadRows) {
                place.put("row", firstRow);
            }
            else if (!hasRows && hadRows) {
                place.remove("row");
            }
            else {
                continue;
            }
            changed.put(element.id(), data);
        }
        return BoardTools.changedResult("changed", relayout(bearer, board, existing, stored, table, changed));
    }

    /**
     * Stores a table as it is now with the notes that changed, and every note
     * of the table at the place its cell gives it.
     */
    private List<Element> relayout(Bearer bearer, Board board, List<Element> existing, Element stored,
            ObjectNode table, Map<UUID, ObjectNode> changed) {
        Map<UUID, ObjectNode> notes = new LinkedHashMap<>();
        Map<UUID, Element> elements = new HashMap<>();
        for (Element element : existing) {
            if (!element.type().equals("note")) {
                continue;
            }
            ObjectNode data = changed.getOrDefault(element.id(), element.data());
            elements.put(element.id(), element);
            if (stored.id().toString().equals(data.path("cell").path("table").asString(""))) {
                notes.put(element.id(), data.deepCopy());
            }
        }
        TableCells.Layout layout = layout(table, stored.id(), table.path("x").asDouble(), table.path("y").asDouble(),
                notes);
        List<Incoming> incoming = new ArrayList<>();
        ObjectNode sized = table.deepCopy();
        sized.put("w", layout.w()).put("h", layout.h());
        if (!sized.equals(stored.data())) {
            incoming.add(BoardTools.checked(stored.id(), "table", stored.z(), sized, 0));
        }
        Set<UUID> written = new HashSet<>();
        for (Map.Entry<UUID, ObjectNode> note : notes.entrySet()) {
            double[] at = layout.notes().get(note.getKey());
            if (at != null) {
                note.getValue().put("x", at[0]).put("y", at[1]);
            }
            Element was = elements.get(note.getKey());
            if (!note.getValue().equals(was.data())) {
                incoming.add(BoardTools.checked(was.id(), "note", was.z(), note.getValue(), incoming.size()));
                written.add(was.id());
            }
        }
        // Notes that left the table are stored as the free notes they are now.
        changed.forEach((id, data) -> {
            if (!written.contains(id) && !notes.containsKey(id)) {
                Element was = elements.get(id);
                incoming.add(BoardTools.checked(id, "note", was.z(), data, incoming.size()));
            }
        });
        if (incoming.isEmpty()) {
            return List.of();
        }
        return this.tools.apply(bearer, board, incoming, List.of());
    }

    private static TableCells.Layout layout(JsonNode table, UUID tableId, double x, double y,
            Map<UUID, ObjectNode> notes) {
        List<TableCells.Note> cells = new ArrayList<>();
        notes.forEach((id, data) -> {
            JsonNode cell = data.path("cell");
            cells.add(new TableCells.Note(id, data.path("w").asDouble(), data.path("h").asDouble(),
                    UUID.fromString(cell.path("column").asString()),
                    cell.hasNonNull("row") ? UUID.fromString(cell.get("row").asString()) : null,
                    cell.path("order").asDouble()));
        });
        return TableCells.layout(x, y, ids(table.path("columns")), ids(table.path("rows")), cells);
    }

    private static List<UUID> ids(JsonNode parts) {
        List<UUID> ids = new ArrayList<>();
        parts.forEach((part) -> ids.add(UUID.fromString(part.path("id").asString())));
        return ids;
    }

    private static ArrayNode parts(JsonNode names, String what, int least) {
        ArrayNode parts = JSON.createArrayNode();
        if (names != null && names.isArray()) {
            names.forEach((name) -> parts.addObject().put("id", UUID.randomUUID().toString()).put("name",
                    BoardTools.text(name, 200, "")));
        }
        if (parts.size() < least) {
            throw new ToolError("Give the names of the %s as a list.".formatted(what));
        }
        return parts;
    }

    private static Element table(Map<UUID, Element> byId, JsonNode id) {
        Element table = BoardTools.existing(byId, id, 0);
        if (!table.type().equals("table")) {
            throw new ToolError("Element %s is a %s, not a table.".formatted(table.id(), table.type()));
        }
        return table;
    }

    /** The cell a spec names by {@code column} and, in a table with rows, {@code row}: each a position from 1, a name or an id. */
    private static ObjectNode cellOf(JsonNode table, UUID tableId, JsonNode spec) {
        ObjectNode cell = JSON.createObjectNode().put("table", tableId.toString());
        cell.put("column", named(table.path("columns"), spec.get("column"), "column"));
        if (!table.path("rows").isEmpty()) {
            cell.put("row", named(table.path("rows"), spec.get("row"), "row"));
        }
        else if (spec.hasNonNull("row")) {
            throw new ToolError("This table has no rows; leave row out.");
        }
        return cell;
    }

    /** The column or row a change names under {@code column} or {@code row}. */
    private static ObjectNode part(ObjectNode table, JsonNode change) {
        String kind = change.hasNonNull("column") ? "column" : "row";
        String id = named(table.path(kind + "s"), change.get(kind), kind);
        for (JsonNode part : table.path(kind + "s")) {
            if (part.path("id").asString().equals(id)) {
                return (ObjectNode) part;
            }
        }
        throw new IllegalStateException();
    }

    private static String named(JsonNode parts, JsonNode which, String kind) {
        if (which == null || which.isNull()) {
            throw new ToolError("Name the %s by its position from 1, its name or its id.".formatted(kind));
        }
        if (which.isIntegralNumber()) {
            int index = which.asInt() - 1;
            if (index >= 0 && index < parts.size()) {
                return parts.get(index).path("id").asString();
            }
        }
        else {
            String text = which.asString("");
            for (JsonNode part : parts) {
                if (part.path("id").asString().equals(text) || part.path("name").asString().equalsIgnoreCase(text)) {
                    return part.path("id").asString();
                }
            }
            // Models often write a position as text.
            if (text.matches("\\d{1,3}")) {
                int index = Integer.parseInt(text) - 1;
                if (index >= 0 && index < parts.size()) {
                    return parts.get(index).path("id").asString();
                }
            }
        }
        throw new ToolError("The table has no %s %s.".formatted(kind, which));
    }

    // ---- To-do lists -----------------------------------------------------------------

    ObjectNode changeTodoList(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        Element list = BoardTools.existing(BoardTools.index(this.elements.of(board.id())), args.get("list"), 0);
        if (!list.type().equals("todo")) {
            throw new ToolError("Element %s is a %s, not a to-do list.".formatted(list.id(), list.type()));
        }
        JsonNode ops = args.get("ops");
        if (ops == null || !ops.isArray() || ops.isEmpty() || ops.size() > 200) {
            throw new ToolError("Give one to 200 changes in ops.");
        }
        String last = null;
        for (JsonNode entry : list.data().path("entries")) {
            last = entry.path("id").asString();
        }
        List<JsonNode> changes = new ArrayList<>();
        for (JsonNode op : ops) {
            ObjectNode change = JSON.createObjectNode();
            String kind = op.path("op").asString("");
            switch (kind) {
                case "add" -> {
                    String id = UUID.randomUUID().toString();
                    change.put("op", "add");
                    change.putObject("entry").put("id", id).put("text", BoardTools.text(op.get("text"), 5_000, ""))
                        .put("done", false);
                    if (op.has("after")) {
                        change.set("after", op.get("after"));
                    }
                    else if (last != null) {
                        // Without a place a new entry goes to the end.
                        change.put("after", last);
                    }
                    last = op.has("after") ? last : id;
                }
                case "write" -> change.put("op", "text").put("entry", entry(op)).put("text",
                        BoardTools.text(op.get("text"), 5_000, ""));
                case "tick", "untick" -> change.put("op", "done").put("entry", entry(op)).put("done",
                        kind.equals("tick"));
                case "remove" -> change.put("op", "remove").put("entry", entry(op));
                case "move" -> {
                    change.put("op", "move").put("entry", entry(op));
                    change.set("after", op.has("after") ? op.get("after") : JSON.nullNode());
                }
                default -> throw new ToolError("op must be add, write, tick, untick, remove or move.");
            }
            changes.add(change);
        }
        List<Element> stored;
        try {
            stored = this.rooms.applyTodo(board.id(), bearer.accountId(), list.id(), changes, bearer.request());
        }
        catch (Refused refused) {
            throw new ToolError(switch (refused.getMessage()) {
                case "locked" -> "The list is locked: its entries can be ticked, but not written, added or removed.";
                case "invalid_todo" -> "A change names no entry of the list, or a text is too long. Read the list "
                        + "for the ids of its entries.";
                default -> "The board refused the change (%s).".formatted(refused.getMessage());
            });
        }
        ObjectNode result = BoardTools.changedResult("changed", stored);
        if (stored.isEmpty()) {
            result.put("note", "Nothing changed: the list was like this already, or an entry is gone.");
        }
        return result;
    }

    private static String entry(JsonNode op) {
        String id = BoardTools.text(op.get("entry"), 40);
        if (id == null) {
            throw new ToolError("Name the entry by its id, as read_board gives it.");
        }
        return id;
    }
}
