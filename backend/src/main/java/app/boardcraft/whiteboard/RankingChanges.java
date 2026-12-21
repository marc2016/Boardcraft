package app.boardcraft.whiteboard;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Applies one change to a ranking (#391) as it is stored. The shared list
 * changes one entry at a time ({@code add}, {@code text}, {@code remove},
 * {@code move}), as a to-do list does, so that moves of different entries by
 * different people all take effect. Own orders change one person at a time
 * ({@code rank}, {@code unrank}) under a key the caller computes, as the
 * sliders of a mood meter do; {@code clear} takes all of them back.
 */
final class RankingChanges {

    private RankingChanges() {
    }

    /** Whether an op only sorts, which a locked ranking still allows. */
    static boolean sorts(JsonNode op) {
        String kind = op == null ? "" : op.path("op").asString("");
        return kind.equals("move") || kind.equals("rank") || kind.equals("unrank");
    }

    /** Whether an op changes an own order, which an anonymous ranking records without a person. */
    static boolean ownOrder(JsonNode op) {
        String kind = op == null ? "" : op.path("op").asString("");
        return kind.equals("rank") || kind.equals("unrank");
    }

    /**
     * @param data the ranking as it is stored
     * @param op the change
     * @param key the key of the sender's own order
     * @param name the sender's name, kept on a named ranking
     * @return the ranking after the change, or null when it changes nothing
     * @throws Refused with {@code invalid_ranking} for a change that is not one,
     *     {@code invalid_element} when the ranking would break its limits
     */
    static ObjectNode apply(ObjectNode data, JsonNode op, String key, String name) {
        if (op == null || !op.isObject() || op.get("op") == null || !op.get("op").isString()) {
            throw invalid();
        }
        List<ObjectNode> entries = new ArrayList<>();
        data.path("entries").forEach((entry) -> entries.add((ObjectNode) entry.deepCopy()));
        List<ObjectNode> ranks = new ArrayList<>();
        data.path("ranks").forEach((rank) -> ranks.add((ObjectNode) rank.deepCopy()));
        boolean changed = switch (op.get("op").stringValue()) {
            case "add" -> add(entries, op);
            case "text" -> text(entries, op);
            case "remove" -> remove(entries, op);
            case "move" -> move(entries, op);
            case "rank" -> rank(ranks, op, key, data.path("named").asBoolean(false) ? name : null);
            case "unrank" -> ranks.removeIf((rank) -> rank.path("key").asString("").equals(key));
            case "clear" -> {
                boolean any = !ranks.isEmpty();
                ranks.clear();
                yield any;
            }
            default -> throw invalid();
        };
        if (!changed) {
            return null;
        }
        ObjectNode result = data.deepCopy();
        ArrayNode list = result.putArray("entries");
        entries.forEach(list::add);
        ArrayNode orders = result.putArray("ranks");
        ranks.forEach(orders::add);
        // The whole ranking is checked again, so that a change can never break its limits.
        ObjectNode clean = ElementCheck.ranking(result);
        // What every element may carry, such as its lock or its group, was checked when it was stored, and stays.
        data.properties().forEach((field) -> {
            if (!clean.has(field.getKey())) {
                clean.set(field.getKey(), field.getValue().deepCopy());
            }
        });
        return clean.equals(data) ? null : clean;
    }

    /** A new entry after the one named, or first for none. An id that is there already, or a full ranking, changes nothing. */
    private static boolean add(List<ObjectNode> entries, JsonNode op) {
        ObjectNode entry;
        try {
            entry = ElementCheck.rankingEntry(op.get("entry"));
        }
        catch (Refused ex) {
            throw invalid();
        }
        if (indexOf(entries, entry.get("id").stringValue()) >= 0) {
            return false;
        }
        if (entries.size() >= ElementCheck.MAX_RANKING_ENTRIES) {
            return false;
        }
        entries.add(placeAfter(entries, op), entry);
        return true;
    }

    private static boolean text(List<ObjectNode> entries, JsonNode op) {
        int index = indexOf(entries, entryId(op));
        String text;
        try {
            text = ElementCheck.rankingText(op.get("text"));
        }
        catch (Refused ex) {
            throw invalid();
        }
        if (index < 0 || entries.get(index).get("text").stringValue().equals(text)) {
            return false;
        }
        entries.get(index).put("text", text);
        return true;
    }

    private static boolean remove(List<ObjectNode> entries, JsonNode op) {
        int index = indexOf(entries, entryId(op));
        if (index < 0) {
            return false;
        }
        entries.remove(index);
        return true;
    }

    private static boolean move(List<ObjectNode> entries, JsonNode op) {
        String id = entryId(op);
        int index = indexOf(entries, id);
        if (index < 0) {
            return false;
        }
        ObjectNode entry = entries.remove(index);
        int to = placeAfter(entries, op);
        entries.add(to, entry);
        return to != index;
    }

    /** Sets the sender's own order, in place of the one they had. */
    private static boolean rank(List<ObjectNode> ranks, JsonNode op, String key, String name) {
        ArrayNode order;
        try {
            order = ElementCheck.rankingOrder(op.get("order"), null);
        }
        catch (Refused ex) {
            throw invalid();
        }
        ObjectNode rank = tools.jackson.databind.node.JsonNodeFactory.instance.objectNode().put("key", key);
        rank.set("order", order);
        if (name != null && !name.isBlank()) {
            String line = name.replaceAll("[\\r\\n]+", " ").strip();
            rank.put("name", line.length() > ElementCheck.MAX_DOT_NAME ? line.substring(0, ElementCheck.MAX_DOT_NAME)
                    : line);
        }
        for (int i = 0; i < ranks.size(); i++) {
            if (ranks.get(i).path("key").asString("").equals(key)) {
                ranks.set(i, rank);
                return true;
            }
        }
        if (ranks.size() >= ElementCheck.MAX_RANKING_RANKS) {
            throw new Refused("too_many_votes");
        }
        ranks.add(rank);
        return true;
    }

    /** Where an entry goes that is to follow {@code after}: first for null, at the end when that entry is gone. */
    private static int placeAfter(List<ObjectNode> entries, JsonNode op) {
        JsonNode after = op.get("after");
        if (after == null || after.isNull()) {
            return 0;
        }
        if (!after.isString()) {
            throw invalid();
        }
        int index = indexOf(entries, checkedId(after.stringValue()));
        return index < 0 ? entries.size() : index + 1;
    }

    private static String entryId(JsonNode op) {
        JsonNode entry = op.get("entry");
        if (entry == null || !entry.isString()) {
            throw invalid();
        }
        return checkedId(entry.stringValue());
    }

    private static String checkedId(String id) {
        try {
            return UUID.fromString(id).toString();
        }
        catch (IllegalArgumentException ex) {
            throw invalid();
        }
    }

    private static int indexOf(List<ObjectNode> entries, String id) {
        for (int i = 0; i < entries.size(); i++) {
            if (entries.get(i).get("id").stringValue().equals(id)) {
                return i;
            }
        }
        return -1;
    }

    private static Refused invalid() {
        return new Refused("invalid_ranking");
    }
}
