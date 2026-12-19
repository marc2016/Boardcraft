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

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.MindMapLayout;
import app.boardcraft.whiteboard.MindMapLayout.Node;
import app.boardcraft.whiteboard.MindMapLayout.Topic;

/**
 * Copies of elements as "Duplicate" makes them in the app
 * ({@code duplicateSelection} in the frontend): unlocked, with the ink of a
 * note, the branch of a topic and the notes of a table, lines between copied
 * elements joined to the copies, and groups as groups of their own.
 */
final class ElementCopies {

    /**
     * One copy.
     * @param original the element it was copied from
     * @param sibling for a topic that hangs beside its original: the centre of the map, which has to be laid out
     */
    record Copy(UUID id, UUID original, String type, ObjectNode data, UUID sibling) {
    }

    private ElementCopies() {
    }

    /**
     * The elements a copy of {@code ids} takes along, from the lowest to the highest: the named ones, the notes
     * of named tables, the branches of named topics, and the ink on all those notes.
     */
    static List<Element> originals(List<Element> everything, Set<UUID> ids) {
        Set<UUID> wanted = new HashSet<>(ids);
        Map<UUID, Element> byId = new HashMap<>();
        everything.forEach((element) -> byId.put(element.id(), element));
        Map<UUID, Node> forest = forestOf(everything);
        for (UUID id : ids) {
            Element element = byId.get(id);
            if (element != null && element.type().equals("topic") && forest.containsKey(id)) {
                wanted.addAll(MindMapLayout.branchOf(forest, id));
            }
        }
        for (Element element : everything) {
            if (element.type().equals("note") && wanted.contains(id(element.data().path("cell").path("table")))) {
                wanted.add(element.id());
            }
        }
        for (Element element : everything) {
            if (element.type().equals("pen") && wanted.contains(id(element.data().get("note")))) {
                wanted.add(element.id());
            }
        }
        return everything.stream()
            .filter((element) -> wanted.contains(element.id()))
            .sorted(Comparator.comparingDouble(Element::z))
            .toList();
    }

    /**
     * Copy number {@code number} of {@code copies} of the originals, moved by {@code dx}, {@code dy}.
     * @param originals what {@link #originals} gave
     */
    static List<Copy> of(List<Element> originals, List<Element> everything, int number, int copies, double dx,
            double dy) {
        Map<UUID, UUID> ids = new LinkedHashMap<>();
        originals.forEach((element) -> ids.put(element.id(), UUID.randomUUID()));
        Map<UUID, Node> forest = forestOf(everything);
        Map<String, String> groups = new HashMap<>();
        List<Copy> made = new ArrayList<>();
        for (Element original : originals) {
            ObjectNode data = original.data().deepCopy();
            data.remove("locked");
            UUID sibling = null;
            switch (original.type()) {
                case "line" -> {
                    end(data.get("from"), ids, dx, dy);
                    end(data.get("to"), ids, dx, dy);
                }
                case "pen" -> {
                    ArrayNode points = data.putArray("points");
                    JsonNode old = original.data().path("points");
                    for (int i = 0; i < old.size(); i++) {
                        points.add(old.get(i).asDouble() + (i % 2 == 0 ? dx : dy));
                    }
                    UUID note = id(data.get("note"));
                    if (note != null && ids.containsKey(note)) {
                        data.put("note", ids.get(note).toString());
                    }
                }
                default -> {
                    if (data.has("x") && data.has("y")) {
                        data.put("x", data.get("x").asDouble() + dx).put("y", data.get("y").asDouble() + dy);
                    }
                }
            }
            if (original.type().equals("note") && data.has("cell")) {
                // A note leaves its cell unless its table is copied with it.
                UUID table = ids.get(id(data.path("cell").path("table")));
                if (table == null) {
                    data.remove("cell");
                }
                else {
                    ((ObjectNode) data.get("cell")).put("table", table.toString());
                }
            }
            if (original.type().equals("topic")) {
                Node node = forest.get(original.id());
                UUID parent = node != null ? node.parent() : null;
                if (parent != null && ids.containsKey(parent)) {
                    data.put("parent", ids.get(parent).toString());
                }
                else if (parent != null) {
                    // The next sibling of its original, placed by the layout.
                    data.put("x", original.data().path("x").asDouble()).put("y", original.data().path("y").asDouble());
                    data.put("parent", parent.toString());
                    data.put("order", orderAfter(forest, node, number, copies));
                    sibling = node.centre();
                }
            }
            String group = data.path("group").asString("");
            if (!group.isEmpty()) {
                data.put("group", groups.computeIfAbsent(group, (old) -> UUID.randomUUID().toString()));
            }
            made.add(new Copy(ids.get(original.id()), original.id(), original.type(), data, sibling));
        }
        return made;
    }

    /** An order between a topic and its next sibling, for one of several copies. */
    private static double orderAfter(Map<UUID, Node> forest, Node node, int number, int copies) {
        double own = node.topic().order();
        double next = Double.NaN;
        for (UUID other : forest.get(node.parent()).children()) {
            Node sibling = forest.get(other);
            boolean sameSide = node.depth() != 1 || MindMapLayout.sideOf(sibling.topic().side())
                .equals(MindMapLayout.sideOf(node.topic().side()));
            if (sameSide && sibling.topic().order() > own
                    && (Double.isNaN(next) || sibling.topic().order() < next)) {
                next = sibling.topic().order();
            }
        }
        return Double.isNaN(next) ? own + number : own + (next - own) * number / (copies + 1);
    }

    private static void end(JsonNode end, Map<UUID, UUID> ids, double dx, double dy) {
        if (!(end instanceof ObjectNode object)) {
            return;
        }
        UUID element = id(object.get("element"));
        if (element != null && !ids.containsKey(element)) {
            // Still at the element it points to.
            return;
        }
        if (element != null) {
            object.put("element", ids.get(element).toString());
        }
        if (object.has("x") && object.has("y")) {
            object.put("x", object.get("x").asDouble() + dx).put("y", object.get("y").asDouble() + dy);
        }
    }

    static Map<UUID, Node> forestOf(List<Element> everything) {
        List<Topic> topics = new ArrayList<>();
        for (Element element : everything) {
            if (element.type().equals("topic")) {
                topics.add(topic(element.id(), element.data()));
            }
        }
        return MindMapLayout.forestOf(topics);
    }

    static Topic topic(UUID id, JsonNode data) {
        return new Topic(id, id(data.get("parent")), data.path("side").asString("right"), data.path("order").asDouble(),
                data.path("folded").asBoolean(false), data.path("x").asDouble(), data.path("y").asDouble(),
                data.path("w").asDouble(), data.path("h").asDouble());
    }

    private static UUID id(JsonNode node) {
        try {
            return node != null && node.isString() ? UUID.fromString(node.asString()) : null;
        }
        catch (IllegalArgumentException ex) {
            return null;
        }
    }

}
