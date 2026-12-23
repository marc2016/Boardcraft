package app.boardcraft.whiteboard;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.links.LinkPages;
import app.boardcraft.videos.VideoLinks;

/**
 * Decides whether what a browser sent is an element, and keeps only the fields
 * an element of its type has. Whatever else was sent along is dropped, so that
 * nothing unknown is stored or passed on to other people.
 */
public final class ElementCheck {

    static final int MAX_TEXT = 10_000;

    static final int MAX_POINTS = 5_000;

    static final int MAX_FILE_NAME = 255;

    /** The longest label of a parking lot. */
    static final int MAX_PARKING_LABEL = 80;

    /** The smallest parking lot: room for its label, its count and one row of cursors. */
    static final double MIN_PARKING_WIDTH = 160;

    static final double MIN_PARKING_HEIGHT = 96;

    /** The longest name of a room. */
    static final int MAX_ROOM_NAME = 40;

    /** The smallest room: a frame that groups of people work in. */
    static final double MIN_ROOM_WIDTH = 400;

    static final double MIN_ROOM_HEIGHT = 300;

    /** The longest label of a line. */
    static final int MAX_LINE_LABEL = 200;

    /** The most columns and rows of a table, and the longest name of one. */
    static final int MAX_TABLE_COLUMNS = 20;

    static final int MAX_TABLE_ROWS = 50;

    static final int MAX_TABLE_NAME = 80;

    /** The longest name of an axis or title of a quadrant of a 2×2 matrix. */
    static final int MAX_MATRIX_NAME = 80;

    /** The smallest 2×2 matrix: room for its axes and a note in each quadrant. */
    static final double MIN_MATRIX_WIDTH = 400;

    static final double MIN_MATRIX_HEIGHT = 300;

    /** The longest label of a note inbox. */
    static final int MAX_INBOX_LABEL = 80;

    /** The longest name a guest signs a note with. */
    static final int MAX_GUEST_NAME = 40;

    /** The most entries a to-do list holds. */
    static final int MAX_TODO_ENTRIES = 200;

    /** The longest text of one entry of a to-do list. */
    static final int MAX_TODO_TEXT = 1_000;

    /** The longest title of a to-do list. */
    static final int MAX_TODO_TITLE = 200;

    /** Elements live on a board of this half-width around its origin. */
    private static final double MAX_COORDINATE = 10_000_000;

    private static final double MAX_SIZE = 100_000;

    private static final Set<String> NOTE_COLOURS = Set.of("yellow", "orange", "pink", "purple", "blue", "green");

    private static final Set<String> INK_COLOURS = Set.of("ink", "grey", "red", "orange", "green", "blue", "purple");

    /** The colours of a shape: the seven ink colours and eight more, each a background and an outline. */
    private static final Set<String> SHAPE_COLOURS = Set.of("white", "grey", "ink", "red", "orange", "yellow", "brown",
            "lime", "green", "teal", "cyan", "blue", "purple", "magenta", "pink");

    /** How opaque the background of a shape can be, in percent. */
    private static final Set<Integer> FILL_OPACITIES = Set.of(20, 40, 60, 80, 100);

    /** The opacity of shapes sent without one: those stored before shapes had it, whose pale tint it matches. */
    static final int DEFAULT_FILL_OPACITY = 20;

    private static final Set<String> SHAPES = Set.of("rectangle", "ellipse", "diamond");

    private static final Set<String> TEXT_SIZES = Set.of("s", "m", "l");

    /** The format of the text in a shape: its alignments, font and size. A missing field is the default. */
    private static final Set<String> SHAPE_TEXT_ALIGNS = Set.of("left", "center", "right");

    private static final Set<String> SHAPE_TEXT_VALIGNS = Set.of("top", "middle", "bottom");

    private static final Set<String> SHAPE_TEXT_FONTS = Set.of("sans", "serif", "mono", "hand");

    private static final Set<String> SHAPE_TEXT_SIZES = Set.of("s", "m", "l", "xl");

    /** The flags of the text in a shape; only those that are on are kept. */
    private static final List<String> SHAPE_TEXT_FLAGS = List.of("bold", "italic", "underline", "strike");

    private static final Set<String> SIDES = Set.of("top", "right", "bottom", "left");

    private static final Set<String> ROUTES = Set.of("straight", "elbow", "curved");

    /** What can sit at an end of a line; arrow is the filled triangle lines always had. */
    private static final Set<String> HEAD_KINDS = Set.of("arrow", "open", "circle", "diamond", "bar", "crowfoot");

    private static final Set<String> DASHES = Set.of("solid", "dashed", "dotted");

    private static final Set<String> TIMER_MODES = Set.of("countdown", "stopwatch");

    /** The smallest link card, so that its open button and a line of text fit. */
    static final double MIN_LINK_WIDTH = 120;

    static final double MIN_LINK_HEIGHT = 48;

    /** The longest site icon of a link card, as a data address of a small PNG. */
    static final int MAX_LINK_FAVICON = 8_192;

    private static final Pattern LINK_FAVICON = Pattern.compile("data:image/png;base64,[A-Za-z0-9+/]+={0,2}");

    /** The longest title of a video. */
    static final int MAX_VIDEO_TITLE = 200;

    /** The smallest video, so that its frame and play button stay usable. */
    static final double MIN_VIDEO_WIDTH = 160;

    static final double MIN_VIDEO_HEIGHT = 90;

    /** The narrowest proportions of an uploaded video, width to height; the widest is the inverse. */
    static final double MIN_VIDEO_RATIO = 0.25;

    private static final Set<String> VIDEO_PROVIDERS = Set.of(VideoLinks.YOUTUBE, VideoLinks.VIMEO, VideoLinks.FILE);

    /** The longest label of a timer. */
    static final int MAX_TIMER_LABEL = 80;
    /** Where a main topic of a mind map lies from its centre. */
    private static final Set<String> TOPIC_SIDES = Set.of("left", "right", "up", "down");

    /** The order of a topic among its siblings: any finite number within this range. */
    private static final double MAX_ORDER = 1e15;

    /** The types that can be turned; the angle is in degrees, clockwise. */
    private static final Set<String> ROTATABLE = Set.of("note", "shape", "text", "icon", "emoji", "image");

    private static final JsonNodeFactory NODES = JsonNodeFactory.instance;

    /**
     * An element as a browser wants it to be. {@code restore} brings a deleted
     * element back. {@code copyOf} names the note a new note was duplicated from,
     * whose reactions it gets; it is null for everything else and never stored.
     */
    public record Incoming(UUID id, String type, double z, ObjectNode data, boolean restore, UUID copyOf) {
    }

    private ElementCheck() {
    }

    /** @throws Refused with the code {@code invalid_element} for everything that is not an element */
    public static Incoming check(JsonNode element) {
        if (element == null || !element.isObject()) {
            throw invalid();
        }
        UUID id = id(element.get("id"));
        String type = string(element.get("type"), 20);
        double z = number(element.get("z"), MAX_COORDINATE);
        JsonNode data = element.get("data");
        if (data == null || !data.isObject()) {
            throw invalid();
        }
        ObjectNode clean = switch (type) {
            case "note" -> note(data);
            case "shape" -> shape(data);
            case "text" -> text(data);
            case "pen" -> pen(data);
            case "line" -> line(data);
            case "icon" -> icon(data);
            case "emoji" -> emoji(data);
            case "image" -> image(data);
            case "timer" -> timer(data);
            case "video" -> video(data);
            case "topic" -> topic(data);
            case "parking" -> parking(data);
            case "todo" -> todo(data);
            case "inbox" -> inbox(data);
            case "pad" -> pad(data);
            case "dotpool" -> dotPool(data);
            case "dot" -> dot(data);
            case "mood" -> mood(data);
            case "ranking" -> ranking(data);
            case "poll" -> poll(data);
            case "wheel" -> wheel(data);
            case "table" -> table(data);
            case "timeline" -> timeline(data);
            case "room" -> room(data);
            case "matrix" -> matrix(data);
            case "link" -> link(data);
            default -> throw invalid();
        };
        JsonNode locked = data.get("locked");
        if (locked != null && locked.isBoolean() && locked.booleanValue()) {
            // Every type can be locked; only true is kept, so that an unlocked element carries no field.
            clean.put("locked", true);
        }
        UUID group = optionalId(data.get("group"));
        if (group != null) {
            // Every type can be grouped; the members share the id.
            clean.put("group", group.toString());
            JsonNode stacked = data.get("stacked");
            if (type.equals("note") && stacked != null && stacked.isBoolean() && stacked.booleanValue()) {
                // A note of a stack: the notes of its group lie on one pile.
                clean.put("stacked", true);
            }
        }
        JsonNode rotation = data.get("rotation");
        if (ROTATABLE.contains(type) && rotation != null && rotation.isNumber()
                && Double.isFinite(rotation.doubleValue())) {
            double degrees = rotation.doubleValue() % 360;
            if (degrees < 0) {
                degrees += 360;
            }
            // Upright elements carry no field.
            if (degrees != 0 && degrees < 360) {
                clean.put("rotation", degrees);
            }
        }
        JsonNode restore = element.get("restore");
        UUID copyOf = type.equals("note") ? optionalId(element.get("copyOf")) : null;
        return new Incoming(id, type, z, clean, restore != null && restore.isBoolean() && restore.booleanValue(),
                copyOf);
    }

    /** An id, or null where there is none or it is not one: a copy without its original is a plain new note. */
    private static UUID optionalId(JsonNode node) {
        if (node == null || !node.isString()) {
            return null;
        }
        try {
            return UUID.fromString(node.stringValue());
        }
        catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private static ObjectNode note(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("color", oneOf(data.get("color"), NOTE_COLOURS));
        clean.put("text", string(data.get("text"), MAX_TEXT));
        // The name of the guest who sent the note from a note inbox, if they gave one.
        JsonNode guest = data.get("guest");
        if (guest != null && !guest.isNull()) {
            String name = oneLine(string(guest, MAX_GUEST_NAME));
            if (!name.isEmpty()) {
                clean.put("guest", name);
            }
        }
        ObjectNode cell = cell(data.get("cell"));
        if (cell != null) {
            clean.set("cell", cell);
        }
        else {
            // A note is in a table or on a timeline, never both; the cell wins.
            ObjectNode dated = dated(data.get("dated"));
            if (dated != null) {
                clean.set("dated", dated);
            }
        }
        return clean;
    }

    /**
     * The date on a timeline a note belongs to: the id of the timeline and a
     * day. Null where there is none or it is malformed: the note is then free.
     * Whether the timeline exists is not checked.
     */
    private static ObjectNode dated(JsonNode node) {
        if (node == null || !node.isObject()) {
            return null;
        }
        UUID timeline = optionalId(node.get("timeline"));
        JsonNode date = node.get("date");
        if (timeline == null || date == null || !date.isString() || parseDate(date.stringValue()) == null) {
            return null;
        }
        ObjectNode clean = NODES.objectNode();
        clean.put("timeline", timeline.toString());
        clean.put("date", date.stringValue());
        return clean;
    }

    /** The scales of a timeline. */
    private static final Set<String> TIMELINE_SCALES = Set.of("day", "week", "month", "quarter");

    /** The longest span of a timeline, in days: ten years. */
    static final long MAX_TIMELINE_SPAN = 3_660;

    /** The most milestones and phases of a timeline, the longest title and the lanes of phases. */
    static final int MAX_MILESTONES = 100;

    static final int MAX_PHASES = 50;

    static final int MAX_TIMELINE_TITLE = 80;

    static final int TIMELINE_LANES = 8;

    private static final java.util.regex.Pattern ISO_DATE = java.util.regex.Pattern.compile("\\d{4}-\\d{2}-\\d{2}");

    /** A calendar day written as {@code YYYY-MM-DD}, or null for anything else. */
    private static java.time.LocalDate parseDate(String value) {
        if (value == null || !ISO_DATE.matcher(value).matches()) {
            return null;
        }
        try {
            return java.time.LocalDate.parse(value);
        }
        catch (java.time.format.DateTimeParseException ex) {
            return null;
        }
    }

    private static java.time.LocalDate date(JsonNode node) {
        java.time.LocalDate date = node != null && node.isString() ? parseDate(node.stringValue()) : null;
        if (date == null) {
            throw invalid();
        }
        return date;
    }

    /**
     * A timeline (#389): its box, a start and an end day (end included, at most
     * {@link #MAX_TIMELINE_SPAN} days), a scale, a colour of shapes, up to
     * {@link #MAX_MILESTONES} milestones and {@link #MAX_PHASES} phases with
     * unique ids, one-line titles and valid days. The notes on it are elements
     * of their own that name it.
     */
    private static ObjectNode timeline(JsonNode data) {
        ObjectNode clean = box(data);
        java.time.LocalDate start = date(data.get("start"));
        java.time.LocalDate end = date(data.get("end"));
        long span = java.time.temporal.ChronoUnit.DAYS.between(start, end) + 1;
        if (span < 1 || span > MAX_TIMELINE_SPAN) {
            throw invalid();
        }
        clean.put("start", start.toString());
        clean.put("end", end.toString());
        clean.put("scale", oneOf(data.get("scale"), TIMELINE_SCALES));
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        JsonNode milestones = data.get("milestones");
        if (milestones == null || !milestones.isArray() || milestones.size() > MAX_MILESTONES) {
            throw invalid();
        }
        ArrayNode cleanMilestones = clean.putArray("milestones");
        Set<String> seen = new HashSet<>();
        for (JsonNode milestone : milestones) {
            if (milestone == null || !milestone.isObject()) {
                throw invalid();
            }
            String id = id(milestone.get("id")).toString();
            if (!seen.add(id)) {
                throw invalid();
            }
            ObjectNode cleanMilestone = cleanMilestones.addObject();
            cleanMilestone.put("id", id);
            cleanMilestone.put("title", oneLine(string(milestone.get("title"), MAX_TIMELINE_TITLE)));
            cleanMilestone.put("date", date(milestone.get("date")).toString());
        }
        JsonNode phases = data.get("phases");
        if (phases == null || !phases.isArray() || phases.size() > MAX_PHASES) {
            throw invalid();
        }
        ArrayNode cleanPhases = clean.putArray("phases");
        seen.clear();
        for (JsonNode phase : phases) {
            if (phase == null || !phase.isObject()) {
                throw invalid();
            }
            String id = id(phase.get("id")).toString();
            if (!seen.add(id)) {
                throw invalid();
            }
            java.time.LocalDate from = date(phase.get("from"));
            java.time.LocalDate to = date(phase.get("to"));
            JsonNode lane = phase.get("lane");
            if (to.isBefore(from) || lane == null || !lane.isIntegralNumber() || lane.intValue() < 0
                    || lane.intValue() >= TIMELINE_LANES) {
                throw invalid();
            }
            ObjectNode cleanPhase = cleanPhases.addObject();
            cleanPhase.put("id", id);
            cleanPhase.put("title", oneLine(string(phase.get("title"), MAX_TIMELINE_TITLE)));
            cleanPhase.put("from", from.toString());
            cleanPhase.put("to", to.toString());
            cleanPhase.put("lane", lane.intValue());
        }
        return clean;
    }

    /**
     * The cell of a table a note is sorted into: the ids of the table, its
     * column and, in a table with rows, its row, and the note's place in the
     * cell. Null where there is none or it is malformed: the note is then free.
     * Whether the table exists is not checked; a note whose table is gone is free.
     */
    private static ObjectNode cell(JsonNode node) {
        if (node == null || !node.isObject()) {
            return null;
        }
        UUID table = optionalId(node.get("table"));
        UUID column = optionalId(node.get("column"));
        JsonNode rowNode = node.get("row");
        UUID row = optionalId(rowNode);
        JsonNode order = node.get("order");
        if (table == null || column == null || (rowNode != null && !rowNode.isNull() && row == null)
                || order == null || !order.isNumber() || !Double.isFinite(order.doubleValue())
                || Math.abs(order.doubleValue()) > MAX_ORDER) {
            return null;
        }
        ObjectNode clean = NODES.objectNode();
        clean.put("table", table.toString());
        clean.put("column", column.toString());
        if (row != null) {
            clean.put("row", row.toString());
        }
        clean.put("order", order.doubleValue());
        return clean;
    }

    /**
     * A table: its box, 1 to {@link #MAX_TABLE_COLUMNS} columns and up to
     * {@link #MAX_TABLE_ROWS} rows, each with an id and a one-line name, and a
     * colour of shapes. The
     * notes in its cells are elements of their own that name it.
     */
    private static ObjectNode table(JsonNode data) {
        ObjectNode clean = box(data);
        clean.set("columns", tableParts(data.get("columns"), 1, MAX_TABLE_COLUMNS));
        clean.set("rows", tableParts(data.get("rows"), 0, MAX_TABLE_ROWS));
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        return clean;
    }

    private static ArrayNode tableParts(JsonNode parts, int least, int most) {
        if (parts == null || !parts.isArray() || parts.size() < least || parts.size() > most) {
            throw invalid();
        }
        ArrayNode clean = NODES.arrayNode();
        Set<String> seen = new HashSet<>();
        for (JsonNode part : parts) {
            if (part == null || !part.isObject()) {
                throw invalid();
            }
            String id = id(part.get("id")).toString();
            if (!seen.add(id)) {
                throw invalid();
            }
            ObjectNode cleanPart = clean.addObject();
            cleanPart.put("id", id);
            cleanPart.put("name", oneLine(string(part.get("name"), MAX_TABLE_NAME)));
        }
        return clean;
    }

    /** A note pad: a box in a note colour, from which sticky notes are torn off. It has no text. */
    private static ObjectNode pad(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("color", oneOf(data.get("color"), NOTE_COLOURS));
        return clean;
    }

    /** The most colours a dot pool offers. */
    static final int MAX_POOL_COLOURS = 6;

    /** The longest name a voting dot carries. */
    static final int MAX_DOT_NAME = 80;

    /**
     * A dot pool: a box with one to six distinct shape colours, from which voting
     * dots are pulled, and whether its dots carry names (kept only when true).
     */
    private static ObjectNode dotPool(JsonNode data) {
        ObjectNode clean = box(data);
        JsonNode colours = data.get("colors");
        if (colours == null || !colours.isArray() || colours.isEmpty() || colours.size() > MAX_POOL_COLOURS) {
            throw invalid();
        }
        Set<String> seen = new HashSet<>();
        ArrayNode list = clean.putArray("colors");
        for (JsonNode colour : colours) {
            String value = oneOf(colour, SHAPE_COLOURS);
            if (!seen.add(value)) {
                throw invalid();
            }
            list.add(value);
        }
        JsonNode named = data.get("named");
        if (named != null && named.isBoolean() && named.booleanValue()) {
            clean.put("named", true);
        }
        return clean;
    }

    /** A voting dot: always round, in a shape colour, with the name of who placed it when its pool was named. */
    private static ObjectNode dot(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        double side = size(data.get("w"));
        size(data.get("h"));
        clean.put("w", side);
        clean.put("h", side);
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        JsonNode name = data.get("name");
        if (name != null) {
            String value = oneLine(string(name, MAX_DOT_NAME));
            if (!value.isBlank()) {
                clean.put("name", value);
            }
        }
        return clean;
    }

    /** The most sliders a mood meter holds. */
    static final int MAX_MOOD_VOTES = 500;

    /** The highest value of a slider on a mood meter; the lowest is 0. */
    static final int MAX_MOOD_VALUE = 100;

    /** The key of a slider: 32 hex digits, see {@link MoodKeys}. */
    private static final java.util.regex.Pattern MOOD_KEY = java.util.regex.Pattern.compile("[0-9a-f]{32}");

    /**
     * A mood meter: a box, whether its sliders carry names (kept only when
     * true), and its sliders, each with a key, a whole value from 0 to 100 and
     * an optional name. A key appears once.
     */
    private static ObjectNode mood(JsonNode data) {
        ObjectNode clean = box(data);
        JsonNode named = data.get("named");
        if (named != null && named.isBoolean() && named.booleanValue()) {
            clean.put("named", true);
        }
        JsonNode votes = data.get("votes");
        ArrayNode list = clean.putArray("votes");
        if (votes == null) {
            return clean;
        }
        if (!votes.isArray() || votes.size() > MAX_MOOD_VOTES) {
            throw invalid();
        }
        Set<String> seen = new HashSet<>();
        for (JsonNode vote : votes) {
            if (!vote.isObject()) {
                throw invalid();
            }
            String key = string(vote.get("key"), 32);
            if (!MOOD_KEY.matcher(key).matches() || !seen.add(key)) {
                throw invalid();
            }
            ObjectNode entry = list.addObject().put("key", key).put("value", moodValue(vote.get("value")));
            JsonNode name = vote.get("name");
            if (name != null) {
                String value = oneLine(string(name, MAX_DOT_NAME));
                if (!value.isBlank()) {
                    entry.put("name", value);
                }
            }
        }
        return clean;
    }

    /** A value of a slider: a whole number from 0 to 100. */
    static int moodValue(JsonNode node) {
        if (node == null || !node.isIntegralNumber() || node.intValue() < 0 || node.intValue() > MAX_MOOD_VALUE) {
            throw invalid();
        }
        return node.intValue();
    }

    /** The longest question of a poll. */
    static final int MAX_POLL_QUESTION = 200;

    /** The longest answer of a poll. */
    static final int MAX_POLL_OPTION = 100;

    /** The fewest and the most answers of a poll. */
    static final int MIN_POLL_OPTIONS = 2;

    static final int MAX_POLL_OPTIONS = 10;

    /** The id of an answer of a poll. */
    private static final java.util.regex.Pattern POLL_OPTION_ID = java.util.regex.Pattern.compile("[A-Za-z0-9_-]{1,36}");

    /**
     * A poll (#386): a box, a question, two to ten answers with unique ids,
     * the flags {@code multi}, {@code named}, {@code hidden} and {@code closed}
     * (kept only when true), and up to {@link #MAX_MOOD_VOTES} votes, each a
     * key (see {@link MoodVotes}), the ids of the chosen answers and an
     * optional name. Choices of answers that are not there are dropped, and a
     * vote left without choices; a poll for one answer keeps the first.
     */
    private static ObjectNode poll(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("question", oneLine(string(data.get("question"), MAX_POLL_QUESTION)));
        JsonNode options = data.get("options");
        if (options == null || !options.isArray() || options.size() < MIN_POLL_OPTIONS
                || options.size() > MAX_POLL_OPTIONS) {
            throw invalid();
        }
        ArrayNode cleanOptions = clean.putArray("options");
        Set<String> ids = new HashSet<>();
        for (JsonNode option : options) {
            if (!option.isObject()) {
                throw invalid();
            }
            String id = string(option.get("id"), 36);
            if (!POLL_OPTION_ID.matcher(id).matches() || !ids.add(id)) {
                throw invalid();
            }
            cleanOptions.addObject().put("id", id).put("text", oneLine(string(option.get("text"), MAX_POLL_OPTION)));
        }
        boolean multi = flag(clean, data, "multi");
        flag(clean, data, "named");
        flag(clean, data, "hidden");
        flag(clean, data, "closed");
        JsonNode votes = data.get("votes");
        ArrayNode list = clean.putArray("votes");
        if (votes == null) {
            return clean;
        }
        if (!votes.isArray() || votes.size() > MAX_MOOD_VOTES) {
            throw invalid();
        }
        Set<String> seen = new HashSet<>();
        for (JsonNode vote : votes) {
            if (!vote.isObject()) {
                throw invalid();
            }
            String key = string(vote.get("key"), 32);
            if (!MOOD_KEY.matcher(key).matches() || !seen.add(key)) {
                throw invalid();
            }
            List<String> choices = pollChoices(vote.get("choices"), ids, multi, true);
            if (choices.isEmpty()) {
                continue;
            }
            ObjectNode entry = list.addObject().put("key", key);
            ArrayNode chosen = entry.putArray("choices");
            choices.forEach(chosen::add);
            JsonNode name = vote.get("name");
            if (name != null) {
                String value = oneLine(string(name, MAX_DOT_NAME));
                if (!value.isBlank()) {
                    entry.put("name", value);
                }
            }
        }
        return clean;
    }

    /** Copies a flag that is true. */
    private static boolean flag(ObjectNode clean, JsonNode data, String name) {
        JsonNode value = data.get(name);
        if (value != null && value.isBoolean() && value.booleanValue()) {
            clean.put(name, true);
            return true;
        }
        return false;
    }

    /**
     * The chosen answers of a vote, each once, in the order given. With
     * {@code lenient}, choices of answers that are not there are dropped and a
     * poll for one answer keeps the first; without, both are refused.
     */
    static List<String> pollChoices(JsonNode node, Set<String> ids, boolean multi, boolean lenient) {
        if (node == null || !node.isArray() || node.size() > MAX_POLL_OPTIONS) {
            throw invalid();
        }
        List<String> choices = new ArrayList<>();
        for (JsonNode choice : node) {
            String id = string(choice, 36);
            if (!ids.contains(id)) {
                if (lenient) {
                    continue;
                }
                throw invalid();
            }
            if (!choices.contains(id)) {
                choices.add(id);
            }
        }
        if (!multi && choices.size() > 1) {
            if (!lenient) {
                throw invalid();
            }
            return List.of(choices.get(0));
        }
        return choices;
    }

    /** Whether a checked element is a poll that does not show who voted. */
    static boolean anonymousPoll(String type, JsonNode data) {
        return type.equals("poll") && data != null && !(data.has("named") && data.get("named").asBoolean(false));
    }

    /** Whether a checked element is a mood meter whose sliders carry no names. */
    static boolean anonymousMood(String type, JsonNode data) {
        return type.equals("mood") && data != null && !(data.has("named") && data.get("named").asBoolean(false));
    }

    /** The most entries a wheel of fortune holds. */
    static final int MAX_WHEEL_ENTRIES = 100;

    /** The longest text of an entry of a wheel. */
    static final int MAX_WHEEL_TEXT = 80;

    /** The id of an entry of a wheel. */
    private static final java.util.regex.Pattern WHEEL_ID = java.util.regex.Pattern.compile("[A-Za-z0-9_-]{1,40}");

    /**
     * A wheel of fortune (#388): a box, its entries, each with an id and one
     * line of text, whether picks are taken out ({@code once}, kept only when
     * true), the ids taken out, and the last spin. {@link BoardRooms} keeps the
     * stored spin and the ids taken out when a wheel on the board is stored
     * again: only the server spins.
     */
    private static ObjectNode wheel(JsonNode data) {
        ObjectNode clean = box(data);
        JsonNode entries = data.get("entries");
        ArrayNode list = clean.putArray("entries");
        if (entries != null) {
            if (!entries.isArray() || entries.size() > MAX_WHEEL_ENTRIES) {
                throw invalid();
            }
            Set<String> seen = new HashSet<>();
            for (JsonNode entry : entries) {
                if (!entry.isObject()) {
                    throw invalid();
                }
                String id = wheelId(entry.get("id"));
                String text = oneLine(string(entry.get("text"), MAX_WHEEL_TEXT)).strip();
                if (!seen.add(id) || text.isEmpty()) {
                    throw invalid();
                }
                list.addObject().put("id", id).put("text", text);
            }
        }
        JsonNode once = data.get("once");
        if (once != null && once.isBoolean() && once.booleanValue()) {
            clean.put("once", true);
        }
        JsonNode out = data.get("out");
        if (out != null) {
            if (!out.isArray() || out.size() > MAX_WHEEL_ENTRIES) {
                throw invalid();
            }
            Set<String> seen = new HashSet<>();
            ArrayNode ids = clean.putArray("out");
            for (JsonNode id : out) {
                if (!seen.add(wheelId(id))) {
                    throw invalid();
                }
                ids.add(id.stringValue());
            }
        }
        JsonNode spin = data.get("spin");
        if (spin != null) {
            if (!spin.isObject() || !spin.path("at").isIntegralNumber() || spin.get("at").longValue() < 0
                    || !spin.path("turns").isIntegralNumber()) {
                throw invalid();
            }
            int turns = spin.get("turns").intValue();
            double offset = number(spin.get("offset"), 1);
            if (turns < WheelSpins.FEWEST_TURNS || turns > WheelSpins.MOST_TURNS || offset < WheelSpins.LOWEST_OFFSET
                    || offset > WheelSpins.HIGHEST_OFFSET) {
                throw invalid();
            }
            clean.putObject("spin")
                .put("winner", wheelId(spin.get("winner")))
                .put("at", spin.get("at").longValue())
                .put("turns", turns)
                .put("offset", offset);
        }
        return clean;
    }

    private static String wheelId(JsonNode node) {
        String id = string(node, 40);
        if (!WHEEL_ID.matcher(id).matches()) {
            throw invalid();
        }
        return id;
    }

    /** Whether a checked element is a voting dot without a name, whose placing tells nobody who placed it. */
    static boolean anonymousDot(String type, JsonNode data) {
        return type.equals("dot") && data != null && !data.has("name");
    }

    private static ObjectNode shape(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("shape", oneOf(data.get("shape"), SHAPES));
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        clean.put("fill", bool(data.get("fill")));
        clean.put("fillOpacity", fillOpacity(data.get("fillOpacity")));
        clean.put("text", string(data.get("text"), MAX_TEXT));
        optionalOneOf(clean, data, "align", SHAPE_TEXT_ALIGNS);
        optionalOneOf(clean, data, "valign", SHAPE_TEXT_VALIGNS);
        optionalOneOf(clean, data, "font", SHAPE_TEXT_FONTS);
        optionalOneOf(clean, data, "textSize", SHAPE_TEXT_SIZES);
        for (String flag : SHAPE_TEXT_FLAGS) {
            JsonNode node = data.get(flag);
            if (node != null && !node.isNull() && bool(node)) {
                clean.put(flag, true);
            }
        }
        return clean;
    }

    /** Keeps a field that is one of the allowed values; a missing one stays missing. */
    private static void optionalOneOf(ObjectNode clean, JsonNode data, String field, Set<String> allowed) {
        JsonNode node = data.get(field);
        if (node != null && !node.isNull()) {
            clean.put(field, oneOf(node, allowed));
        }
    }

    /** One of the five steps; a shape sent without one gets the step that matches how shapes looked before. */
    private static int fillOpacity(JsonNode node) {
        if (node == null || node.isNull()) {
            return DEFAULT_FILL_OPACITY;
        }
        double value = number(node, 100);
        int percent = (int) value;
        if (percent != value || !FILL_OPACITIES.contains(percent)) {
            throw invalid();
        }
        return percent;
    }

    /** An icon of the shipped set in one of the shape colours, always square: its height is its width. */
    private static ObjectNode icon(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        double side = size(data.get("w"));
        size(data.get("h"));
        clean.put("w", side);
        clean.put("h", side);
        String name = string(data.get("icon"), IconNames.MAX_LENGTH);
        if (!IconNames.contains(name)) {
            throw invalid();
        }
        clean.put("icon", name);
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        return clean;
    }

    /** An emoji of the shipped set, always square: its height is its width. */
    private static ObjectNode emoji(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        double side = size(data.get("w"));
        size(data.get("h"));
        clean.put("w", side);
        clean.put("h", side);
        String emoji = string(data.get("emoji"), EmojiSet.MAX_LENGTH);
        if (!EmojiSet.contains(emoji)) {
            throw invalid();
        }
        clean.put("emoji", emoji);
        return clean;
    }

    /** A picture: its box, the uploaded image it shows and the name of the file it came from. */
    private static ObjectNode image(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("image", id(data.get("image")).toString());
        clean.put("name", string(data.get("name"), MAX_FILE_NAME));
        return clean;
    }

    /**
     * A video of YouTube or Vimeo: its box, the provider, the video's id and for
     * Vimeo its private hash, where it starts, its title, the preview picture
     * kept as an image of the board (or null), and whether it is played for
     * everybody. The player's address is built from these checked parts only.
     */
    private static ObjectNode video(JsonNode data) {
        ObjectNode clean = box(data);
        if (clean.get("w").doubleValue() < MIN_VIDEO_WIDTH || clean.get("h").doubleValue() < MIN_VIDEO_HEIGHT) {
            throw invalid();
        }
        String provider = oneOf(data.get("provider"), VIDEO_PROVIDERS);
        String video;
        String hash;
        if (provider.equals(VideoLinks.FILE)) {
            // An uploaded file keeps its own proportions, within reason.
            double ratio = clean.get("w").doubleValue() / clean.get("h").doubleValue();
            if (ratio < MIN_VIDEO_RATIO || ratio > 1 / MIN_VIDEO_RATIO) {
                throw invalid();
            }
            video = id(data.get("video")).toString();
            JsonNode hashNode = data.get("hash");
            if (hashNode != null && !hashNode.isNull()) {
                throw invalid();
            }
            hash = null;
        }
        else {
            video = string(data.get("video"), 20);
            JsonNode hashNode = data.get("hash");
            hash = hashNode == null || hashNode.isNull() ? null : string(hashNode, 20);
            if (!VideoLinks.validId(provider, video) || !VideoLinks.validHash(provider, hash)) {
                throw invalid();
            }
        }
        clean.put("provider", provider);
        clean.put("video", video);
        if (hash == null) {
            clean.putNull("hash");
        }
        else {
            clean.put("hash", hash);
        }
        double start = number(data.get("start"), VideoLinks.MAX_START);
        if (start < 0 || start != Math.floor(start)) {
            throw invalid();
        }
        clean.put("start", (long) start);
        clean.put("title", string(data.get("title"), MAX_VIDEO_TITLE));
        JsonNode image = data.get("image");
        if (image == null || image.isNull()) {
            clean.putNull("image");
        }
        else {
            clean.put("image", id(image).toString());
        }
        clean.put("together", bool(data.get("together")));
        return clean;
    }

    /**
     * A link card (#390): its box, the address (http or https only, so that a
     * card never carries a script), what the page says about itself, its
     * preview picture as an image of the board (or null) and its site icon as
     * a small PNG data address (or null). Nothing of it is fetched by browsers.
     */
    private static ObjectNode link(JsonNode data) {
        ObjectNode clean = box(data);
        if (clean.get("w").doubleValue() < MIN_LINK_WIDTH || clean.get("h").doubleValue() < MIN_LINK_HEIGHT) {
            throw invalid();
        }
        String url = string(data.get("url"), LinkPages.MAX_URL);
        if (LinkPages.checkUrl(url).filter((uri) -> uri.toString().equals(url)).isEmpty()) {
            throw invalid();
        }
        clean.put("url", url);
        clean.put("title", string(data.get("title"), LinkPages.MAX_TITLE));
        clean.put("description", string(data.get("description"), LinkPages.MAX_DESCRIPTION));
        clean.put("site", string(data.get("site"), LinkPages.MAX_SITE));
        JsonNode image = data.get("image");
        if (image == null || image.isNull()) {
            clean.putNull("image");
        }
        else {
            clean.put("image", id(image).toString());
        }
        JsonNode favicon = data.get("favicon");
        if (favicon == null || favicon.isNull()) {
            clean.putNull("favicon");
        }
        else {
            String value = string(favicon, MAX_LINK_FAVICON);
            if (!LINK_FAVICON.matcher(value).matches()) {
                throw invalid();
            }
            clean.put("favicon", value);
        }
        return clean;
    }

    /**
     * A timer: its box, label, colour, mode and the time a countdown is set to,
     * in whole seconds. A stopwatch keeps that time too, for when it becomes a
     * countdown again. Whether it runs is not part of the element.
     */
    private static ObjectNode timer(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("label", string(data.get("label"), MAX_TIMER_LABEL));
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        clean.put("mode", oneOf(data.get("mode"), TIMER_MODES));
        double seconds = number(data.get("seconds"), Countdown.LONGEST.toSeconds());
        if (seconds != Math.floor(seconds) || seconds < Countdown.SHORTEST.toSeconds()) {
            throw invalid();
        }
        clean.put("seconds", (long) seconds);
        return clean;
    }

    /**
     * A parking lot: its box, at least {@link #MIN_PARKING_WIDTH} by
     * {@link #MIN_PARKING_HEIGHT}, a one-line label and a shape colour. Who is
     * parked in it is not part of the element; see {@link ElementParkings}.
     */
    private static ObjectNode parking(JsonNode data) {
        ObjectNode clean = box(data);
        if (clean.get("w").doubleValue() < MIN_PARKING_WIDTH || clean.get("h").doubleValue() < MIN_PARKING_HEIGHT) {
            throw invalid();
        }
        String label = string(data.get("label"), MAX_PARKING_LABEL);
        if (label.indexOf('\n') >= 0 || label.indexOf('\r') >= 0) {
            throw invalid();
        }
        clean.put("label", label);
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        return clean;
    }

    /**
     * A room: a named frame that marks an area of the board, at least
     * {@link #MIN_ROOM_WIDTH} by {@link #MIN_ROOM_HEIGHT}, with a one-line name of
     * up to {@link #MAX_ROOM_NAME} characters and a shape colour for its tint;
     * {@code anonymous} when it is an anonymous area rather than a room of a breakout.
     */
    private static ObjectNode room(JsonNode data) {
        ObjectNode clean = box(data);
        if (clean.get("w").doubleValue() < MIN_ROOM_WIDTH || clean.get("h").doubleValue() < MIN_ROOM_HEIGHT) {
            throw invalid();
        }
        // Blank while it is typed; the web app shows a blank name as "Room".
        clean.put("label", oneLine(string(data.get("label"), MAX_ROOM_NAME)));
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        // An anonymous area (#322): the web apps hide the pointers and selections of whoever works in it.
        JsonNode anonymous = data.get("anonymous");
        if (anonymous != null && anonymous.isBoolean() && anonymous.booleanValue()) {
            clean.put("anonymous", true);
        }
        return clean;
    }

    /**
     * A 2×2 matrix (#387): a box in a shape colour with two axis names and four
     * quadrants, each a title and, from a template, an own shape colour. What
     * lies in it is found by position; it holds no ids of other elements.
     */
    private static ObjectNode matrix(JsonNode data) {
        ObjectNode clean = box(data);
        if (clean.get("w").doubleValue() < MIN_MATRIX_WIDTH || clean.get("h").doubleValue() < MIN_MATRIX_HEIGHT) {
            throw invalid();
        }
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        clean.put("xAxis", oneLine(string(data.get("xAxis"), MAX_MATRIX_NAME)));
        clean.put("yAxis", oneLine(string(data.get("yAxis"), MAX_MATRIX_NAME)));
        JsonNode quadrants = data.get("quadrants");
        if (quadrants == null || !quadrants.isArray() || quadrants.size() != 4) {
            throw invalid();
        }
        ArrayNode cleanQuadrants = clean.putArray("quadrants");
        for (JsonNode quadrant : quadrants) {
            if (quadrant == null || !quadrant.isObject()) {
                throw invalid();
            }
            ObjectNode cleanQuadrant = cleanQuadrants.addObject();
            cleanQuadrant.put("title", oneLine(string(quadrant.get("title"), MAX_MATRIX_NAME)));
            if (quadrant.hasNonNull("color")) {
                cleanQuadrant.put("color", oneOf(quadrant.get("color"), SHAPE_COLOURS));
            }
        }
        JsonNode hideCounts = data.get("hideCounts");
        if (hideCounts != null && hideCounts.isBoolean() && hideCounts.booleanValue()) {
            clean.put("hideCounts", true);
        }
        return clean;
    }

    /** A note inbox: a box with a label, a QR code and a landing zone for notes from guests. */
    private static ObjectNode inbox(JsonNode data) {
        ObjectNode clean = box(data);
        if (clean.get("w").doubleValue() < InboxGrid.MIN_WIDTH || clean.get("h").doubleValue() < InboxGrid.MIN_HEIGHT) {
            throw invalid();
        }
        clean.put("label", oneLine(string(data.get("label"), MAX_INBOX_LABEL)));
        clean.put("color", oneOf(data.get("color"), SHAPE_COLOURS));
        return clean;
    }

    private static String oneLine(String value) {
        if (value.indexOf('\n') >= 0 || value.indexOf('\r') >= 0) {
            throw invalid();
        }
        return value;
    }

    /**
     * A to-do list: place, width, a sticky-note colour, a title, whether done
     * entries are hidden, and its entries, each with an id of its own. Its height
     * follows from the entries, as that of free text. Where an existing list is
     * stored again as a whole, {@link BoardRooms} keeps the stored entries: they
     * change only through the message {@code todo}, one entry at a time.
     */
    static ObjectNode todo(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        clean.put("w", size(data.get("w")));
        clean.put("color", oneOf(data.get("color"), NOTE_COLOURS));
        JsonNode title = data.get("title");
        clean.put("title", title == null || title.isNull() ? "" : string(title, MAX_TODO_TITLE));
        JsonNode hideDone = data.get("hideDone");
        clean.put("hideDone", hideDone != null && !hideDone.isNull() && bool(hideDone));
        JsonNode entries = data.get("entries");
        if (entries == null || !entries.isArray() || entries.size() > MAX_TODO_ENTRIES) {
            throw invalid();
        }
        ArrayNode cleanEntries = clean.putArray("entries");
        Set<String> ids = new HashSet<>();
        for (JsonNode entry : entries) {
            ObjectNode cleanEntry = todoEntry(entry);
            if (!ids.add(cleanEntry.get("id").stringValue())) {
                throw invalid();
            }
            cleanEntries.add(cleanEntry);
        }
        return clean;
    }

    /** One entry of a to-do list: its id, its text and whether it is done. */
    static ObjectNode todoEntry(JsonNode entry) {
        if (entry == null || !entry.isObject()) {
            throw invalid();
        }
        ObjectNode clean = NODES.objectNode();
        clean.put("id", id(entry.get("id")).toString());
        clean.put("text", todoText(entry.get("text")));
        clean.put("done", bool(entry.get("done")));
        return clean;
    }

    /** The text of an entry of a to-do list. */
    static String todoText(JsonNode node) {
        return string(node, MAX_TODO_TEXT);
    }

    /** The most entries a ranking holds. */
    static final int MAX_RANKING_ENTRIES = 50;

    /** The longest text of an entry of a ranking. */
    static final int MAX_RANKING_TEXT = 200;

    /** The longest title of a ranking. */
    static final int MAX_RANKING_TITLE = 80;

    /** The most places a ranking highlights. */
    static final int MAX_RANKING_TOP = 10;

    /** The most own orders a ranking holds: one per person. */
    static final int MAX_RANKING_RANKS = 500;

    /**
     * A ranking (#391): place, width, a sticky-note colour, a title, its entries
     * (each with an id, a text and the colour of the note it came from), how many
     * places it highlights, whether it is frozen, whether everyone sorts on their
     * own and whether those orders carry names, and the own orders: a key as for
     * mood meters, the entry ids in order and an optional name. Ids in an order
     * that are no entry are dropped. Where a ranking on the board is stored again
     * as a whole, {@link BoardRooms} keeps the stored entries and orders: they
     * change only through the message {@code ranking}.
     */
    static ObjectNode ranking(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        clean.put("w", size(data.get("w")));
        clean.put("color", oneOf(data.get("color"), NOTE_COLOURS));
        JsonNode title = data.get("title");
        clean.put("title", title == null || title.isNull() ? "" : oneLine(string(title, MAX_RANKING_TITLE)));
        JsonNode top = data.get("top");
        if (top == null || !top.isIntegralNumber() || top.intValue() < 0 || top.intValue() > MAX_RANKING_TOP) {
            throw invalid();
        }
        clean.put("top", top.intValue());
        for (String flag : List.of("frozen", "own", "named")) {
            JsonNode value = data.get(flag);
            if (value != null && value.isBoolean() && value.booleanValue()) {
                clean.put(flag, true);
            }
        }
        JsonNode entries = data.get("entries");
        if (entries == null || !entries.isArray() || entries.size() > MAX_RANKING_ENTRIES) {
            throw invalid();
        }
        ArrayNode cleanEntries = clean.putArray("entries");
        Set<String> ids = new HashSet<>();
        for (JsonNode entry : entries) {
            ObjectNode cleanEntry = rankingEntry(entry);
            if (!ids.add(cleanEntry.get("id").stringValue())) {
                throw invalid();
            }
            cleanEntries.add(cleanEntry);
        }
        JsonNode ranks = data.get("ranks");
        ArrayNode cleanRanks = clean.putArray("ranks");
        if (ranks == null || ranks.isNull()) {
            return clean;
        }
        if (!ranks.isArray() || ranks.size() > MAX_RANKING_RANKS) {
            throw invalid();
        }
        Set<String> keys = new HashSet<>();
        for (JsonNode rank : ranks) {
            if (!rank.isObject()) {
                throw invalid();
            }
            String key = string(rank.get("key"), 32);
            if (!MOOD_KEY.matcher(key).matches() || !keys.add(key)) {
                throw invalid();
            }
            ObjectNode cleanRank = cleanRanks.addObject().put("key", key);
            cleanRank.set("order", rankingOrder(rank.get("order"), ids));
            JsonNode name = rank.get("name");
            if (name != null && !name.isNull()) {
                String value = oneLine(string(name, MAX_DOT_NAME));
                if (!value.isBlank()) {
                    cleanRank.put("name", value);
                }
            }
        }
        return clean;
    }

    /** One entry of a ranking: its id, its text, and the colour of the note it came from, if any. */
    static ObjectNode rankingEntry(JsonNode entry) {
        if (entry == null || !entry.isObject()) {
            throw invalid();
        }
        ObjectNode clean = NODES.objectNode();
        clean.put("id", id(entry.get("id")).toString());
        clean.put("text", rankingText(entry.get("text")));
        JsonNode color = entry.get("color");
        if (color != null && !color.isNull()) {
            clean.put("color", oneOf(color, NOTE_COLOURS));
        }
        return clean;
    }

    /** The text of an entry of a ranking, on one line. */
    static String rankingText(JsonNode node) {
        return oneLine(string(node, MAX_RANKING_TEXT));
    }

    /**
     * An own order: entry ids, each once. Ids that are no entry of the ranking
     * (any more) are dropped; with {@code entries} null, none is.
     */
    static ArrayNode rankingOrder(JsonNode order, Set<String> entries) {
        if (order == null || !order.isArray() || order.size() > MAX_RANKING_ENTRIES) {
            throw invalid();
        }
        ArrayNode clean = NODES.arrayNode();
        Set<String> seen = new HashSet<>();
        for (JsonNode id : order) {
            String value = id(id).toString();
            if (!seen.add(value)) {
                throw invalid();
            }
            if (entries == null || entries.contains(value)) {
                clean.add(value);
            }
        }
        return clean;
    }

    /** Whether a checked element is a ranking whose own orders carry no names. */
    static boolean anonymousRanking(String type, JsonNode data) {
        return type.equals("ranking") && data != null && data.path("own").asBoolean(false)
                && !data.path("named").asBoolean(false);
    }

    /** The image an image element shows or a video shows as its preview picture, or null. */
    static UUID imageOf(Incoming element) {
        if (!SHOWS_IMAGE.contains(element.type())) {
            return null;
        }
        JsonNode image = element.data().get("image");
        return image == null || image.isNull() ? null : UUID.fromString(image.stringValue());
    }

    /** The uploaded video file a video element plays, or null. */
    static UUID videoFileOf(Incoming element) {
        if (!element.type().equals("video") || !VideoLinks.FILE.equals(element.data().path("provider").asString())) {
            return null;
        }
        return UUID.fromString(element.data().get("video").stringValue());
    }

    /** The types of elements whose data may name an image of the board under {@code image}. */
    static final Set<String> SHOWS_IMAGE = Set.of("image", "video", "link");

    /**
     * A topic of a mind map: its box, its text, the side and order among its
     * siblings, whether its branch is folded, an optional colour, an optional
     * mark (an emoji or an icon of the sets, never both) and the topic it
     * hangs from. Whether that topic exists is not checked, as for the ends of
     * lines: a deletion and a new topic can cross, and a topic without its topic
     * above is shown as a centre.
     */
    private static ObjectNode topic(JsonNode data) {
        ObjectNode clean = box(data);
        clean.put("text", string(data.get("text"), MAX_TEXT));
        clean.put("side", oneOf(data.get("side"), TOPIC_SIDES));
        clean.put("order", number(data.get("order"), MAX_ORDER));
        JsonNode folded = data.get("folded");
        clean.put("folded", folded != null && !folded.isNull() && bool(folded));
        JsonNode color = data.get("color");
        if (color != null && !color.isNull()) {
            clean.put("color", oneOf(color, SHAPE_COLOURS));
        }
        JsonNode parent = data.get("parent");
        if (parent != null && !parent.isNull()) {
            clean.put("parent", id(parent).toString());
        }
        JsonNode emoji = data.get("emoji");
        JsonNode icon = data.get("icon");
        boolean hasEmoji = emoji != null && !emoji.isNull();
        boolean hasIcon = icon != null && !icon.isNull();
        if (hasEmoji && hasIcon) {
            throw invalid();
        }
        if (hasEmoji) {
            String value = string(emoji, EmojiSet.MAX_LENGTH);
            if (!EmojiSet.contains(value)) {
                throw invalid();
            }
            clean.put("emoji", value);
        }
        if (hasIcon) {
            String value = string(icon, IconNames.MAX_LENGTH);
            if (!IconNames.contains(value)) {
                throw invalid();
            }
            clean.put("icon", value);
        }
        return clean;
    }

    private static ObjectNode text(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        clean.put("w", size(data.get("w")));
        clean.put("color", oneOf(data.get("color"), INK_COLOURS));
        clean.put("size", oneOf(data.get("size"), TEXT_SIZES));
        clean.put("text", string(data.get("text"), MAX_TEXT));
        return clean;
    }

    private static ObjectNode pen(JsonNode data) {
        JsonNode points = data.get("points");
        if (points == null || !points.isArray() || points.size() < 2 || points.size() % 2 != 0
                || points.size() > MAX_POINTS * 2) {
            throw invalid();
        }
        ObjectNode clean = NODES.objectNode();
        ArrayNode cleanPoints = clean.putArray("points");
        for (int i = 0; i < points.size(); i++) {
            cleanPoints.add(number(points.get(i), MAX_COORDINATE));
        }
        clean.put("color", oneOf(data.get("color"), INK_COLOURS));
        clean.put("width", strokeWidth(data.get("width")));
        // A highlighter stroke is drawn see-through. Strokes from before it existed have no flag.
        JsonNode highlight = data.get("highlight");
        clean.put("highlight", highlight != null && !highlight.isNull() && bool(highlight));
        // How hard a stylus pressed at each point, from 0 to 1. Strokes of a mouse or a finger have none.
        JsonNode pressures = data.get("pressures");
        if (pressures != null && !pressures.isNull()) {
            if (!pressures.isArray() || pressures.size() * 2 != points.size()) {
                throw invalid();
            }
            ArrayNode cleanPressures = clean.putArray("pressures");
            for (JsonNode pressure : pressures) {
                double value = number(pressure, 1);
                if (value < 0) {
                    throw invalid();
                }
                cleanPressures.add(value);
            }
        }
        // The area a stroke encloses can be filled in a colour of shapes (#426). A stroke that follows a
        // stylus's pressure is drawn as an outline of its own and has no fill.
        JsonNode fill = data.get("fill");
        if (fill != null && !fill.isNull() && !clean.has("pressures")) {
            clean.put("fill", oneOf(fill, SHAPE_COLOURS));
            JsonNode opacity = data.get("fillOpacity");
            clean.put("fillOpacity", opacity == null || opacity.isNull() ? 100 : fillOpacity(opacity));
        }
        // The sticky note the stroke was drawn on. Whether it exists is not checked, as for the
        // ends of lines: a deletion and a new stroke can cross, and a stroke without its note is free.
        JsonNode note = data.get("note");
        if (note != null && !note.isNull()) {
            clean.put("note", id(note).toString());
        }
        return clean;
    }

    private static ObjectNode line(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.set("from", end(data.get("from")));
        clean.set("to", end(data.get("to")));
        clean.put("color", oneOf(data.get("color"), INK_COLOURS));
        clean.put("width", strokeWidth(data.get("width")));
        clean.put("startHead", bool(data.get("startHead")));
        clean.put("endHead", bool(data.get("endHead")));
        // Lines from before forms, kinds of heads and styles are straight, solid and have arrows.
        clean.put("route", oneOrDefault(data.get("route"), ROUTES, "straight"));
        clean.put("startKind", oneOrDefault(data.get("startKind"), HEAD_KINDS, "arrow"));
        clean.put("endKind", oneOrDefault(data.get("endKind"), HEAD_KINDS, "arrow"));
        clean.put("dash", oneOrDefault(data.get("dash"), DASHES, "solid"));
        // A line without words has no label at all, as lines from before labels.
        JsonNode label = data.get("label");
        if (label != null && !label.isNull()) {
            String text = string(label, MAX_LINE_LABEL);
            if (!text.isEmpty()) {
                clean.put("label", text);
            }
        }
        return clean;
    }

    private static String oneOrDefault(JsonNode node, Set<String> allowed, String missing) {
        return node == null || node.isNull() ? missing : oneOf(node, allowed);
    }

    /**
     * An end of a line: a place, and the element it is attached to if it is
     * attached, with the side it is docked to if it is docked. A side without
     * an element means nothing and is dropped.
     */
    private static ObjectNode end(JsonNode end) {
        if (end == null || !end.isObject()) {
            throw invalid();
        }
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(end.get("x"), MAX_COORDINATE));
        clean.put("y", number(end.get("y"), MAX_COORDINATE));
        JsonNode side = end.get("side");
        String checkedSide = side == null || side.isNull() ? null : oneOf(side, SIDES);
        JsonNode element = end.get("element");
        if (element != null && !element.isNull()) {
            clean.put("element", id(element).toString());
            if (checkedSide != null) {
                clean.put("side", checkedSide);
            }
        }
        return clean;
    }

    private static ObjectNode box(JsonNode data) {
        ObjectNode clean = NODES.objectNode();
        clean.put("x", number(data.get("x"), MAX_COORDINATE));
        clean.put("y", number(data.get("y"), MAX_COORDINATE));
        clean.put("w", size(data.get("w")));
        clean.put("h", size(data.get("h")));
        return clean;
    }

    private static UUID id(JsonNode node) {
        try {
            return UUID.fromString(string(node, 36));
        }
        catch (IllegalArgumentException ex) {
            throw invalid();
        }
    }

    private static double number(JsonNode node, double limit) {
        if (node == null || !node.isNumber()) {
            throw invalid();
        }
        double value = node.doubleValue();
        if (!Double.isFinite(value) || Math.abs(value) > limit) {
            throw invalid();
        }
        return value;
    }

    private static double size(JsonNode node) {
        double value = number(node, MAX_SIZE);
        if (value < 1) {
            throw invalid();
        }
        return value;
    }

    private static double strokeWidth(JsonNode node) {
        double value = number(node, 32);
        if (value < 1) {
            throw invalid();
        }
        return value;
    }

    private static String string(JsonNode node, int maxLength) {
        if (node == null || !node.isString()) {
            throw invalid();
        }
        String value = node.stringValue();
        if (value.length() > maxLength) {
            throw invalid();
        }
        return value;
    }

    private static String oneOf(JsonNode node, Set<String> allowed) {
        String value = string(node, 20);
        if (!allowed.contains(value)) {
            throw invalid();
        }
        return value;
    }

    private static boolean bool(JsonNode node) {
        if (node == null || !node.isBoolean()) {
            throw invalid();
        }
        return node.booleanValue();
    }

    private static Refused invalid() {
        return new Refused("invalid_element");
    }
}
