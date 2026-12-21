package app.boardcraft.mcp;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.boards.Board;
import app.boardcraft.boards.Role;
import app.boardcraft.mcp.BoardTools.ToolError;
import app.boardcraft.whiteboard.BoardElements;
import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.ElementCheck.Incoming;

/**
 * Tidying up a board in one step (#361): the elements are taken in blocks
 * that belong together (a group, a mind map, a table with its notes, a room
 * with what lies in it, a dot with what it lies on), sorted into clusters, and
 * the clusters laid out side by side in grids. The model decides clusters by
 * meaning; the server does the geometry, so that nothing overlaps.
 */
@Component
class TidyTools {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** Between the blocks of a cluster. */
    static final double GAP = 24;

    /** Between clusters, and between rows of a compact tidy-up. */
    static final double CLUSTER_GAP = 96;

    /** Between a cluster's heading and its blocks. */
    static final double HEADING_GAP = 16;

    static final double HEADING_HEIGHT = 48;

    /** Clusters in one row before the next row starts. */
    static final int CLUSTERS_PER_ROW = 4;

    static final Set<String> MODES = Set.of("clusters", "by_color", "by_type", "compact");

    /** The order colours are sorted in: notes first, then shapes. */
    private static final List<String> COLOUR_ORDER = List.of("yellow", "orange", "pink", "purple", "blue", "green",
            "white", "grey", "ink", "red", "brown", "lime", "teal", "cyan", "magenta");

    private final BoardTools tools;

    private final BoardElements elements;

    TidyTools(BoardTools tools, BoardElements elements) {
        this.tools = tools;
        this.elements = elements;
    }

    /** One block of elements that move together. */
    record Block(List<Element> members, double x, double y, double w, double h, String colour, String type,
            boolean locked) {

        double right() {
            return this.x + this.w;
        }

        double bottom() {
            return this.y + this.h;
        }
    }

    /** A cluster of blocks, with a heading or none. */
    record Cluster(String name, List<Block> blocks) {
    }

    ObjectNode tidyUp(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        String mode = BoardTools.text(args.get("mode"), 20, "compact");
        if (!MODES.contains(mode)) {
            throw new ToolError("mode must be clusters, by_color, by_type or compact.");
        }
        List<Element> all = this.elements.of(board.id());
        Map<UUID, Element> byId = BoardTools.index(all);
        List<Block> blocks = blocks(all);
        Map<UUID, Block> blockOf = new HashMap<>();
        blocks.forEach((block) -> block.members().forEach((member) -> blockOf.put(member.id(), block)));

        // What to tidy: the blocks of the given elements, or every block on the board.
        Set<Block> scope = new java.util.LinkedHashSet<>();
        if (args.hasNonNull("ids")) {
            JsonNode ids = BoardTools.list(args.get("ids"));
            for (int i = 0; i < ids.size(); i++) {
                Element element = BoardTools.existing(byId, ids.get(i), i);
                Block block = blockOf.get(element.id());
                if (block != null) {
                    scope.add(block);
                }
            }
        }
        else {
            scope.addAll(blocks);
        }
        List<Block> locked = scope.stream().filter(Block::locked).toList();
        List<Block> moving = scope.stream().filter((block) -> !block.locked()).toList();
        if (moving.isEmpty()) {
            throw new ToolError(locked.isEmpty() ? "There is nothing to tidy up."
                    : "Everything named is locked and stays where it is.");
        }

        List<Cluster> clusters = clusters(mode, moving, args.get("clusters"), byId, blockOf);
        double left = moving.stream().mapToDouble(Block::x).min().orElse(0);
        double top = moving.stream().mapToDouble(Block::y).min().orElse(0);
        Map<Block, double[]> places = new LinkedHashMap<>();
        List<double[]> headings = new ArrayList<>();
        double[] size = mode.equals("compact") ? compact(moving, left, top, places)
                : layOut(clusters, left, top, places, headings);

        // Other elements stay; if the tidied blocks would lie on one of them, they go right of everything.
        Set<UUID> moved = new HashSet<>();
        moving.forEach((block) -> block.members().forEach((member) -> moved.add(member.id())));
        double[] area = { left, top, size[0], size[1] };
        double dx = 0;
        double farRight = Double.NEGATIVE_INFINITY;
        boolean blocked = false;
        for (Element other : all) {
            if (moved.contains(other.id()) || other.type().equals("line")) {
                continue;
            }
            double[] box = BoardTools.bounds(other);
            farRight = Math.max(farRight, box[0] + box[2]);
            blocked |= overlaps(area, box);
        }
        if (blocked) {
            dx = farRight + CLUSTER_GAP - left;
        }

        List<Incoming> incoming = new ArrayList<>();
        for (Map.Entry<Block, double[]> place : places.entrySet()) {
            Block block = place.getKey();
            double byX = place.getValue()[0] + dx - block.x();
            double byY = place.getValue()[1] - block.y();
            if (byX == 0 && byY == 0) {
                continue;
            }
            for (Element member : block.members()) {
                incoming.add(BoardTools.checked(member.id(), member.type(), member.z(), moved(member, byX, byY),
                        incoming.size()));
            }
        }
        double z = all.stream().mapToDouble(Element::z).max().orElse(0);
        List<UUID> headingIds = new ArrayList<>();
        for (double[] heading : headings) {
            String name = clusters.get((int) heading[3]).name();
            ObjectNode data = JSON.createObjectNode().put("x", heading[0] + dx).put("y", heading[1])
                .put("w", heading[2]).put("color", "ink").put("size", "l").put("text", name);
            UUID id = UUID.randomUUID();
            headingIds.add(id);
            z += 1;
            incoming.add(BoardTools.checked(id, "text", z, data, incoming.size()));
        }
        List<Element> stored = incoming.isEmpty() ? List.of() : this.tools.apply(bearer, board, incoming, List.of());

        ObjectNode result = JSON.createObjectNode();
        ArrayNode tidied = result.putArray("tidied");
        stored.stream().filter((element) -> !headingIds.contains(element.id()))
            .forEach((element) -> tidied.add(BoardTools.summary(element)));
        ArrayNode clusterList = result.putArray("clusters");
        for (Cluster cluster : clusters) {
            ObjectNode node = clusterList.addObject().put("blocks", cluster.blocks().size());
            if (cluster.name() != null) {
                node.put("name", cluster.name());
            }
        }
        ArrayNode headingList = result.putArray("headings");
        headingIds.forEach((id) -> headingList.add(id.toString()));
        if (!locked.isEmpty()) {
            result.put("lockedAndLeft", locked.size());
        }
        if (blocked) {
            result.put("note", "The tidied elements would have covered others, so they were placed to the right of "
                    + "everything on the board.");
        }
        return result;
    }

    // ---- Blocks ----------------------------------------------------------------------

    /**
     * The blocks of a board: elements joined by group, mind map, table, room,
     * 2×2 matrix and dots. Lines are left out: their ends follow the elements they are
     * docked to.
     */
    static List<Block> blocks(List<Element> all) {
        List<Element> movable = all.stream().filter((element) -> !element.type().equals("line")
                && element.data().has("x") || element.type().equals("pen")).toList();
        Map<UUID, UUID> parent = new HashMap<>();
        movable.forEach((element) -> parent.put(element.id(), element.id()));
        Map<String, UUID> firstOfGroup = new HashMap<>();
        for (Element element : movable) {
            JsonNode data = element.data();
            String group = data.path("group").asString("");
            if (!group.isEmpty()) {
                UUID first = firstOfGroup.putIfAbsent(group, element.id());
                if (first != null) {
                    union(parent, first, element.id());
                }
            }
            UUID topicParent = BoardTools.uuid(data.get("parent"));
            if (element.type().equals("topic") && topicParent != null && parent.containsKey(topicParent)) {
                union(parent, topicParent, element.id());
            }
            UUID table = BoardTools.uuid(data.path("cell").get("table"));
            if (table != null && parent.containsKey(table)) {
                union(parent, table, element.id());
            }
        }
        // What lies in a room or a 2×2 matrix moves with it; a dot moves with the smallest element under it.
        List<Element> rooms = movable.stream()
            .filter((element) -> element.type().equals("room") || element.type().equals("matrix"))
            .toList();
        for (Element element : movable) {
            if (element.type().equals("room")) {
                continue;
            }
            double[] box = BoardTools.bounds(element);
            double cx = box[0] + box[2] / 2;
            double cy = box[1] + box[3] / 2;
            if (element.type().equals("dot")) {
                movable.stream()
                    .filter((under) -> !under.type().equals("dot") && !under.type().equals("room")
                            && !under.type().equals("pen") && contains(BoardTools.bounds(under), cx, cy))
                    .min(Comparator.comparingDouble((under) -> area(BoardTools.bounds(under))))
                    .ifPresent((under) -> union(parent, under.id(), element.id()));
                continue;
            }
            // A matrix lies in a room, not in another matrix.
            boolean matrix = element.type().equals("matrix");
            rooms.stream()
                .filter((room) -> !(matrix && room.type().equals("matrix"))
                        && contains(BoardTools.bounds(room), cx, cy))
                .min(Comparator.comparingDouble((room) -> area(BoardTools.bounds(room))))
                .ifPresent((room) -> union(parent, room.id(), element.id()));
        }
        Map<UUID, List<Element>> members = new LinkedHashMap<>();
        movable.stream().sorted(Comparator.comparingDouble(Element::z))
            .forEach((element) -> members.computeIfAbsent(find(parent, element.id()), (key) -> new ArrayList<>())
                .add(element));
        List<Block> blocks = new ArrayList<>();
        for (List<Element> list : members.values()) {
            double minX = Double.POSITIVE_INFINITY;
            double minY = Double.POSITIVE_INFINITY;
            double maxX = Double.NEGATIVE_INFINITY;
            double maxY = Double.NEGATIVE_INFINITY;
            Element main = list.getFirst();
            boolean locked = false;
            for (Element member : list) {
                double[] box = BoardTools.bounds(member);
                minX = Math.min(minX, box[0]);
                minY = Math.min(minY, box[1]);
                maxX = Math.max(maxX, box[0] + box[2]);
                maxY = Math.max(maxY, box[1] + box[3]);
                if (!member.type().equals("dot") && area(box) > area(BoardTools.bounds(main))
                        || main.type().equals("dot")) {
                    main = member;
                }
                locked |= member.data().path("locked").asBoolean(false);
            }
            String colour = main.data().path("color").isString() ? main.data().path("color").asString() : "";
            blocks.add(new Block(List.copyOf(list), minX, minY, maxX - minX, maxY - minY, colour, main.type(),
                    locked));
        }
        return blocks;
    }

    private static UUID find(Map<UUID, UUID> parent, UUID id) {
        UUID root = id;
        while (!parent.get(root).equals(root)) {
            root = parent.get(root);
        }
        parent.put(id, root);
        return root;
    }

    private static void union(Map<UUID, UUID> parent, UUID a, UUID b) {
        UUID rootA = find(parent, a);
        UUID rootB = find(parent, b);
        if (!rootA.equals(rootB)) {
            parent.put(rootB, rootA);
        }
    }

    private static boolean contains(double[] box, double x, double y) {
        return x >= box[0] && x <= box[0] + box[2] && y >= box[1] && y <= box[1] + box[3];
    }

    private static double area(double[] box) {
        return box[2] * box[3];
    }

    private static boolean overlaps(double[] a, double[] b) {
        return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    }

    // ---- Clusters --------------------------------------------------------------------

    private static List<Cluster> clusters(String mode, List<Block> moving, JsonNode given, Map<UUID, Element> byId,
            Map<UUID, Block> blockOf) {
        List<Block> ordered = new ArrayList<>(moving);
        ordered.sort(Comparator.comparingDouble(Block::y).thenComparingDouble(Block::x));
        switch (mode) {
            case "compact" -> {
                return List.of(new Cluster(null, ordered));
            }
            case "by_color" -> {
                Map<String, List<Block>> byColour = new java.util.TreeMap<>(Comparator
                    .comparingInt((String colour) -> COLOUR_ORDER.contains(colour) ? COLOUR_ORDER.indexOf(colour)
                            : COLOUR_ORDER.size())
                    .thenComparing(Comparator.naturalOrder()));
                ordered.forEach((block) -> byColour.computeIfAbsent(block.colour(), (key) -> new ArrayList<>())
                    .add(block));
                return byColour.values().stream().map((list) -> new Cluster(null, list)).toList();
            }
            case "by_type" -> {
                Map<String, List<Block>> byType = new java.util.TreeMap<>();
                ordered.forEach((block) -> byType.computeIfAbsent(block.type(), (key) -> new ArrayList<>())
                    .add(block));
                return byType.values().stream().map((list) -> new Cluster(null, list)).toList();
            }
            default -> {
                if (given == null || !given.isArray() || given.isEmpty()) {
                    throw new ToolError("mode clusters needs clusters: a name and the ids of their elements each.");
                }
                JsonNode list = given;
                Set<Block> placed = new HashSet<>();
                Set<Block> wanted = new HashSet<>(moving);
                List<Cluster> clusters = new ArrayList<>();
                for (int c = 0; c < list.size(); c++) {
                    JsonNode cluster = list.get(c);
                    String name = BoardTools.text(cluster.get("name"), 200);
                    List<Block> blocks = new ArrayList<>();
                    JsonNode ids = BoardTools.list(cluster.get("ids"));
                    for (int i = 0; i < ids.size(); i++) {
                        Element element = BoardTools.existing(byId, ids.get(i), i);
                        Block block = blockOf.get(element.id());
                        if (block != null && wanted.contains(block) && placed.add(block)) {
                            blocks.add(block);
                        }
                    }
                    if (!blocks.isEmpty()) {
                        clusters.add(new Cluster(name == null || name.isBlank() ? null : name, blocks));
                    }
                }
                List<Block> rest = ordered.stream().filter((block) -> !placed.contains(block)).toList();
                if (!rest.isEmpty()) {
                    clusters.add(new Cluster(null, rest));
                }
                return clusters;
            }
        }
    }

    // ---- Layout ----------------------------------------------------------------------

    /**
     * Lays the clusters out in rows of up to four, each cluster a grid of its
     * blocks under its heading.
     * @return width and height of everything laid out
     */
    static double[] layOut(List<Cluster> clusters, double left, double top, Map<Block, double[]> places,
            List<double[]> headings) {
        double x = left;
        double y = top;
        double rowHeight = 0;
        double widest = 0;
        for (int c = 0; c < clusters.size(); c++) {
            if (c > 0 && c % CLUSTERS_PER_ROW == 0) {
                x = left;
                y += rowHeight + CLUSTER_GAP;
                rowHeight = 0;
            }
            Cluster cluster = clusters.get(c);
            double blocksTop = cluster.name() == null ? y : y + HEADING_HEIGHT + HEADING_GAP;
            double[] size = grid(cluster.blocks(), x, blocksTop, places);
            double width = Math.max(size[0], cluster.name() == null ? 0 : 260);
            if (cluster.name() != null) {
                headings.add(new double[] { x, y, width, c });
            }
            rowHeight = Math.max(rowHeight, blocksTop - y + size[1]);
            x += width + CLUSTER_GAP;
            widest = Math.max(widest, x - CLUSTER_GAP - left);
        }
        return new double[] { widest, y + rowHeight - top };
    }

    /** Blocks in a grid of about as many columns as rows, in their order. */
    private static double[] grid(List<Block> blocks, double left, double top, Map<Block, double[]> places) {
        int columns = (int) Math.ceil(Math.sqrt(blocks.size()));
        double x = left;
        double y = top;
        double rowHeight = 0;
        double widest = 0;
        for (int i = 0; i < blocks.size(); i++) {
            if (i > 0 && i % columns == 0) {
                x = left;
                y += rowHeight + GAP;
                rowHeight = 0;
            }
            Block block = blocks.get(i);
            places.put(block, new double[] { x, y });
            x += block.w() + GAP;
            widest = Math.max(widest, x - GAP - left);
            rowHeight = Math.max(rowHeight, block.h());
        }
        return new double[] { widest, y + rowHeight - top };
    }

    /**
     * Keeps the rough arrangement: blocks are taken in rows by their tops,
     * each row from left to right, and the rows laid one below the other
     * without overlaps.
     * @return width and height
     */
    static double[] compact(List<Block> blocks, double left, double top, Map<Block, double[]> places) {
        List<Block> byTop = new ArrayList<>(blocks);
        byTop.sort(Comparator.comparingDouble(Block::y).thenComparingDouble(Block::x));
        List<List<Block>> rows = new ArrayList<>();
        double rowTop = Double.NEGATIVE_INFINITY;
        double rowMiddle = Double.NEGATIVE_INFINITY;
        for (Block block : byTop) {
            if (rows.isEmpty() || block.y() > rowMiddle) {
                rows.add(new ArrayList<>());
                rowTop = block.y();
                rowMiddle = rowTop + block.h() / 2;
            }
            rows.getLast().add(block);
        }
        double y = top;
        double widest = 0;
        for (List<Block> row : rows) {
            row.sort(Comparator.comparingDouble(Block::x));
            double x = left;
            double height = 0;
            for (Block block : row) {
                places.put(block, new double[] { x, y });
                x += block.w() + GAP;
                height = Math.max(height, block.h());
            }
            widest = Math.max(widest, x - GAP - left);
            y += height + CLUSTER_GAP / 2;
        }
        return new double[] { widest, y - CLUSTER_GAP / 2 - top };
    }

    /** The data of an element moved by a distance. */
    private static ObjectNode moved(Element element, double dx, double dy) {
        ObjectNode data = element.data().deepCopy();
        if (element.type().equals("pen")) {
            ArrayNode points = JSON.createArrayNode();
            JsonNode old = data.path("points");
            for (int i = 0; i + 1 < old.size(); i += 2) {
                points.add(old.get(i).asDouble() + dx).add(old.get(i + 1).asDouble() + dy);
            }
            data.set("points", points);
            return data;
        }
        data.put("x", data.path("x").asDouble() + dx).put("y", data.path("y").asDouble() + dy);
        return data;
    }
}
