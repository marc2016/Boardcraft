package app.boardcraft.miro;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.videos.VideoLinks;

/**
 * Turns the items, connectors and groups of a Miro board, as Miro's REST API v2
 * returns them, into Boardcraft elements. What Boardcraft has no equivalent for
 * is skipped and counted by its Miro type. See design.md of the change
 * import-boards-from-miro for the table of what becomes what.
 */
final class MiroMapper {

    /** The longest text of a note, shape or free text, as {@code ElementCheck} allows. */
    static final int MAX_TEXT = 10_000;

    static final int MAX_LINE_LABEL = 200;

    static final int MAX_FILE_NAME = 255;

    private static final double MAX_COORDINATE = 9_000_000;

    private static final double MAX_SIZE = 100_000;

    private static final JsonNodeFactory NODES = JsonNodeFactory.instance;

    /** The fill colours of Boardcraft's shapes, as in {@code SHAPE_COLORS} of the web app. */
    private static final Map<String, int[]> SHAPE_FILLS = colours(Map.ofEntries(Map.entry("white", "#ffffff"),
            Map.entry("grey", "#9ca3af"), Map.entry("ink", "#111827"), Map.entry("red", "#f87171"),
            Map.entry("orange", "#fb923c"), Map.entry("yellow", "#facc15"), Map.entry("brown", "#b8875f"),
            Map.entry("lime", "#a3e635"), Map.entry("green", "#4ade80"), Map.entry("teal", "#2dd4bf"),
            Map.entry("cyan", "#67e8f9"), Map.entry("blue", "#60a5fa"), Map.entry("purple", "#a78bfa"),
            Map.entry("magenta", "#e879f9"), Map.entry("pink", "#f472b6")));

    /** The colours of lines and text, as in {@code INK_COLORS} of the web app. */
    private static final Map<String, int[]> INKS = colours(Map.of("ink", "#111827", "grey", "#6b7280", "red",
            "#dc2626", "orange", "#ea580c", "green", "#16a34a", "blue", "#2563eb", "purple", "#7c3aed"));

    private static final int[] FILL_OPACITIES = { 20, 40, 60, 80, 100 };

    /** Miro's sticky note colours, by name, to the six note colours. */
    private static final Map<String, String> NOTE_COLOURS = Map.ofEntries(Map.entry("light_yellow", "yellow"),
            Map.entry("yellow", "yellow"), Map.entry("orange", "orange"), Map.entry("light_green", "green"),
            Map.entry("green", "green"), Map.entry("dark_green", "green"), Map.entry("cyan", "blue"),
            Map.entry("light_blue", "blue"), Map.entry("blue", "blue"), Map.entry("dark_blue", "blue"),
            Map.entry("light_pink", "pink"), Map.entry("pink", "pink"), Map.entry("red", "pink"),
            Map.entry("violet", "purple"), Map.entry("gray", "yellow"), Map.entry("black", "yellow"));

    private static final Map<String, String> SHAPES = Map.of("rectangle", "rectangle", "round_rectangle", "rectangle",
            "circle", "ellipse", "ellipse", "ellipse", "rhombus", "diamond");

    private static final Map<String, String> HEADS = Map.ofEntries(Map.entry("arrow", "arrow"),
            Map.entry("stealth", "arrow"), Map.entry("rounded_stealth", "arrow"),
            Map.entry("filled_triangle", "arrow"), Map.entry("open_arrow", "open"), Map.entry("triangle", "open"),
            Map.entry("oval", "circle"), Map.entry("filled_oval", "circle"), Map.entry("diamond", "diamond"),
            Map.entry("filled_diamond", "diamond"), Map.entry("erd_one", "bar"), Map.entry("erd_only_one", "bar"),
            Map.entry("erd_zero_or_one", "bar"), Map.entry("erd_many", "crowfoot"),
            Map.entry("erd_one_or_many", "crowfoot"), Map.entry("erd_zero_or_many", "crowfoot"));

    /** A Boardcraft element made from a Miro item, and its Miro id. */
    record Made(String miroId, String type, ObjectNode data) {
    }

    /** A picture that has to be fetched from Miro for an image element. */
    record Picture(UUID element, UUID image, String url) {
    }

    /**
     * The elements in drawing order, with ids and z set, the pictures to fetch,
     * and the Miro items left out by type.
     */
    record Result(ArrayNode elements, List<Picture> pictures, Map<String, Integer> skipped) {

        int count() {
            return this.elements.size();
        }
    }

    /** Where an item lies on the board: its centre, size and turn. */
    private record Box(double cx, double cy, double w, double h, double rotation) {

        double left() {
            return this.cx - this.w / 2;
        }

        double top() {
            return this.cy - this.h / 2;
        }
    }

    private final Map<String, JsonNode> items = new LinkedHashMap<>();

    private final Map<String, Box> boxes = new HashMap<>();

    private final Map<String, UUID> ids = new HashMap<>();

    private final Map<String, Integer> skipped = new TreeMap<>();

    private final boolean videos;

    private MiroMapper(boolean videos) {
        this.videos = videos;
    }

    /**
     * @param videos whether YouTube and Vimeo embeds become videos, as while videos are switched on
     */
    static Result map(List<JsonNode> items, List<JsonNode> connectors, List<JsonNode> groups, boolean videos) {
        return new MiroMapper(videos).run(items, connectors, groups);
    }

    private Result run(List<JsonNode> itemList, List<JsonNode> connectors, List<JsonNode> groups) {
        for (JsonNode item : itemList) {
            String id = item.path("id").asString("");
            if (!id.isEmpty()) {
                this.items.put(id, item);
            }
        }
        // Frames lie under everything, then the items in Miro's order, then the arrows on top.
        List<Made> frames = new ArrayList<>();
        List<Made> made = new ArrayList<>();
        List<Picture> pictures = new ArrayList<>();
        Map<String, UUID> pictureOf = new HashMap<>();
        for (Map.Entry<String, JsonNode> entry : this.items.entrySet()) {
            JsonNode item = entry.getValue();
            String type = item.path("type").asString("unknown");
            Box box = box(entry.getKey());
            if (box == null) {
                skip(type);
                continue;
            }
            switch (type) {
                case "sticky_note" -> made.add(note(entry.getKey(), item, box));
                case "shape" -> made.add(shape(entry.getKey(), item, box));
                case "text" -> made.add(text(entry.getKey(), item, box));
                case "card", "app_card" -> made.add(card(entry.getKey(), item, box));
                case "frame" -> frames.addAll(frame(entry.getKey(), item, box));
                case "image" -> {
                    String url = item.path("data").path("imageUrl").asString("");
                    if (url.isEmpty()) {
                        skip(type);
                    }
                    else {
                        UUID image = UUID.randomUUID();
                        pictureOf.put(entry.getKey(), image);
                        made.add(image(entry.getKey(), item, box, image));
                        pictures.add(new Picture(null, image, url));
                    }
                }
                case "embed" -> {
                    Optional<Made> video = this.videos ? video(entry.getKey(), item, box) : Optional.empty();
                    video.ifPresentOrElse(made::add, () -> skip(type));
                }
                default -> skip(type);
            }
        }
        List<Made> all = new ArrayList<>(frames);
        all.addAll(made);
        for (Made element : all) {
            if (element.miroId() != null && !this.ids.containsKey(element.miroId())) {
                this.ids.put(element.miroId(), UUID.randomUUID());
            }
        }
        List<Made> lines = new ArrayList<>();
        for (JsonNode connector : connectors) {
            Made line = line(connector);
            if (line == null) {
                skip("connector");
            }
            else {
                lines.add(line);
                this.ids.put(line.miroId(), UUID.randomUUID());
            }
        }
        all.addAll(lines);
        group(groups, all);

        ArrayNode elements = NODES.arrayNode();
        List<Picture> placed = new ArrayList<>();
        int z = 0;
        for (Made element : all) {
            ObjectNode node = elements.addObject();
            UUID id = element.miroId() != null && !isFrameTitle(element) ? this.ids.get(element.miroId())
                    : UUID.randomUUID();
            node.put("id", id.toString());
            node.put("type", element.type());
            node.put("z", z++);
            node.set("data", element.data());
            if (element.type().equals("image")) {
                UUID image = UUID.fromString(element.data().get("image").stringValue());
                for (Picture picture : pictures) {
                    if (picture.image().equals(image)) {
                        placed.add(new Picture(id, image, picture.url()));
                    }
                }
            }
        }
        return new Result(elements, placed, this.skipped);
    }

    private void skip(String type) {
        this.skipped.merge(type, 1, Integer::sum);
    }

    // ---- Places -------------------------------------------------------------------

    /** Where an item lies, with the frames it lies in resolved; null for an item without a usable place. */
    private Box box(String id) {
        return box(id, new HashSet<>());
    }

    private Box box(String id, Set<String> seen) {
        Box known = this.boxes.get(id);
        if (known != null) {
            return known;
        }
        JsonNode item = this.items.get(id);
        if (item == null || !seen.add(id)) {
            return null;
        }
        JsonNode position = item.path("position");
        Double x = number(position.get("x"));
        Double y = number(position.get("y"));
        if (x == null || y == null) {
            return null;
        }
        JsonNode geometry = item.path("geometry");
        Double width = number(geometry.get("width"));
        Double height = number(geometry.get("height"));
        double w = width != null && width >= 1 ? width : (height != null && height >= 1 ? height : 200);
        double h = height != null && height >= 1 ? height : defaultHeight(item, w);
        Double rotation = number(geometry.get("rotation"));
        double cx = x;
        double cy = y;
        String parent = item.path("parent").path("id").asString("");
        if ("parent_top_left".equals(position.path("relativeTo").asString("")) && !parent.isEmpty()) {
            Box frame = box(parent, seen);
            if (frame != null) {
                cx += frame.left();
                cy += frame.top();
            }
        }
        if (Math.abs(cx) > MAX_COORDINATE || Math.abs(cy) > MAX_COORDINATE) {
            return null;
        }
        Box box = new Box(cx, cy, Math.min(w, MAX_SIZE), Math.min(h, MAX_SIZE), rotation == null ? 0 : rotation);
        this.boxes.put(id, box);
        return box;
    }

    /** The height of an item Miro gives only a width for: a square note, or about one line of text. */
    private static double defaultHeight(JsonNode item, double width) {
        if ("text".equals(item.path("type").asString(""))) {
            Double size = number(item.path("style").get("fontSize"));
            return (size == null ? 14 : size) * 1.4;
        }
        return width;
    }

    private static ObjectNode boxData(Box box) {
        ObjectNode data = NODES.objectNode();
        data.put("x", round(box.left()));
        data.put("y", round(box.top()));
        data.put("w", round(Math.max(1, box.w())));
        data.put("h", round(Math.max(1, box.h())));
        return data;
    }

    private static void rotate(ObjectNode data, Box box) {
        double degrees = box.rotation() % 360;
        if (degrees < 0) {
            degrees += 360;
        }
        if (degrees != 0 && Double.isFinite(degrees)) {
            data.put("rotation", degrees);
        }
    }

    private static double round(double value) {
        return Math.round(value * 100) / 100.0;
    }

    // ---- Items --------------------------------------------------------------------

    private static Made note(String id, JsonNode item, Box box) {
        ObjectNode data = boxData(box);
        data.put("color", NOTE_COLOURS.getOrDefault(item.path("style").path("fillColor").asString(""), "yellow"));
        data.put("text", MiroText.cut(MiroText.plain(item.path("data").path("content").asString("")), MAX_TEXT));
        rotate(data, box);
        return new Made(id, "note", data);
    }

    private static Made shape(String id, JsonNode item, Box box) {
        JsonNode style = item.path("style");
        ObjectNode data = boxData(box);
        data.put("shape", SHAPES.getOrDefault(item.path("data").path("shape").asString(""), "rectangle"));
        int[] fill = rgb(style.path("fillColor").asString(""));
        Double opacity = number(style.get("fillOpacity"));
        double alpha = opacity == null ? (fill == null ? 0 : 1) : opacity;
        if (fill != null && alpha > 0.05) {
            int[] seen = overWhite(fill, Math.min(1, alpha));
            String best = "white";
            int bestOpacity = 100;
            double distance = Double.MAX_VALUE;
            for (Map.Entry<String, int[]> colour : SHAPE_FILLS.entrySet()) {
                for (int step : FILL_OPACITIES) {
                    double d = distance(seen, overWhite(colour.getValue(), step / 100.0));
                    if (d < distance) {
                        distance = d;
                        best = colour.getKey();
                        bestOpacity = step;
                    }
                }
            }
            data.put("color", best);
            data.put("fill", true);
            data.put("fillOpacity", bestOpacity);
        }
        else {
            int[] border = rgb(style.path("borderColor").asString(""));
            data.put("color", border == null ? "ink" : nearest(border, SHAPE_FILLS));
            data.put("fill", false);
            data.put("fillOpacity", 20);
        }
        data.put("text", MiroText.cut(MiroText.plain(item.path("data").path("content").asString("")), MAX_TEXT));
        rotate(data, box);
        return new Made(id, "shape", data);
    }

    private static Made text(String id, JsonNode item, Box box) {
        JsonNode style = item.path("style");
        ObjectNode data = NODES.objectNode();
        data.put("x", round(box.left()));
        data.put("y", round(box.top()));
        data.put("w", round(Math.max(1, box.w())));
        int[] colour = rgb(style.path("color").asString(""));
        data.put("color", colour == null ? "ink" : nearest(colour, INKS));
        Double size = number(style.get("fontSize"));
        data.put("size", size == null || size <= 18 ? "s" : size <= 30 ? "m" : "l");
        data.put("text", MiroText.cut(MiroText.plain(item.path("data").path("content").asString("")), MAX_TEXT));
        rotate(data, box);
        return new Made(id, "text", data);
    }

    private static Made card(String id, JsonNode item, Box box) {
        JsonNode content = item.path("data");
        String title = MiroText.plain(content.path("title").asString(""));
        String description = MiroText.plain(content.path("description").asString(""));
        String text = title.isEmpty() ? description : description.isEmpty() ? title : title + "\n" + description;
        ObjectNode data = boxData(box);
        data.put("color", "yellow");
        data.put("text", MiroText.cut(text, MAX_TEXT));
        rotate(data, box);
        return new Made(id, "note", data);
    }

    /** A frame: a rectangle without fill, and its title above its top left corner. */
    private static List<Made> frame(String id, JsonNode item, Box box) {
        ObjectNode rectangle = boxData(box);
        rectangle.put("shape", "rectangle");
        rectangle.put("color", "grey");
        rectangle.put("fill", false);
        rectangle.put("fillOpacity", 20);
        rectangle.put("text", "");
        List<Made> made = new ArrayList<>();
        made.add(new Made(id, "shape", rectangle));
        String title = MiroText.oneLine(item.path("data").path("title").asString(""));
        if (!title.isEmpty()) {
            ObjectNode text = NODES.objectNode();
            text.put("x", round(box.left()));
            text.put("y", round(box.top() - 40));
            text.put("w", round(Math.max(120, Math.min(box.w(), 800))));
            text.put("color", "ink");
            text.put("size", "m");
            text.put("text", MiroText.cut(title, MAX_TEXT));
            made.add(new Made(null, "text", text));
        }
        return made;
    }

    private static boolean isFrameTitle(Made element) {
        return element.miroId() == null;
    }

    private static Made image(String id, JsonNode item, Box box, UUID image) {
        ObjectNode data = boxData(box);
        data.put("image", image.toString());
        String name = item.path("data").path("title").asString("").strip();
        if (name.isEmpty()) {
            name = item.path("data").path("altText").asString("").strip();
        }
        data.put("name", MiroText.cut(name.isEmpty() ? "Miro image" : name, MAX_FILE_NAME));
        rotate(data, box);
        return new Made(id, "image", data);
    }

    private static Optional<Made> video(String id, JsonNode item, Box box) {
        return VideoLinks.parse(item.path("data").path("url").asString("")).map((link) -> {
            double w = box.w();
            double h = box.h();
            if (w < 160 || h < 90) {
                w = 480;
                h = 270;
            }
            ObjectNode data = NODES.objectNode();
            data.put("x", round(box.cx() - w / 2));
            data.put("y", round(box.cy() - h / 2));
            data.put("w", round(w));
            data.put("h", round(h));
            data.put("provider", link.provider());
            data.put("video", link.video());
            if (link.hash() == null) {
                data.putNull("hash");
            }
            else {
                data.put("hash", link.hash());
            }
            data.put("start", link.start());
            data.put("title", MiroText.cut(MiroText.oneLine(item.path("data").path("title").asString("")), 200));
            data.putNull("image");
            data.put("together", false);
            return new Made(id, "video", data);
        });
    }

    // ---- Connectors ---------------------------------------------------------------

    private Made line(JsonNode connector) {
        String id = connector.path("id").asString("");
        ObjectNode from = end(connector.path("startItem"));
        ObjectNode to = end(connector.path("endItem"));
        if (id.isEmpty() || from == null || to == null) {
            return null;
        }
        JsonNode style = connector.path("style");
        ObjectNode data = NODES.objectNode();
        data.set("from", from);
        data.set("to", to);
        int[] colour = rgb(style.path("strokeColor").asString(""));
        data.put("color", colour == null ? "ink" : nearest(colour, INKS));
        Double width = number(style.get("strokeWidth"));
        data.put("width", width == null || width <= 2 ? 2 : width <= 4 ? 3 : 6);
        String start = HEADS.get(style.path("startStrokeCap").asString("none"));
        // Miro draws an arrow at the end unless it is told otherwise.
        String end = HEADS.get(style.path("endStrokeCap").asString("stealth"));
        data.put("startHead", start != null);
        data.put("endHead", end != null);
        data.put("startKind", start == null ? "arrow" : start);
        data.put("endKind", end == null ? "arrow" : end);
        String shape = connector.path("shape").asString("curved");
        data.put("route", switch (shape) {
            case "straight" -> "straight";
            case "elbowed" -> "elbow";
            default -> "curved";
        });
        data.put("dash", switch (style.path("strokeStyle").asString("normal")) {
            case "dashed" -> "dashed";
            case "dotted" -> "dotted";
            default -> "solid";
        });
        for (JsonNode caption : connector.path("captions")) {
            String label = MiroText.cut(MiroText.oneLine(caption.path("content").asString("")), MAX_LINE_LABEL);
            if (!label.isEmpty()) {
                data.put("label", label);
                break;
            }
        }
        return new Made(id, "line", data);
    }

    /**
     * An end of an arrow: docked to the side of the element it points at where
     * that element was imported, otherwise free at the place on the item.
     */
    private ObjectNode end(JsonNode end) {
        String item = end.path("id").asString("");
        Box box = item.isEmpty() ? null : box(item);
        if (box == null) {
            return null;
        }
        double px = fraction(end.path("position").get("x"));
        double py = fraction(end.path("position").get("y"));
        ObjectNode node = NODES.objectNode();
        UUID element = this.ids.get(item);
        if (element == null) {
            node.put("x", round(box.left() + px * box.w()));
            node.put("y", round(box.top() + py * box.h()));
            return node;
        }
        String side;
        double left = px;
        double right = 1 - px;
        double top = py;
        double bottom = 1 - py;
        double least = Math.min(Math.min(left, right), Math.min(top, bottom));
        if (least == top) {
            side = "top";
        }
        else if (least == bottom) {
            side = "bottom";
        }
        else if (least == left) {
            side = "left";
        }
        else {
            side = "right";
        }
        double x = switch (side) {
            case "left" -> box.left();
            case "right" -> box.left() + box.w();
            default -> box.cx();
        };
        double y = switch (side) {
            case "top" -> box.top();
            case "bottom" -> box.top() + box.h();
            default -> box.cy();
        };
        node.put("x", round(x));
        node.put("y", round(y));
        node.put("element", element.toString());
        node.put("side", side);
        return node;
    }

    /** A place along an item as Miro writes it, "50%" or 0.5, from 0 to 1; the middle if it is not one. */
    private static double fraction(JsonNode node) {
        if (node == null || node.isNull()) {
            return 0.5;
        }
        double value;
        if (node.isNumber()) {
            value = node.doubleValue();
            if (value > 1) {
                value /= 100;
            }
        }
        else {
            String text = node.asString("").strip();
            boolean percent = text.endsWith("%");
            try {
                value = Double.parseDouble(percent ? text.substring(0, text.length() - 1) : text);
            }
            catch (NumberFormatException ex) {
                return 0.5;
            }
            if (percent || value > 1) {
                value /= 100;
            }
        }
        return Double.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5;
    }

    // ---- Groups -------------------------------------------------------------------

    private void group(List<JsonNode> groups, List<Made> made) {
        Map<String, Made> byMiroId = new HashMap<>();
        for (Made element : made) {
            if (element.miroId() != null && !byMiroId.containsKey(element.miroId())) {
                byMiroId.put(element.miroId(), element);
            }
        }
        for (JsonNode group : groups) {
            List<Made> members = new ArrayList<>();
            for (JsonNode member : group.path("data").path("items")) {
                Made element = byMiroId.get(member.asString(""));
                if (element != null && !element.data().has("group")) {
                    members.add(element);
                }
            }
            if (members.size() >= 2) {
                String id = UUID.randomUUID().toString();
                for (Made member : members) {
                    member.data().put("group", id);
                }
            }
        }
    }

    // ---- Colours and numbers ------------------------------------------------------

    private static Map<String, int[]> colours(Map<String, String> hex) {
        Map<String, int[]> map = new TreeMap<>();
        hex.forEach((name, value) -> map.put(name, rgb(value)));
        return map;
    }

    /** A colour written #rgb, #rrggbb or #rrggbbaa; null for anything else, such as "transparent". */
    static int[] rgb(String hex) {
        if (hex == null) {
            return null;
        }
        String value = hex.strip();
        if (!value.startsWith("#")) {
            return null;
        }
        value = value.substring(1);
        if (value.length() == 3) {
            value = "" + value.charAt(0) + value.charAt(0) + value.charAt(1) + value.charAt(1) + value.charAt(2)
                    + value.charAt(2);
        }
        if (value.length() == 8 && value.endsWith("00")) {
            return null;
        }
        if (value.length() != 6 && value.length() != 8) {
            return null;
        }
        try {
            return new int[] { Integer.parseInt(value.substring(0, 2), 16), Integer.parseInt(value.substring(2, 4), 16),
                    Integer.parseInt(value.substring(4, 6), 16) };
        }
        catch (NumberFormatException ex) {
            return null;
        }
    }

    private static int[] overWhite(int[] colour, double alpha) {
        return new int[] { (int) Math.round(255 - (255 - colour[0]) * alpha),
                (int) Math.round(255 - (255 - colour[1]) * alpha), (int) Math.round(255 - (255 - colour[2]) * alpha) };
    }

    private static String nearest(int[] colour, Map<String, int[]> palette) {
        String best = null;
        double distance = Double.MAX_VALUE;
        for (Map.Entry<String, int[]> entry : palette.entrySet()) {
            double d = distance(colour, entry.getValue());
            if (d < distance) {
                distance = d;
                best = entry.getKey();
            }
        }
        return best;
    }

    /** A distance between colours that weighs the channels roughly as the eye does ("redmean"). */
    private static double distance(int[] a, int[] b) {
        double mean = (a[0] + b[0]) / 2.0;
        double r = a[0] - b[0];
        double g = a[1] - b[1];
        double bl = a[2] - b[2];
        return Math.sqrt((2 + mean / 256) * r * r + 4 * g * g + (2 + (255 - mean) / 256) * bl * bl);
    }

    /** A number Miro sends as a number or as a string such as "14" or "1.0"; null if it is neither. */
    static Double number(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        double value;
        if (node.isNumber()) {
            value = node.doubleValue();
        }
        else if (node.isString()) {
            try {
                value = Double.parseDouble(node.stringValue().strip());
            }
            catch (NumberFormatException ex) {
                return null;
            }
        }
        else {
            return null;
        }
        return Double.isFinite(value) ? value : null;
    }
}
