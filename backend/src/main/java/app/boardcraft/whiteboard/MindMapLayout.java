package app.boardcraft.whiteboard;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * The layout of mind maps, for changes that come without a browser: the same
 * tree and the same places as {@code layoutOf} in
 * {@code frontend/src/whiteboard/mindmap.ts}. Both read the cases in
 * {@code src/test/resources/layout-cases/mindmap}, so that a change to one
 * that is not made to the other fails a test. Function names follow the
 * TypeScript.
 */
public final class MindMapLayout {

    /** The space between a topic and its children on the right and left, from the centre and further out. */
    static final double MAIN_GAP_X = 72;

    static final double GAP_X = 40;

    /** The space between a topic and its children above and below, from the centre and further out. */
    static final double MAIN_GAP_V = 48;

    static final double GAP_V = 28;

    /** The space between the branches of siblings, of main topics and further out. */
    static final double MAIN_GAP_Y = 24;

    static final double GAP_Y = 10;

    /** The colours main topics get in turn. */
    public static final List<String> BRANCH_COLORS = List.of("blue", "orange", "green", "purple", "red", "teal",
            "magenta", "brown", "lime", "cyan", "pink", "yellow");

    private static final double LINE_HEIGHT = 1.3;

    private MindMapLayout() {
    }

    /** A topic as the layout reads it. {@code parent} is null for a centre. */
    public record Topic(UUID id, UUID parent, String side, double order, boolean folded, double x, double y,
            double w, double h) {
    }

    /** A topic in its tree. {@code side} is the side of its branch, null for a centre. */
    public record Node(Topic topic, UUID parent, List<UUID> children, int depth, UUID centre, String side) {

        boolean folded() {
            return this.topic.folded() && this.parent != null && !this.children.isEmpty();
        }
    }

    private static final Comparator<Topic> BY_ORDER = Comparator.comparingDouble(Topic::order)
        .thenComparing((topic) -> topic.id().toString());

    /**
     * The trees of the topics. A topic whose topic above is not among them is a
     * centre; of a ring of topics the one with the smallest id is.
     */
    public static Map<UUID, Node> forestOf(Collection<Topic> all) {
        Map<UUID, Topic> topics = new LinkedHashMap<>();
        all.forEach((topic) -> topics.put(topic.id(), topic));
        Map<UUID, UUID> parent = new HashMap<>();
        for (Topic topic : topics.values()) {
            UUID above = topic.parent();
            parent.put(topic.id(), above != null && !above.equals(topic.id()) && topics.containsKey(above) ? above
                    : null);
        }
        Set<UUID> done = new HashSet<>();
        List<UUID> sorted = new ArrayList<>(topics.keySet());
        sorted.sort(Comparator.comparing(UUID::toString));
        for (UUID start : sorted) {
            List<UUID> path = new ArrayList<>();
            Set<UUID> onPath = new HashSet<>();
            UUID at = start;
            while (at != null && !done.contains(at) && !onPath.contains(at)) {
                path.add(at);
                onPath.add(at);
                at = parent.get(at);
            }
            if (at != null && onPath.contains(at)) {
                List<UUID> ring = new ArrayList<>(path.subList(path.indexOf(at), path.size()));
                ring.sort(Comparator.comparing(UUID::toString));
                parent.put(ring.getFirst(), null);
            }
            done.addAll(path);
        }
        Map<UUID, List<Topic>> children = new HashMap<>();
        parent.forEach((id, above) -> {
            if (above != null) {
                children.computeIfAbsent(above, (key) -> new ArrayList<>()).add(topics.get(id));
            }
        });
        Map<UUID, Node> forest = new LinkedHashMap<>();
        for (Topic topic : topics.values()) {
            if (parent.get(topic.id()) == null) {
                visit(forest, children, parent, topic, 0, topic.id(), null);
            }
        }
        return forest;
    }

    private static void visit(Map<UUID, Node> forest, Map<UUID, List<Topic>> children, Map<UUID, UUID> parent,
            Topic topic, int depth, UUID centre, String side) {
        List<Topic> below = new ArrayList<>(children.getOrDefault(topic.id(), List.of()));
        below.sort(BY_ORDER);
        forest.put(topic.id(), new Node(topic, parent.get(topic.id()), below.stream().map(Topic::id).toList(), depth,
                centre, side));
        for (Topic child : below) {
            visit(forest, children, parent, child, depth + 1, centre, depth == 0 ? sideOf(child.side()) : side);
        }
    }

    /** The topic and every topic below it, the topic first. */
    public static List<UUID> branchOf(Map<UUID, Node> forest, UUID id) {
        List<UUID> ids = new ArrayList<>();
        Deque<UUID> stack = new ArrayDeque<>();
        stack.push(id);
        while (!stack.isEmpty()) {
            Node node = forest.get(stack.pop());
            if (node == null) {
                continue;
            }
            ids.add(node.topic().id());
            for (int i = node.children().size() - 1; i >= 0; i--) {
                stack.push(node.children().get(i));
            }
        }
        return ids;
    }

    /** The side a topic says it lies on; anything unknown is the right. */
    public static String sideOf(String value) {
        return value != null && Set.of("left", "right", "up", "down").contains(value) ? value : "right";
    }

    private static boolean isVertical(String side) {
        return side.equals("up") || side.equals("down");
    }

    private static int signOf(String side) {
        return side.equals("right") || side.equals("down") ? 1 : -1;
    }

    /** The side for a new main topic that nobody chose: the right or the left, whichever holds fewer topics. */
    public static String sideForNewMain(Map<UUID, Node> forest, UUID centre) {
        int right = 0;
        int left = 0;
        Node node = forest.get(centre);
        for (UUID id : node != null ? node.children() : List.<UUID>of()) {
            String side = sideOf(forest.get(id).topic().side());
            if (side.equals("left")) {
                left += branchOf(forest, id).size();
            }
            else if (side.equals("right")) {
                right += branchOf(forest, id).size();
            }
        }
        return left < right ? "left" : "right";
    }

    /** The children of a topic that lie on one side; for any topic but the centre all of them. */
    public static List<UUID> childrenOnSide(Map<UUID, Node> forest, UUID id, String side) {
        Node node = forest.get(id);
        if (node == null) {
            return List.of();
        }
        if (node.depth() > 0 || side == null) {
            return node.children();
        }
        return node.children().stream().filter((child) -> sideOf(forest.get(child).topic().side()).equals(side))
            .toList();
    }

    /**
     * Where every shown topic of the map goes, as x and y: main topics around
     * the centre as their side says, children away from the centre, stacked in
     * their order and centred on their topic. The centre stays where it is.
     * Topics in folded branches are left out.
     */
    public static Map<UUID, double[]> layoutOf(Map<UUID, Node> forest, UUID centre) {
        Map<UUID, double[]> positions = new LinkedHashMap<>();
        Node root = forest.get(centre);
        if (root == null) {
            return positions;
        }
        Run run = new Run(forest, positions);
        Topic data = root.topic();
        positions.put(centre, new double[] { data.x(), data.y() });
        for (String side : List.of("right", "left")) {
            run.place(childrenOnSide(forest, centre, side), side.equals("right") ? data.x() + data.w() : data.x(),
                    data.y() + data.h() / 2, 1, side);
        }
        List<Map.Entry<UUID, double[]>> besides = positions.entrySet().stream()
            .filter((entry) -> !entry.getKey().equals(centre))
            .map((entry) -> Map.entry(entry.getKey(), entry.getValue()))
            .toList();
        for (String side : List.of("down", "up")) {
            List<UUID> ids = childrenOnSide(forest, centre, side);
            if (ids.isEmpty()) {
                continue;
            }
            double width = run.stackOf(ids, 1, true);
            double middle = data.x() + data.w() / 2;
            double left = middle - width / 2;
            double right = left + width;
            double edge = side.equals("down") ? data.y() + data.h() : data.y();
            for (Map.Entry<UUID, double[]> placed : besides) {
                Topic topic = forest.get(placed.getKey()).topic();
                double[] at = placed.getValue();
                if (at[0] >= right || at[0] + topic.w() <= left) {
                    continue;
                }
                edge = side.equals("down") ? Math.max(edge, at[1] + topic.h()) : Math.min(edge, at[1]);
            }
            run.place(ids, edge, middle, 1, side);
        }
        return positions;
    }

    private static final class Run {

        private final Map<UUID, Node> forest;

        private final Map<UUID, double[]> positions;

        private final Map<UUID, Double> blocks = new HashMap<>();

        Run(Map<UUID, Node> forest, Map<UUID, double[]> positions) {
            this.forest = forest;
            this.positions = positions;
        }

        /** The room a branch takes across its direction. */
        double blockOf(UUID id, boolean vertical) {
            Double known = this.blocks.get(id);
            if (known != null) {
                return known;
            }
            Node node = this.forest.get(id);
            double block = vertical ? node.topic().w() : node.topic().h();
            if (!node.folded() && !node.children().isEmpty()) {
                block = Math.max(block, stackOf(node.children(), node.depth() + 1, vertical));
            }
            this.blocks.put(id, block);
            return block;
        }

        double stackOf(List<UUID> ids, int depth, boolean vertical) {
            double sum = 0;
            for (UUID id : ids) {
                sum += blockOf(id, vertical);
            }
            return sum + Math.max(0, ids.size() - 1) * (depth <= 1 ? MAIN_GAP_Y : GAP_Y);
        }

        void place(List<UUID> ids, double edge, double middle, int depth, String side) {
            boolean vertical = isVertical(side);
            int sign = signOf(side);
            double gap = vertical ? (depth <= 1 ? MAIN_GAP_V : GAP_V) : (depth <= 1 ? MAIN_GAP_X : GAP_X);
            double gapAcross = depth <= 1 ? MAIN_GAP_Y : GAP_Y;
            double start = middle - stackOf(ids, depth, vertical) / 2;
            for (UUID id : ids) {
                Node node = this.forest.get(id);
                Topic topic = node.topic();
                double own = vertical ? topic.h() : topic.w();
                double size = vertical ? topic.w() : topic.h();
                double block = blockOf(id, vertical);
                double a = sign > 0 ? edge + gap : edge - gap - own;
                double c = start + (block - size) / 2;
                double[] at = vertical ? new double[] { Math.round(c), Math.round(a) }
                        : new double[] { Math.round(a), Math.round(c) };
                this.positions.put(id, at);
                if (!node.folded() && !node.children().isEmpty()) {
                    double thereAt = vertical ? at[1] : at[0];
                    double acrossAt = vertical ? at[0] : at[1];
                    place(node.children(), sign > 0 ? thereAt + own : thereAt, acrossAt + size / 2, depth + 1, side);
                }
                start += block + gapAcross;
            }
        }
    }

    // ---- Size of a topic --------------------------------------------------------------

    /**
     * The box a topic takes for its text, estimated: the server cannot measure
     * text as a browser does. A little generous, so that text is not cut; a
     * browser that lays the map out again sets the exact size.
     * @param centre whether the topic is a centre, which is written larger
     * @param mark whether an emoji or icon stands before the text
     * @return width and height
     */
    public static double[] sizeOf(String text, boolean centre, boolean mark) {
        double fontSize = centre ? 20 : 16;
        double paddingX = centre ? 20 : 12;
        double paddingY = centre ? 12 : 6;
        double max = centre ? 320 : 240;
        double markSpace = mark ? fontSize * LINE_HEIGHT + fontSize * 0.35 : 0;
        double room = max - 2 * paddingX - markSpace;
        int lines = 0;
        double widest = 0;
        for (String paragraph : (text == null ? "" : text).split("\n", -1)) {
            double width = 0;
            lines++;
            for (String word : paragraph.split(" ", -1)) {
                double wordWidth = widthOf(word, fontSize);
                double withSpace = width == 0 ? wordWidth : width + widthOf(" ", fontSize) + wordWidth;
                if (width > 0 && withSpace > room) {
                    widest = Math.max(widest, width);
                    lines++;
                    width = wordWidth;
                }
                else {
                    width = withSpace;
                }
                while (width > room) {
                    // A word longer than a line is broken.
                    widest = room;
                    lines++;
                    width -= room;
                }
            }
            widest = Math.max(widest, width);
        }
        double w = Math.ceil(Math.min(max, Math.max(56, widest + 2 * paddingX + markSpace)));
        double h = Math.ceil(Math.max(1, lines) * fontSize * LINE_HEIGHT + 2 * paddingY);
        return new double[] { w, h };
    }

    private static double widthOf(String text, double fontSize) {
        double units = 0;
        for (int i = 0; i < text.length();) {
            int c = text.codePointAt(i);
            i += Character.charCount(c);
            if (c >= 0x2E80) {
                units += 1.05;
            }
            else if ("iIl.,:;|!'j ".indexOf(c) >= 0) {
                units += 0.3;
            }
            else if ("ftr()[]-\"".indexOf(c) >= 0) {
                units += 0.4;
            }
            else if ("mwMW@%".indexOf(c) >= 0) {
                units += 0.9;
            }
            else if (Character.isUpperCase(c)) {
                units += 0.7;
            }
            else {
                units += 0.58;
            }
        }
        return units * fontSize;
    }
}
