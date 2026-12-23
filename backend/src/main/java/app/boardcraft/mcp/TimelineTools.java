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
import app.boardcraft.whiteboard.Element;
import app.boardcraft.whiteboard.ElementCheck.Incoming;
import app.boardcraft.whiteboard.NoteFit;
import app.boardcraft.whiteboard.TimelineLayout;

/**
 * Timelines for assistants (#402): creating one with its milestones, phases
 * and notes at dates, changing them, and putting notes on a date. The server
 * lays the timeline out as the web app does ({@link TimelineLayout}), so that
 * the notes sit at their dates and the timeline fits them.
 */
@Component
class TimelineTools {

    static final int MOST_MILESTONES = 100;

    static final int MOST_PHASES = 50;

    static final int TITLE = 80;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardTools tools;

    private final BoardElements elements;

    private final InstanceSettings instance;

    TimelineTools(BoardTools tools, BoardElements elements, InstanceSettings instance) {
        this.tools = tools;
        this.elements = elements;
        this.instance = instance;
    }

    ObjectNode createTimeline(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        ObjectNode timeline = JSON.createObjectNode();
        timeline.put("x", 0).put("y", 0).put("w", 0).put("h", 0);
        range(timeline, args.get("start"), args.get("end"), args.get("scale"));
        timeline.put("color", BoardTools.text(args.get("color"), 20, "blue"));
        timeline.putArray("milestones");
        timeline.putArray("phases");
        addMilestones(timeline, args.get("milestones"));
        addPhases(timeline, args.get("phases"));
        UUID timelineId = UUID.randomUUID();
        Map<UUID, ObjectNode> notes = new LinkedHashMap<>();
        int noteSize = this.instance.noteSize();
        JsonNode specs = args.path("notes");
        if (specs.size() > 200) {
            throw new ToolError("At most 200 notes per call.");
        }
        for (int i = 0; i < specs.size(); i++) {
            JsonNode spec = specs.get(i);
            ObjectNode note = newNote(spec, noteSize);
            note.putObject("dated").put("timeline", timelineId.toString()).put("date", dateIn(timeline, spec, i));
            notes.put(UUID.randomUUID(), note);
        }
        // Laid out at 0, 0 first, to learn how much room it takes.
        TimelineLayout.Layout size = TimelineLayout.layout(timeline, notesOf(notes));
        double[] corner = args.hasNonNull("x") && args.hasNonNull("y")
                ? new double[] { args.get("x").asDouble(), args.get("y").asDouble() }
                : new BoardTools.Placer(existing).next(size.w(), size.h());
        timeline.put("x", corner[0]).put("y", corner[1]);
        TimelineLayout.Layout layout = TimelineLayout.layout(timeline, notesOf(notes));
        timeline.put("w", layout.w()).put("h", layout.h());
        double z = existing.stream().mapToDouble(Element::z).max().orElse(0) + 1;
        List<Incoming> incoming = new ArrayList<>();
        incoming.add(BoardTools.checked(timelineId, "timeline", z, timeline, 0));
        for (Map.Entry<UUID, ObjectNode> note : notes.entrySet()) {
            double[] at = layout.notes().get(note.getKey());
            note.getValue().put("x", at[0]).put("y", at[1]);
            z += 1;
            incoming.add(BoardTools.checked(note.getKey(), "note", z, note.getValue(), incoming.size()));
        }
        ObjectNode result = BoardTools.changedResult("created", this.tools.apply(bearer, board, incoming, List.of()));
        return result.put("timeline", timelineId.toString());
    }

    ObjectNode changeTimeline(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        Element stored = timeline(BoardTools.index(existing), args.get("timeline"));
        BoardTools.unlocked(stored);
        ObjectNode timeline = stored.data().deepCopy();
        if (args.hasNonNull("start") || args.hasNonNull("end") || args.hasNonNull("scale")) {
            JsonNode start = args.hasNonNull("start") ? args.get("start") : timeline.get("start");
            JsonNode end = args.hasNonNull("end") ? args.get("end") : timeline.get("end");
            JsonNode scale = args.get("scale");
            if (scale == null || scale.isNull()) {
                // The scale stays while it shows the new span; otherwise the finest that does.
                Long first = TimelineLayout.dayOf(start.asString(""));
                Long last = TimelineLayout.dayOf(end.asString(""));
                String now = timeline.path("scale").asString("month");
                boolean fits = first != null && last != null
                        && TimelineLayout.MAX_SPAN.getOrDefault(now, 0) >= last - first + 1;
                scale = fits ? timeline.get("scale") : null;
            }
            range(timeline, start, end, scale);
        }
        if (args.hasNonNull("color")) {
            timeline.put("color", BoardTools.text(args.get("color"), 20, "blue"));
        }
        Set<String> gone = new HashSet<>();
        args.path("remove").forEach((id) -> gone.add(id.asString("")));
        for (String kind : List.of("milestones", "phases")) {
            ArrayNode parts = (ArrayNode) timeline.get(kind);
            for (int i = parts.size() - 1; i >= 0; i--) {
                if (gone.remove(parts.get(i).path("id").asString(""))) {
                    parts.remove(i);
                }
            }
        }
        if (!gone.isEmpty()) {
            throw new ToolError("The timeline has no milestone or phase %s. Read it for their ids."
                .formatted(gone.iterator().next()));
        }
        for (JsonNode change : args.path("change")) {
            ObjectNode part = part(timeline, change.path("id").asString(""));
            if (change.has("title")) {
                part.put("title", title(change.get("title")));
            }
            for (String field : List.of("date", "from", "to")) {
                if (change.hasNonNull(field) && part.has(field)) {
                    part.put(field, date(change.get(field), field));
                }
            }
            if (change.hasNonNull("lane") && part.has("lane")) {
                part.put("lane", lane(change.get("lane")));
            }
            if (part.has("from") && TimelineLayout.dayOf(part.path("to").asString())
                    < TimelineLayout.dayOf(part.path("from").asString())) {
                throw new ToolError("Phase %s would end before it starts.".formatted(part.path("id").asString()));
            }
        }
        addMilestones(timeline, args.get("addMilestones"));
        addPhases(timeline, args.get("addPhases"));
        return BoardTools.changedResult("changed", relayout(bearer, board, existing, stored, timeline, Map.of()));
    }

    ObjectNode putOnTimeline(Bearer bearer, JsonNode args) {
        Board board = this.tools.board(bearer, args, Role.EDITOR);
        List<Element> existing = this.elements.of(board.id());
        Map<UUID, Element> byId = BoardTools.index(existing);
        Element stored = timeline(byId, args.get("timeline"));
        BoardTools.unlocked(stored);
        JsonNode list = BoardTools.list(args.get("notes"));
        int noteSize = this.instance.noteSize();
        Map<UUID, ObjectNode> changed = new LinkedHashMap<>();
        List<UUID> made = new ArrayList<>();
        for (int i = 0; i < list.size(); i++) {
            JsonNode spec = list.get(i);
            ObjectNode data;
            UUID id;
            if (spec.hasNonNull("id")) {
                Element note = BoardTools.existing(byId, spec.get("id"), i);
                if (!note.type().equals("note")) {
                    throw new ToolError("Element %s is a %s; only sticky notes are put on a timeline."
                        .formatted(note.id(), note.type()));
                }
                BoardTools.unlocked(note);
                id = note.id();
                data = note.data().deepCopy();
            }
            else {
                id = UUID.randomUUID();
                data = newNote(spec, noteSize);
                made.add(id);
            }
            if (spec.path("off").asBoolean(false)) {
                data.remove("dated");
            }
            else {
                data.putObject("dated").put("timeline", stored.id().toString()).put("date",
                        dateIn(stored.data(), spec, i));
                // A note on a timeline stands alone and upright: out of a table, a group or a stack.
                data.remove("cell");
                data.remove("group");
                data.remove("stacked");
                data.remove("rotation");
            }
            changed.put(id, data);
        }
        List<Element> written = relayout(bearer, board, existing, stored, stored.data().deepCopy(), changed, made);
        return BoardTools.changedResult("put",
                written.stream().filter((element) -> changed.containsKey(element.id())).toList());
    }

    private List<Element> relayout(Bearer bearer, Board board, List<Element> existing, Element stored,
            ObjectNode timeline, Map<UUID, ObjectNode> changed) {
        return relayout(bearer, board, existing, stored, timeline, changed, List.of());
    }

    /**
     * Stores the timeline as it is now with the notes that changed, every note
     * on it at the place its date gives it and above the timeline, and the
     * timeline at the size that fits them.
     */
    private List<Element> relayout(Bearer bearer, Board board, List<Element> existing, Element stored,
            ObjectNode timeline, Map<UUID, ObjectNode> changed, List<UUID> made) {
        String own = stored.id().toString();
        Map<UUID, ObjectNode> notes = new LinkedHashMap<>();
        Map<UUID, Element> was = new HashMap<>();
        for (Element element : existing) {
            if (!element.type().equals("note")) {
                continue;
            }
            was.put(element.id(), element);
            ObjectNode data = changed.getOrDefault(element.id(), element.data());
            if (own.equals(data.path("dated").path("timeline").asString(""))) {
                notes.put(element.id(), data.deepCopy());
            }
        }
        for (UUID id : made) {
            notes.put(id, changed.get(id));
        }
        TimelineLayout.Layout layout = TimelineLayout.layout(timeline, notesOf(notes));
        List<Incoming> incoming = new ArrayList<>();
        ObjectNode sized = timeline.deepCopy();
        sized.put("w", layout.w()).put("h", layout.h());
        if (!sized.equals(stored.data())) {
            incoming.add(BoardTools.checked(stored.id(), "timeline", stored.z(), sized, 0));
        }
        double top = existing.stream().mapToDouble(Element::z).max().orElse(0);
        Set<UUID> written = new HashSet<>();
        for (Map.Entry<UUID, ObjectNode> note : notes.entrySet()) {
            double[] at = layout.notes().get(note.getKey());
            if (at != null) {
                note.getValue().put("x", at[0]).put("y", at[1]);
            }
            Element before = was.get(note.getKey());
            // The notes of a timeline lie above it.
            double z = before == null || before.z() <= stored.z() ? ++top : before.z();
            if (before == null || !note.getValue().equals(before.data()) || z != before.z()) {
                incoming.add(BoardTools.checked(note.getKey(), "note", z, note.getValue(), incoming.size()));
                written.add(note.getKey());
            }
        }
        // Notes taken off the timeline are stored as the free notes they are now.
        changed.forEach((id, data) -> {
            if (!written.contains(id) && !notes.containsKey(id)) {
                Element before = was.get(id);
                incoming.add(BoardTools.checked(id, "note", before.z(), data, incoming.size()));
            }
        });
        if (incoming.isEmpty()) {
            return List.of();
        }
        return this.tools.apply(bearer, board, incoming, List.of());
    }

    /**
     * Sets start, end and scale. Without a scale, the finest that shows the
     * whole span; a scale too fine for the span is refused with the one that fits.
     */
    private static void range(ObjectNode timeline, JsonNode startNode, JsonNode endNode, JsonNode scaleNode) {
        String start = date(startNode, "start");
        String end = date(endNode, "end");
        long span = TimelineLayout.dayOf(end) - TimelineLayout.dayOf(start) + 1;
        if (span < 1) {
            throw new ToolError("The end of a timeline is not before its start.");
        }
        if (span > TimelineLayout.MAX_SPAN.get("quarter")) {
            throw new ToolError("A timeline spans at most ten years.");
        }
        String fits = TimelineLayout.SCALES.stream()
            .filter((one) -> TimelineLayout.MAX_SPAN.get(one) >= span)
            .findFirst()
            .orElseThrow();
        String scale = scaleNode == null || scaleNode.isNull() ? fits : scaleNode.asString("");
        if (!TimelineLayout.SCALES.contains(scale)) {
            throw new ToolError("scale is day, week, month or quarter.");
        }
        if (TimelineLayout.MAX_SPAN.get(scale) < span) {
            throw new ToolError(("A timeline by %s shows at most %d days; %d days need the scale %s or coarser.")
                .formatted(scale, TimelineLayout.MAX_SPAN.get(scale), span, fits));
        }
        timeline.put("start", start).put("end", end).put("scale", scale);
    }

    private static void addMilestones(ObjectNode timeline, JsonNode specs) {
        ArrayNode milestones = (ArrayNode) timeline.get("milestones");
        if (specs == null || specs.isNull()) {
            return;
        }
        for (JsonNode spec : specs) {
            if (milestones.size() >= MOST_MILESTONES) {
                throw new ToolError("A timeline holds at most %d milestones.".formatted(MOST_MILESTONES));
            }
            milestones.addObject()
                .put("id", UUID.randomUUID().toString())
                .put("title", title(spec.get("title")))
                .put("date", date(spec.get("date"), "date"));
        }
    }

    /** Phases in the lanes given, or each in the first lane where it overlaps no other phase. */
    private static void addPhases(ObjectNode timeline, JsonNode specs) {
        ArrayNode phases = (ArrayNode) timeline.get("phases");
        if (specs == null || specs.isNull()) {
            return;
        }
        for (JsonNode spec : specs) {
            if (phases.size() >= MOST_PHASES) {
                throw new ToolError("A timeline holds at most %d phases.".formatted(MOST_PHASES));
            }
            String from = date(spec.get("from"), "from");
            String to = date(spec.get("to"), "to");
            long first = TimelineLayout.dayOf(from);
            long last = TimelineLayout.dayOf(to);
            if (last < first) {
                throw new ToolError("The phase \"%s\" ends before it starts.".formatted(title(spec.get("title"))));
            }
            int lane;
            if (spec.hasNonNull("lane")) {
                lane = lane(spec.get("lane"));
            }
            else {
                lane = 0;
                while (lane < TimelineLayout.LANES - 1 && overlapsIn(phases, lane, first, last)) {
                    lane++;
                }
            }
            phases.addObject()
                .put("id", UUID.randomUUID().toString())
                .put("title", title(spec.get("title")))
                .put("from", from)
                .put("to", to)
                .put("lane", lane);
        }
    }

    private static boolean overlapsIn(ArrayNode phases, int lane, long first, long last) {
        for (JsonNode phase : phases) {
            if (phase.path("lane").asInt() == lane && TimelineLayout.dayOf(phase.path("from").asString()) <= last
                    && TimelineLayout.dayOf(phase.path("to").asString()) >= first) {
                return true;
            }
        }
        return false;
    }

    private static int lane(JsonNode node) {
        int lane = node.asInt(-1);
        if (lane < 0 || lane >= TimelineLayout.LANES) {
            throw new ToolError("lane is 0 (right below the axis) to %d.".formatted(TimelineLayout.LANES - 1));
        }
        return lane;
    }

    private static ObjectNode part(ObjectNode timeline, String id) {
        for (String kind : List.of("milestones", "phases")) {
            for (JsonNode part : timeline.get(kind)) {
                if (part.path("id").asString("").equals(id)) {
                    return (ObjectNode) part;
                }
            }
        }
        throw new ToolError("The timeline has no milestone or phase %s. Read it for their ids.".formatted(id));
    }

    private static String title(JsonNode node) {
        String text = BoardTools.text(node, 1_000, "").replaceAll("\\s+", " ").strip();
        return text.substring(0, Math.min(text.length(), TITLE));
    }

    private static String date(JsonNode node, String field) {
        String date = node == null || node.isNull() ? null : node.asString("").strip();
        if (TimelineLayout.dayOf(date) == null) {
            throw new ToolError("%s must be a date written YYYY-MM-DD, not \"%s\".".formatted(field,
                    date == null ? "" : date));
        }
        return date;
    }

    /** The date a note is put at, which lies in the timeline's range. */
    private static String dateIn(JsonNode timeline, JsonNode spec, int index) {
        String date = date(spec.get("date"), "Note %d: date".formatted(index + 1));
        long day = TimelineLayout.dayOf(date);
        if (day < TimelineLayout.dayOf(timeline.path("start").asString())
                || day > TimelineLayout.dayOf(timeline.path("end").asString())) {
            throw new ToolError("Note %d: %s is outside the timeline, which runs from %s to %s.".formatted(index + 1,
                    date, timeline.path("start").asString(), timeline.path("end").asString()));
        }
        return date;
    }

    private static ObjectNode newNote(JsonNode spec, int noteSize) {
        String text = BoardTools.text(spec.get("text"), 10_000, "");
        ObjectNode note = JSON.createObjectNode();
        note.put("x", 0).put("y", 0).put("w", noteSize)
            .put("h", Math.max(noteSize, NoteFit.height(text, noteSize, noteSize)));
        note.put("color", BoardTools.text(spec.get("color"), 20, "yellow")).put("text", text);
        return note;
    }

    private static List<TimelineLayout.Note> notesOf(Map<UUID, ObjectNode> notes) {
        List<TimelineLayout.Note> list = new ArrayList<>();
        notes.forEach((id, data) -> list.add(new TimelineLayout.Note(id, data.path("w").asDouble(),
                data.path("h").asDouble(), data.path("dated").path("date").asString(""))));
        return list;
    }

    private static Element timeline(Map<UUID, Element> byId, JsonNode id) {
        Element timeline = BoardTools.existing(byId, id, 0);
        if (!timeline.type().equals("timeline")) {
            throw new ToolError("Element %s is a %s, not a timeline.".formatted(timeline.id(), timeline.type()));
        }
        return timeline;
    }
}
