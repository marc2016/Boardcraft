package app.boardcraft.mcp;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.boards.Board;
import app.boardcraft.images.BoardImages;
import app.boardcraft.links.LinkPreviews;
import app.boardcraft.mcp.BoardTools.ToolError;
import app.boardcraft.videos.VideoLinks;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.Element;

/**
 * The special elements an assistant creates with {@code create_elements}:
 * what each kind is made of and the defaults of a new one, which are those of
 * the web app's tools ({@code frontend/src/whiteboard/model.ts} and the files
 * of each kind). The values are checked afterwards like any element.
 */
@Component
class ElementSpecs {

    /** Icons, emojis and the other sizes of new elements in the web app. */
    static final double ICON_SIZE = 48;

    static final double EMOJI_SIZE = 64;

    static final double[] TIMER_SIZE = { 200, 120 };

    static final int TIMER_SECONDS = 5 * 60;

    static final double[] PARKING_SIZE = { 320, 200 };

    /** A new inbox: four cells wide and two rows high. */
    static final double[] INBOX_SIZE = { 16 + 4 * (168 + 16), 200 + 2 * (168 + 16) };

    static final double TODO_WIDTH = 260;

    static final double[] VIDEO_SIZE = { 480, 270 };

    /** The longest side of an image placed from an address. */
    static final double IMAGE_SIDE = 320;

    /** A mood meter is this much wider and lower than a new note. */
    static final double MOOD_WIDTH = 2.5;

    static final double MOOD_HEIGHT = 0.85;

    /** A wheel of fortune is this much wider and higher than a new note, as in the app. */
    static final double WHEEL_WIDTH = 2.5;

    static final double WHEEL_HEIGHT = 2.85;

    /** The most entries of a wheel, and the longest text of one, as the board takes them. */
    static final int WHEEL_ENTRIES = 100;

    static final int WHEEL_TEXT = 80;

    /** Images one call may fetch, and link cards whose pages it may read. */
    static final int MOST_IMAGES = 5;

    static final int MOST_LINKS = 5;

    /** A new link card in the app: with a picture, with only a title, or with neither. */
    static final double[] LINK_SIZE = { 320, 288 };

    static final double[] LINK_PLAIN_SIZE = { 320, 120 };

    static final double[] LINK_BARE_SIZE = { 320, 72 };

    /** The fields of the special kinds that {@code update_elements} sets as they are given. */
    private static final Map<String, Set<String>> CHANGEABLE = Map.ofEntries(
            Map.entry("timer", Set.of("label", "mode", "seconds")), Map.entry("parking", Set.of("label")),
            Map.entry("inbox", Set.of("label")), Map.entry("todo", Set.of("title", "hideDone")),
            Map.entry("dotpool", Set.of("colors", "named")), Map.entry("mood", Set.of("named")),
            Map.entry("icon", Set.of("icon")), Map.entry("emoji", Set.of("emoji")),
            Map.entry("video", Set.of("title", "together")), Map.entry("topic", Set.of("icon", "emoji", "folded")),
            Map.entry("matrix", Set.of("xAxis", "yAxis", "quadrants", "quadrantColors", "hideCounts")),
            Map.entry("ranking", Set.of("title", "top", "own", "named", "frozen")),
            Map.entry("poll", Set.of("question", "options", "multi", "named", "hidden", "closed")),
            Map.entry("wheel", Set.of("once")));

    private static final List<String> SPECIAL_FIELDS = List.of("label", "mode", "seconds", "title", "hideDone",
            "colors", "named", "icon", "emoji", "together", "folded", "xAxis", "yAxis", "quadrants", "quadrantColors",
            "hideCounts", "top", "own", "frozen", "question", "options", "multi", "hidden", "closed",
            "once");

    /** Fields that are stored only when they are true. */
    private static final Set<String> FLAGS = Set.of("named", "hideCounts", "own", "frozen", "multi", "hidden",
            "closed", "once");

    /** A poll's answers, its longest question and answer, and its rows in units of a row, as in the app. */
    static final int POLL_FEWEST = 2;

    static final int POLL_MOST = 10;

    static final int POLL_QUESTION = 200;

    static final int POLL_OPTION = 100;

    /** A new poll is twice as wide as a new note, a row three tenths of its height. */
    static final double POLL_WIDTH = 2;

    static final double POLL_ROW = 0.3;

    /** A new ranking in the app: this wide, three places highlighted, three empty entries. */
    static final double RANKING_WIDTH = 300;

    static final int RANKING_TOP = 3;

    /** The most entries of a ranking, and the longest text and title, as the board takes them. */
    static final int RANKING_ENTRIES = 50;

    static final int RANKING_TEXT = 200;

    static final int RANKING_TITLE = 80;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardImages images;

    private final ImageFetch fetch;

    private final LinkPreviews links;

    ElementSpecs(BoardImages images, ImageFetch fetch, LinkPreviews links) {
        this.images = images;
        this.fetch = fetch;
        this.links = links;
    }

    /** What a new element is made of, without its place. A to-do list has no height of its own. */
    record Spec(ObjectNode data, double w, double h, boolean hasHeight) {
    }

    Spec of(Bearer bearer, Board board, String type, JsonNode spec, int noteSize, int index) {
        ObjectNode data = JSON.createObjectNode();
        String which = "Element %d".formatted(index + 1);
        switch (type == null ? "" : type) {
            case "icon" -> {
                data.put("icon", required(spec, "icon", which, "Find a name with search_icons."));
                data.put("color", BoardTools.text(spec.get("color"), 20, "ink"));
                double side = BoardTools.number(spec.get("w"), ICON_SIZE);
                return new Spec(data, side, side, true);
            }
            case "emoji" -> {
                data.put("emoji", required(spec, "emoji", which, "Give the emoji character itself."));
                double side = BoardTools.number(spec.get("w"), EMOJI_SIZE);
                return new Spec(data, side, side, true);
            }
            case "timer" -> {
                data.put("label", BoardTools.text(spec.get("label"), 200, ""));
                data.put("color", BoardTools.text(spec.get("color"), 20, "white"));
                data.put("mode", BoardTools.text(spec.get("mode"), 20, "countdown"));
                data.put("seconds", spec.hasNonNull("seconds") ? spec.get("seconds").asLong() : TIMER_SECONDS);
                return sized(data, spec, TIMER_SIZE[0], TIMER_SIZE[1]);
            }
            case "parking" -> {
                data.put("label", BoardTools.text(spec.get("label"), 200, "Parking lot"));
                data.put("color", BoardTools.text(spec.get("color"), 20, "green"));
                return sized(data, spec, PARKING_SIZE[0], PARKING_SIZE[1]);
            }
            case "pad" -> {
                data.put("color", BoardTools.text(spec.get("color"), 20, "yellow"));
                return sized(data, spec, noteSize, noteSize);
            }
            case "dotpool" -> {
                data.set("colors", spec.has("colors") && spec.get("colors").isArray() ? spec.get("colors").deepCopy()
                        : JSON.createArrayNode().add("blue"));
                if (spec.path("named").asBoolean(false)) {
                    data.put("named", true);
                }
                return sized(data, spec, noteSize, noteSize);
            }
            case "mood" -> {
                if (spec.path("named").asBoolean(false)) {
                    data.put("named", true);
                }
                data.putArray("votes");
                return sized(data, spec, Math.round(noteSize * MOOD_WIDTH), Math.round(noteSize * MOOD_HEIGHT));
            }
            case "wheel" -> {
                // A wheel of fortune: its entries as texts, each once; the server spins it.
                ArrayNode entries = data.putArray("entries");
                java.util.Set<String> seen = new java.util.HashSet<>();
                for (JsonNode entry : spec.path("entries")) {
                    String text = BoardTools.text(entry.isObject() ? entry.get("text") : entry, 1_000, "")
                        .replaceAll("\\s+", " ")
                        .strip();
                    text = text.substring(0, Math.min(text.length(), WHEEL_TEXT));
                    if (!text.isEmpty() && seen.add(text.toLowerCase(java.util.Locale.ROOT))
                            && entries.size() < WHEEL_ENTRIES) {
                        entries.addObject().put("id", UUID.randomUUID().toString()).put("text", text);
                    }
                }
                if (spec.path("once").asBoolean(false)) {
                    // Each entry is picked once: a picked one is taken out until the wheel starts over.
                    data.put("once", true);
                }
                return sized(data, spec, Math.round(noteSize * WHEEL_WIDTH), Math.round(noteSize * WHEEL_HEIGHT));
            }
            case "ranking" -> {
                return ranking(spec, data, which);
            }
            case "link" -> {
                return link(bearer, board, spec, data, which);
            }
            case "poll" -> {
                return poll(spec, data, noteSize, which);
            }
            case "matrix" -> {
                return MatrixTools.spec(spec, noteSize);
            }
            case "room" -> {
                // A room of a breakout, as the app makes it.
                data.put("label", BoardTools.text(spec.get("label"), 40, ""));
                data.put("color", BoardTools.text(spec.get("color"), 20, "blue"));
                return sized(data, spec, 1200, 800);
            }
            case "inbox" -> {
                data.put("label", BoardTools.text(spec.get("label"), 200, "Your ideas"));
                data.put("color", BoardTools.text(spec.get("color"), 20, "blue"));
                return sized(data, spec, INBOX_SIZE[0], INBOX_SIZE[1]);
            }
            case "todo" -> {
                data.put("color", BoardTools.text(spec.get("color"), 20, "yellow"));
                data.put("title", BoardTools.text(spec.get("title"), 1_000, ""));
                data.put("hideDone", spec.path("hideDone").asBoolean(false));
                ArrayNode entries = data.putArray("entries");
                for (JsonNode entry : spec.path("entries")) {
                    boolean plain = !entry.isObject();
                    entries.addObject()
                        .put("id", UUID.randomUUID().toString())
                        .put("text", BoardTools.text(plain ? entry : entry.get("text"), 5_000, ""))
                        .put("done", !plain && entry.path("done").asBoolean(false));
                }
                if (entries.isEmpty()) {
                    // As a new list in the app: one empty entry to write in.
                    entries.addObject().put("id", UUID.randomUUID().toString()).put("text", "").put("done", false);
                }
                double w = BoardTools.number(spec.get("w"), TODO_WIDTH);
                return new Spec(data, w, 56 + 28.0 * entries.size(), false);
            }
            case "image" -> {
                return image(bearer, board, spec, data, which);
            }
            case "video" -> {
                String url = required(spec, "url", which, "Give the link of a YouTube or Vimeo video.");
                VideoLinks.Link link = VideoLinks.parse(url)
                    .orElseThrow(() -> new ToolError(
                            "%s: \"%s\" is no link of a single YouTube or Vimeo video.".formatted(which, url)));
                data.put("provider", link.provider()).put("video", link.video());
                if (link.hash() == null) {
                    data.putNull("hash");
                }
                else {
                    data.put("hash", link.hash());
                }
                data.put("start", link.start());
                data.put("title", BoardTools.text(spec.get("title"), 1_000, ""));
                data.putNull("image");
                data.put("together", spec.path("together").asBoolean(false));
                return sized(data, spec, VIDEO_SIZE[0], VIDEO_SIZE[1]);
            }
            default -> throw new ToolError(("%s: type must be note, shape, text, arrow, line, icon, emoji, timer, "
                    + "parking, pad, dotpool, mood, wheel, inbox, todo, ranking, poll, image, video, link, room or matrix, not \"%s\". Mind "
                    + "maps and tables have their own tools.").formatted(which, type));
        }
    }

    /**
     * A ranking (#391): a title and entries in their shared order, sorted
     * together or with {@code own} by each person on their own. Its height
     * follows from its entries, as that of a to-do list.
     */
    private static Spec ranking(JsonNode spec, ObjectNode data, String which) {
        data.put("color", BoardTools.text(spec.get("color"), 20, "blue"));
        data.put("title", oneLine(BoardTools.text(spec.get("title"), 1_000, ""), RANKING_TITLE));
        int top = spec.hasNonNull("top") ? spec.get("top").asInt() : RANKING_TOP;
        if (top < 0 || top > 10) {
            throw new ToolError("%s: top, the places a ranking highlights, is 0 to 10.".formatted(which));
        }
        data.put("top", top);
        for (String flag : List.of("own", "named", "frozen")) {
            if (spec.path(flag).asBoolean(false)) {
                data.put(flag, true);
            }
        }
        ArrayNode entries = data.putArray("entries");
        for (JsonNode entry : spec.path("entries")) {
            String text = oneLine(BoardTools.text(entry.isObject() ? entry.get("text") : entry, 1_000, ""),
                    RANKING_TEXT);
            if (entries.size() >= RANKING_ENTRIES) {
                throw new ToolError("%s: a ranking holds at most %d entries.".formatted(which, RANKING_ENTRIES));
            }
            ObjectNode one = entries.addObject().put("id", UUID.randomUUID().toString()).put("text", text);
            String color = entry.isObject() ? BoardTools.text(entry.get("color"), 20) : null;
            if (color != null && !color.isEmpty()) {
                one.put("color", color);
            }
        }
        while (entries.size() < 3 && spec.path("entries").isEmpty()) {
            // As a new ranking in the app: three empty entries to write in.
            entries.addObject().put("id", UUID.randomUUID().toString()).put("text", "");
        }
        data.putArray("ranks");
        double w = BoardTools.number(spec.get("w"), RANKING_WIDTH);
        return new Spec(data, w, 54 + 38.0 * entries.size(), false);
    }

    /**
     * A link card (#390): the server reads the page as for the toolbar, its
     * title, description, site, picture and icon. Like an image, only from an
     * address the person typed in the request.
     */
    private Spec link(Bearer bearer, Board board, JsonNode spec, ObjectNode data, String which) {
        String url = required(spec, "url", which, "Give the http or https address of the page.");
        if (!bearer.mayFetch(url)) {
            throw new ToolError(("%s: the address %s is not in what the person typed. Add a link card only for an "
                    + "address the person gave in this request; ask them for it.").formatted(which, url));
        }
        LinkPreviews.Resolved read;
        try {
            read = this.links.resolve(board.id(), bearer.accountId(), url.strip());
        }
        catch (ApiException ex) {
            throw new ToolError("%s: \"%s\" is no web address; a link card takes an http or https address."
                .formatted(which, url));
        }
        data.put("url", read.url()).put("title", read.title()).put("description", read.description())
            .put("site", read.site());
        if (read.image() == null) {
            data.putNull("image");
        }
        else {
            data.put("image", read.image().toString());
        }
        if (read.favicon() == null) {
            data.putNull("favicon");
        }
        else {
            data.put("favicon", read.favicon());
        }
        double[] size = read.image() != null ? LINK_SIZE
                : !read.title().isBlank() ? LINK_PLAIN_SIZE : LINK_BARE_SIZE;
        return sized(data, spec, size[0], size[1]);
    }

    /**
     * A poll (#386): a question and two to ten answers, open and anonymous
     * unless the flags say otherwise, as {@code placePoll} makes it.
     */
    private static Spec poll(JsonNode spec, ObjectNode data, int noteSize, String which) {
        data.put("question", oneLine(required(spec, "question", which, "Give the question of the poll."),
                POLL_QUESTION));
        data.set("options", pollOptions(spec.get("options"), null, which));
        for (String flag : List.of("multi", "named", "hidden", "closed")) {
            if (spec.path(flag).asBoolean(false)) {
                data.put(flag, true);
            }
        }
        data.putArray("votes");
        double w = Math.round(noteSize * POLL_WIDTH);
        double h = Math.round(noteSize * POLL_ROW * pollRows(data.get("options").size()));
        return sized(data, spec, w, h);
    }

    /** The rows of a poll with this many answers, as {@code rowsFor} in {@code poll.ts}. */
    static double pollRows(int answers) {
        return 0.6 + 1.3 + answers * 1.2 + 0.15;
    }

    /**
     * The answers of a poll from their texts. An answer whose text the poll
     * had keeps its id, and with it its votes.
     */
    static ArrayNode pollOptions(JsonNode texts, JsonNode before, String which) {
        if (texts == null || !texts.isArray() || texts.size() < POLL_FEWEST || texts.size() > POLL_MOST) {
            throw new ToolError("%s: a poll has 2 to 10 answers; give their texts in options.".formatted(which));
        }
        Map<String, String> known = new java.util.HashMap<>();
        if (before != null) {
            before.forEach((option) -> known.putIfAbsent(option.path("text").asString(""),
                    option.path("id").asString("")));
        }
        ArrayNode options = JSON.createArrayNode();
        Set<String> used = new java.util.HashSet<>();
        for (JsonNode text : texts) {
            String line = oneLine(BoardTools.text(text.isObject() ? text.get("text") : text, 1_000, ""), POLL_OPTION);
            String id = known.get(line);
            if (id == null || !used.add(id)) {
                id = UUID.randomUUID().toString();
                used.add(id);
            }
            options.addObject().put("id", id).put("text", line);
        }
        return options;
    }

    /** A text on one line, cut at a length. */
    private static String oneLine(String text, int max) {
        String line = text.replaceAll("\\s+", " ").strip();
        return line.substring(0, Math.min(line.length(), max));
    }

    private Spec image(Bearer bearer, Board board, JsonNode spec, ObjectNode data, String which) {
        String url = required(spec, "url", which, "Give the https address of the image.");
        if (!this.images.available()) {
            throw new ToolError("Images are not available on this server.");
        }
        if (!bearer.mayFetch(url)) {
            throw new ToolError(("%s: the address %s is not in what the person typed. Fetch an image only from an "
                    + "address the person gave in this request; ask them for it.").formatted(which, url));
        }
        byte[] bytes = this.fetch.fetch(url);
        BoardImages.Uploaded stored;
        try {
            stored = this.images.upload(board.id(), bearer.accountId(), bytes);
        }
        catch (ApiException ex) {
            throw new ToolError("%s: %s".formatted(which, switch (ex.code()) {
                case "unsupported_image" -> "the address does not hold a PNG, JPEG, GIF, WebP or SVG image.";
                case "image_too_large" -> "the image is larger than 10 MB.";
                default -> "the image could not be stored.";
            }));
        }
        data.put("image", stored.id().toString());
        String path = java.net.URI.create(url.strip()).getPath();
        String name = path == null ? "" : path.substring(path.lastIndexOf('/') + 1);
        data.put("name", name.length() > 255 ? name.substring(0, 255) : name);
        double longest = Math.max(1, Math.max(stored.width(), stored.height()));
        double scale = spec.hasNonNull("w") ? spec.get("w").asDouble() / Math.max(1, stored.width())
                : Math.min(1, IMAGE_SIDE / longest);
        return new Spec(data, Math.max(12, Math.round(stored.width() * scale)),
                Math.max(12, Math.round(stored.height() * scale)), true);
    }

    private static Spec sized(ObjectNode data, JsonNode spec, double w, double h) {
        return new Spec(data, BoardTools.number(spec.get("w"), w), BoardTools.number(spec.get("h"), h), true);
    }

    private static String required(JsonNode spec, String field, String which, String hint) {
        String value = BoardTools.text(spec.get(field), 2_000);
        if (value == null || value.isBlank()) {
            throw new ToolError("%s needs \"%s\". %s".formatted(which, field, hint));
        }
        return value;
    }

    /** How many of the elements of a call are images to fetch and link cards to read. */
    static void requireFewImages(JsonNode specs) {
        int images = 0;
        int links = 0;
        for (JsonNode spec : specs) {
            if ("image".equals(spec.path("type").asString(""))) {
                images++;
            }
            if ("link".equals(spec.path("type").asString(""))) {
                links++;
            }
        }
        if (images > MOST_IMAGES) {
            throw new ToolError("At most %d images per call.".formatted(MOST_IMAGES));
        }
        if (links > MOST_LINKS) {
            throw new ToolError("At most %d link cards per call.".formatted(MOST_LINKS));
        }
    }

    /**
     * Sets the fields of a special kind that a change names; a field that the
     * kind of the element does not have is an error that says what it has.
     */
    static void change(Element element, ObjectNode data, JsonNode change) {
        Set<String> own = CHANGEABLE.getOrDefault(element.type(), Set.of());
        for (String field : SPECIAL_FIELDS) {
            if (!change.has(field)) {
                continue;
            }
            if (element.type().equals("line") && field.equals("label")) {
                continue;
            }
            if (!own.contains(field)) {
                throw new ToolError("Element %s (%s) has no %s.".formatted(element.id(), element.type(), field));
            }
            JsonNode value = change.get(field);
            if (field.equals("options")) {
                JsonNode before = data.get("options");
                data.set("options", pollOptions(value, before, "Element " + element.id()));
                // New answers grow the poll, so that its rows keep their size.
                double unit = data.path("h").asDouble() / pollRows(before.size());
                data.put("h", Math.round(unit * pollRows(data.get("options").size())));
                continue;
            }
            if (field.equals("question")) {
                data.put("question", oneLine(BoardTools.text(value, 1_000, ""), POLL_QUESTION));
                continue;
            }
            if (field.equals("quadrants") || field.equals("quadrantColors")) {
                boolean titles = field.equals("quadrants");
                data.set("quadrants", MatrixTools.quadrants(titles ? value : null, titles ? null : value,
                        data.get("quadrants")));
                continue;
            }
            if (field.equals("xAxis") || field.equals("yAxis")) {
                data.put(field, MatrixTools.name(value));
                continue;
            }
            boolean off = FLAGS.contains(field) && !value.asBoolean(false);
            if (value.isNull() || off
                    || ((field.equals("icon") || field.equals("emoji")) && value.asString("").isEmpty())) {
                data.remove(field);
            }
            else {
                data.set(field, value.deepCopy());
            }
            if (element.type().equals("topic") && value.isString() && !value.asString().isEmpty()) {
                // A topic carries one mark: an emoji or an icon.
                data.remove(field.equals("icon") ? "emoji" : field.equals("emoji") ? "icon" : "");
            }
        }
    }
}
