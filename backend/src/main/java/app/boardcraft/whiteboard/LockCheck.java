package app.boardcraft.whiteboard;

import java.util.Iterator;
import java.util.Map;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.whiteboard.ElementCheck.Incoming;

/**
 * Which changes a locked element takes. A lock is against accidents: it stops
 * changes to what the element is and says, and its deletion. What follows from
 * other elements still has to happen to it, as the web app does it: a mind map
 * places its topics, a room or a 2×2 matrix carries what lies in it, a table places its notes
 * and grows with them, and a line whose element is gone gets a free end. The
 * server cannot tell such a move from a drag, so it lets a locked element be
 * moved as a whole and brought forward or back, and the web app stops drags.
 */
final class LockCheck {

    /** How far two coordinates may lie apart and still count as moved by as much, for the rounding of browsers. */
    private static final double SAME = 0.001;

    private LockCheck() {
    }

    /** Whether the element is locked as it is stored. */
    static boolean locked(Element element) {
        return element.data().path("locked").asBoolean(false);
    }

    /**
     * Whether a change may be made to an element that is locked as stored: its
     * unlocking, with nothing else changed, or a change that keeps it locked
     * and only moves it as a whole, changes its place in the order, or what
     * follows from other elements.
     */
    static boolean allowed(Element stored, Incoming incoming) {
        if (!stored.type().equals(incoming.type())) {
            return false;
        }
        ObjectNode before = normalised(stored);
        if (before == null) {
            // Stored by an older version and no longer valid: nothing to compare with, so not judged.
            return true;
        }
        ObjectNode after = incoming.data().deepCopy();
        before.remove("locked");
        boolean staysLocked = after.remove("locked") != null;
        if (!staysLocked) {
            return same(before, after) && same(stored.z(), incoming.z());
        }
        return onlyPlaced(stored.type(), before, after);
    }

    /** The stored data as a browser would send it today, or null if it is not valid anymore. */
    private static ObjectNode normalised(Element stored) {
        ObjectNode element = JsonNodeFactory.instance.objectNode()
            .put("id", stored.id().toString())
            .put("type", stored.type())
            .put("z", stored.z());
        element.set("data", stored.data());
        try {
            return ElementCheck.check(element).data().deepCopy();
        }
        catch (Refused ex) {
            return null;
        }
    }

    /** Whether the data differs only in where the element lies, which the caller's change may set. */
    private static boolean onlyPlaced(String type, ObjectNode before, ObjectNode after) {
        Shift shift = new Shift();
        switch (type) {
            case "pen" -> {
                if (!shift.points(before.remove("points"), after.remove("points"))) {
                    return false;
                }
            }
            case "line" -> {
                if (!lineEnd(shift, before.remove("from"), after.remove("from"))
                        || !lineEnd(shift, before.remove("to"), after.remove("to"))) {
                    return false;
                }
            }
            default -> {
                if (!shift.point(before.remove("x"), before.remove("y"), after.remove("x"), after.remove("y"))) {
                    return false;
                }
            }
        }
        switch (type) {
            // A note goes into a cell of a table, from one to another and out again; the cell is placing.
            case "note" -> {
                before.remove("cell");
                after.remove("cell");
                before.remove("dated");
                after.remove("dated");
            }
            // A table and a timeline grow and shrink with the notes in them.
            case "table", "timeline" -> {
                before.remove("w");
                before.remove("h");
                after.remove("w");
                after.remove("h");
            }
            // A new topic below a folded one unfolds it.
            case "topic" -> {
                if (before.path("folded").asBoolean(false) && !after.path("folded").asBoolean(false)) {
                    before.put("folded", false);
                }
            }
            default -> {
            }
        }
        return same(before, after);
    }

    /**
     * An end of a line: one that stays attached to the same element takes its
     * place from that element; one whose element went becomes free where it is
     * drawn; a free end moves with the rest of the line.
     */
    private static boolean lineEnd(Shift shift, JsonNode before, JsonNode after) {
        if (before == null || after == null) {
            return before == after;
        }
        JsonNode element = before.get("element");
        if (element != null) {
            if (after.get("element") == null) {
                return true;
            }
            return element.equals(after.get("element")) && same(before.get("side"), after.get("side"));
        }
        return after.get("element") == null && shift.point(before.get("x"), before.get("y"), after.get("x"),
                after.get("y"));
    }

    /** One move by the same distance for every point of an element. */
    private static final class Shift {

        private Double dx;

        private Double dy;

        boolean point(JsonNode x0, JsonNode y0, JsonNode x1, JsonNode y1) {
            if (x0 == null || y0 == null || x1 == null || y1 == null) {
                return x0 == x1 && y0 == y1;
            }
            return by(x1.asDouble() - x0.asDouble(), y1.asDouble() - y0.asDouble());
        }

        boolean points(JsonNode before, JsonNode after) {
            if (!(before instanceof ArrayNode from) || !(after instanceof ArrayNode to) || from.size() != to.size()) {
                return false;
            }
            for (int i = 0; i + 1 < from.size(); i += 2) {
                if (!point(from.get(i), from.get(i + 1), to.get(i), to.get(i + 1))) {
                    return false;
                }
            }
            return true;
        }

        private boolean by(double x, double y) {
            if (this.dx == null) {
                this.dx = x;
                this.dy = y;
                return true;
            }
            return same(this.dx, x) && same(this.dy, y);
        }
    }

    private static boolean same(double a, double b) {
        return Math.abs(a - b) <= SAME;
    }

    /** Equal JSON, numbers by their value, so that 1 and 1.0 are the same. */
    static boolean same(JsonNode a, JsonNode b) {
        if (a == null || b == null) {
            return a == b;
        }
        if (a.isNumber() && b.isNumber()) {
            return same(a.asDouble(), b.asDouble());
        }
        if (a.isObject() && b.isObject()) {
            if (a.size() != b.size()) {
                return false;
            }
            Iterator<Map.Entry<String, JsonNode>> fields = a.properties().iterator();
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> field = fields.next();
                if (!same(field.getValue(), b.get(field.getKey()))) {
                    return false;
                }
            }
            return true;
        }
        if (a.isArray() && b.isArray()) {
            if (a.size() != b.size()) {
                return false;
            }
            for (int i = 0; i < a.size(); i++) {
                if (!same(a.get(i), b.get(i))) {
                    return false;
                }
            }
            return true;
        }
        return a.equals(b);
    }
}
