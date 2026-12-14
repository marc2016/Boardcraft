package app.boardcraft.whiteboard;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Applies one change of one entry to a to-do list as it is stored. Changes of
 * different entries therefore never overwrite each other, whoever sends them
 * at the same time. A change of an entry that is not there any more changes
 * nothing.
 */
final class TodoChanges {

    private TodoChanges() {
    }

    /**
     * @param data the list as it is stored
     * @param op the change: {@code {op: add|text|done|remove|move, ...}}
     * @return the list after the change, or null when the change changes nothing
     * @throws Refused with {@code invalid_todo} for a change that is not one, and
     *     {@code invalid_element} when the list would break its limits
     */
    static ObjectNode apply(ObjectNode data, JsonNode op) {
        if (op == null || !op.isObject() || op.get("op") == null || !op.get("op").isString()) {
            throw invalid();
        }
        List<ObjectNode> entries = new ArrayList<>();
        data.get("entries").forEach((entry) -> entries.add((ObjectNode) entry.deepCopy()));
        boolean changed = switch (op.get("op").stringValue()) {
            case "add" -> add(entries, op);
            case "text" -> text(entries, op);
            case "done" -> done(entries, op);
            case "remove" -> remove(entries, op);
            case "move" -> move(entries, op);
            default -> throw invalid();
        };
        if (!changed) {
            return null;
        }
        ObjectNode result = data.deepCopy();
        ArrayNode list = result.putArray("entries");
        entries.forEach(list::add);
        // The whole list is checked again, so that a change can never break its limits.
        ObjectNode clean = ElementCheck.todo(result);
        // What every element may carry, such as its lock or its group, was checked when it was stored, and stays.
        data.properties().forEach((field) -> {
            if (!clean.has(field.getKey())) {
                clean.set(field.getKey(), field.getValue().deepCopy());
            }
        });
        return clean;
    }

    /** A new entry after the one named, or first for none. An id that is there already changes nothing: a retry. */
    private static boolean add(List<ObjectNode> entries, JsonNode op) {
        ObjectNode entry;
        try {
            entry = ElementCheck.todoEntry(op.get("entry"));
        }
        catch (Refused ex) {
            throw invalid();
        }
        if (indexOf(entries, entry.get("id").stringValue()) >= 0) {
            return false;
        }
        entries.add(placeAfter(entries, op), entry);
        return true;
    }

    private static boolean text(List<ObjectNode> entries, JsonNode op) {
        int index = indexOf(entries, entryId(op));
        String text;
        try {
            text = ElementCheck.todoText(op.get("text"));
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

    private static boolean done(List<ObjectNode> entries, JsonNode op) {
        int index = indexOf(entries, entryId(op));
        JsonNode done = op.get("done");
        if (done == null || !done.isBoolean()) {
            throw invalid();
        }
        if (index < 0 || entries.get(index).get("done").booleanValue() == done.booleanValue()) {
            return false;
        }
        entries.get(index).put("done", done.booleanValue());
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

    /**
     * Where an entry goes that is to follow {@code after}: first for null, at the
     * end when that entry is gone.
     */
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
        return new Refused("invalid_todo");
    }
}
