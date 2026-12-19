package app.boardcraft.mcp;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.BiFunction;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * The board tools with their names, descriptions and schemas: what the MCP
 * server offers to assistants outside, and what the assistant on a board gives
 * its model. Both get the same tools, so that what one can do the other can.
 */
@Component
public class BoardToolCatalog {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final String BOARD_ID = """
            "boardId": {"type": "string", "description": "The board's id, as list_boards gives it."}""";

    private static final String COORDINATES = """
            Board coordinates are in board units; x grows to the right, y downwards. A new sticky note is \
            about 144 by 144, a rectangle 176 by 104, free text 260 wide. Leave 24 or more between elements.""";

    private static final String FORMAT = """
            Only shapes have a text format, one for their whole text: align, valign, font, textSize, bold, italic, \
            underline and strike. A free text has size and color; sticky notes and mind map topics have none.""";

    private static final String COLOURS = """
            Note colours: yellow, orange, pink, purple, blue, green. Text and arrow colours: ink, grey, red, \
            orange, green, blue, purple. Shape colours: white, grey, ink, red, orange, yellow, brown, lime, green, \
            teal, cyan, blue, purple, magenta, pink.""";

    /**
     * One tool. Its schema is a JSON schema of type object.
     * @param readOnly whether it only reads; the others need the scope boards:write
     * @param destructive whether it takes something away
     */
    public record BoardTool(String name, String title, String description, ObjectNode schema, boolean readOnly,
            boolean destructive, BiFunction<Bearer, JsonNode, ObjectNode> handler) {

        /**
         * Runs the tool for the person the bearer stands for.
         * @throws BoardTools.ToolError when it cannot be done; the message is meant for the model
         */
        public ObjectNode call(Bearer bearer, JsonNode args) {
            if (!this.readOnly && !bearer.mayWrite()) {
                throw new BoardTools.ToolError("This connection may only read boards.");
            }
            return this.handler.apply(bearer, args);
        }
    }

    private final List<BoardTool> all;

    BoardToolCatalog(BoardTools tools) {
        this.all = tools(tools);
    }

    /** Every tool, as the MCP server offers them. */
    public List<BoardTool> all() {
        return this.all;
    }

    /**
     * The tools for work on one board only: {@code boardId} is gone from their
     * schemas and filled in here, and the list of boards is left out, so that
     * whoever calls them cannot reach another board.
     */
    public List<BoardTool> forBoard(UUID boardId) {
        List<BoardTool> bound = new ArrayList<>();
        for (BoardTool tool : this.all) {
            if (tool.name().equals("list_boards")) {
                continue;
            }
            ObjectNode schema = tool.schema().deepCopy();
            ((ObjectNode) schema.get("properties")).remove("boardId");
            ArrayNode required = schema.putArray("required");
            for (JsonNode name : tool.schema().path("required")) {
                if (!name.asString().equals("boardId")) {
                    required.add(name.asString());
                }
            }
            plain(schema);
            String description = tool.name().equals("search_elements")
                    ? "Elements on this board whose text, label or title contains all words of the query. At most 100 hits."
                    : tool.description();
            bound.add(new BoardTool(tool.name(), tool.title(), description, schema, tool.readOnly(),
                    tool.destructive(), (bearer, args) -> {
                        ObjectNode own = args != null && args.isObject() ? ((ObjectNode) args).deepCopy()
                                : JSON.createObjectNode();
                        own.put("boardId", boardId.toString());
                        return tool.handler().apply(bearer, own);
                    }));
        }
        return List.copyOf(bound);
    }

    /**
     * Makes a schema plain: every {@code $ref} becomes a copy of what it names and {@code $defs} goes. Not every
     * model provider takes references in the schema of a tool; Gemini refuses them.
     */
    static void plain(ObjectNode schema) {
        JsonNode defs = schema.remove("$defs");
        if (defs != null) {
            inline(schema, defs);
        }
        wordedNumbers(schema);
    }

    /** Gemini takes a fixed choice of values for text only: a choice of numbers moves into the description. */
    private static void wordedNumbers(JsonNode node) {
        if (node instanceof ObjectNode object) {
            String type = object.path("type").asString("");
            if (object.path("enum").isArray() && (type.equals("integer") || type.equals("number"))) {
                List<String> values = new ArrayList<>();
                object.remove("enum").forEach((value) -> values.add(value.asString()));
                String description = object.path("description").asString("");
                object.put("description",
                        (description.isEmpty() ? "" : description + " ") + "One of " + String.join(", ", values) + ".");
            }
            object.forEach(BoardToolCatalog::wordedNumbers);
        }
        else if (node instanceof ArrayNode array) {
            array.forEach(BoardToolCatalog::wordedNumbers);
        }
    }

    private static void inline(JsonNode node, JsonNode defs) {
        if (node instanceof ObjectNode object) {
            for (String name : List.copyOf(object.propertyNames())) {
                JsonNode value = object.get(name);
                String ref = value.path("$ref").asString("");
                if (ref.startsWith("#/$defs/") && defs.has(ref.substring(8))) {
                    // The shared parts hold no references themselves.
                    object.set(name, defs.get(ref.substring(8)).deepCopy());
                }
                else {
                    inline(value, defs);
                }
            }
        }
        else if (node instanceof ArrayNode array) {
            array.forEach((value) -> inline(value, defs));
        }
    }

    private static List<BoardTool> tools(BoardTools tools) {
        return List.of(
                tool("list_boards", "List boards", "The boards you can open, with your role on each.",
                        "{}", true, false, (bearer, args) -> tools.listBoards(bearer)),
                tool("read_board", "Read a board", """
                        What is on a board: every element with id, type, position and size, text, colour, \
                        connections of arrows, lock and group. At most 1000 elements; give an area or types \
                        to read part of a large board. %s""".formatted(COORDINATES), """
                        {%s,
                         "area": {"type": "object", "description": "Only elements overlapping this rectangle.",
                                  "properties": {"x": {"type": "number"}, "y": {"type": "number"},
                                                 "w": {"type": "number"}, "h": {"type": "number"}},
                                  "required": ["x", "y", "w", "h"]},
                         "types": {"type": "array", "items": {"type": "string"},
                                   "description": "Only these types, such as note, shape, text, line."}}
                        """.formatted(BOARD_ID), true, false, tools::readBoard),
                tool("search_elements", "Search elements", """
                        Elements whose text, label or title contains all words of the query, on one board or, \
                        without boardId, on all your boards. At most 100 hits.""", """
                        {"query": {"type": "string"},
                         "boardId": {"type": "string", "description": "Optional: only this board."}}
                        """, true, false, tools::searchElements),
                tool("create_elements", "Create elements", """
                        Creates up to 200 sticky notes, shapes, free texts and arrows in one step. Elements \
                        without x and y are placed in free space to the right of what is on the board. Give \
                        elements a ref to connect arrows to them in the same call; arrows can also connect to \
                        ids of existing elements. An arrow end without side docks at the side facing the other \
                        end. %s %s %s""".formatted(COORDINATES, COLOURS, FORMAT), """
                        {%s,
                         "elements": {"type": "array", "maxItems": 200, "items": {"type": "object",
                           "properties": {
                             "type": {"type": "string", "enum": ["note", "shape", "text", "arrow", "line"]},
                             "ref": {"type": "string", "description": "Your own name for it, to connect arrows."},
                             "text": {"type": "string"},
                             "color": {"type": "string"},
                             "x": {"type": "number"}, "y": {"type": "number"},
                             "w": {"type": "number"}, "h": {"type": "number"},
                             "rotation": {"type": "number", "description": "Degrees, clockwise."},
                             "shape": {"type": "string", "enum": ["rectangle", "ellipse", "diamond"]},
                             "fill": {"type": "boolean"},
                             "fillOpacity": {"type": "integer", "enum": [20, 40, 60, 80, 100]},
                             "size": {"type": "string", "enum": ["s", "m", "l"],
                                      "description": "Size of a free text."},
                             "align": {"type": "string", "enum": ["left", "center", "right"],
                                       "description": "Text in a shape, horizontally."},
                             "valign": {"type": "string", "enum": ["top", "middle", "bottom"],
                                        "description": "Text in a shape, vertically."},
                             "font": {"type": "string", "enum": ["sans", "serif", "mono", "hand"],
                                      "description": "Font of the text in a shape."},
                             "textSize": {"type": "string", "enum": ["s", "m", "l", "xl"],
                                          "description": "Size of the text in a shape."},
                             "bold": {"type": "boolean"}, "italic": {"type": "boolean"},
                             "underline": {"type": "boolean"}, "strike": {"type": "boolean"},
                             "from": {"$ref": "#/$defs/end"}, "to": {"$ref": "#/$defs/end"},
                             "label": {"type": "string", "description": "Words on an arrow, up to 200 characters."},
                             "heads": {"type": "string", "enum": ["end", "start", "both", "none"]},
                             "route": {"type": "string", "enum": ["straight", "elbow", "curved"]},
                             "dash": {"type": "string", "enum": ["solid", "dashed", "dotted"]}},
                           "required": ["type"]}}}
                        """.formatted(BOARD_ID), false, false, tools::createElements),
                tool("update_elements", "Change elements", """
                        Changes the given fields of up to 200 elements in one step: text, colour, position, \
                        size, rotation, shape, text size, the text format of shapes, and for arrows label, ends, \
                        heads, route and dash. Locked elements cannot be changed here. \
                        %s %s %s""".formatted(COORDINATES, COLOURS, FORMAT), """
                        {%s,
                         "elements": {"type": "array", "maxItems": 200, "items": {"type": "object",
                           "properties": {
                             "id": {"type": "string"}, "text": {"type": "string"}, "color": {"type": "string"},
                             "x": {"type": "number"}, "y": {"type": "number"},
                             "w": {"type": "number"}, "h": {"type": "number"}, "rotation": {"type": "number"},
                             "shape": {"type": "string"}, "fill": {"type": "boolean"},
                             "fillOpacity": {"type": "integer"}, "size": {"type": "string"},
                             "align": {"type": "string", "enum": ["left", "center", "right"],
                                       "description": "Text in a shape, horizontally."},
                             "valign": {"type": "string", "enum": ["top", "middle", "bottom"],
                                        "description": "Text in a shape, vertically."},
                             "font": {"type": "string", "enum": ["sans", "serif", "mono", "hand"],
                                      "description": "Font of the text in a shape."},
                             "textSize": {"type": "string", "enum": ["s", "m", "l", "xl"],
                                          "description": "Size of the text in a shape."},
                             "bold": {"type": "boolean"}, "italic": {"type": "boolean"},
                             "underline": {"type": "boolean"}, "strike": {"type": "boolean"},
                             "label": {"type": "string"}, "from": {"$ref": "#/$defs/end"},
                             "to": {"$ref": "#/$defs/end"}, "heads": {"type": "string"},
                             "route": {"type": "string"}, "dash": {"type": "string"}},
                           "required": ["id"]}}}
                        """.formatted(BOARD_ID), false, false, tools::updateElements),
                tool("delete_elements", "Delete elements", """
                        Deletes up to 200 elements. Locked elements cannot be deleted. People on the board can \
                        bring them back with undo or the board's history.""", """
                        {%s, "ids": {"type": "array", "maxItems": 200, "items": {"type": "string"}}}
                        """.formatted(BOARD_ID), false, true, tools::deleteElements),
                tool("group_elements", "Group elements", """
                        Puts elements into one new group, so that they move together. Elements already in a \
                        group leave it. Mind map topics and locked elements cannot be grouped.""", """
                        {%s, "ids": {"type": "array", "minItems": 2, "maxItems": 200, "items": {"type": "string"}}}
                        """.formatted(BOARD_ID), false, false, tools::groupElements),
                tool("ungroup_elements", "Ungroup elements", """
                        Dissolves the groups the given elements are in; all members of those groups become \
                        single elements. Stacks of sticky notes stay.""", """
                        {%s, "ids": {"type": "array", "maxItems": 200, "items": {"type": "string"}}}
                        """.formatted(BOARD_ID), false, false, tools::ungroupElements),
                tool("lock_elements", "Lock or unlock elements", """
                        Locks elements against changes, or unlocks them, and changes nothing else. Unlock only \
                        when the person asked for these elements to be unlocked, never just because another \
                        change was refused.""", """
                        {%s, "ids": {"type": "array", "maxItems": 200, "items": {"type": "string"}},
                         "locked": {"type": "boolean", "description": "true locks, false unlocks."}}
                        """.formatted(BOARD_ID), false, false, tools::lockElements),
                tool("arrange_elements", "Arrange elements", """
                        Lines up elements in the given order in a row, a column or a grid, starting at the top \
                        left of where they are now, with a gap between them (24 if not given).""", """
                        {%s, "ids": {"type": "array", "maxItems": 200, "items": {"type": "string"}},
                         "layout": {"type": "string", "enum": ["row", "column", "grid"]},
                         "columns": {"type": "integer", "minimum": 1, "description": "For a grid."},
                         "gap": {"type": "number", "minimum": 0}}
                        """.formatted(BOARD_ID), false, false, tools::arrangeElements));
    }

    private static BoardTool tool(String name, String title, String description, String properties, boolean readOnly,
            boolean destructive, BiFunction<Bearer, JsonNode, ObjectNode> call) {
        ObjectNode schema = JSON.createObjectNode().put("type", "object");
        JsonNode props = JSON.readTree(properties);
        schema.set("properties", props);
        var required = schema.putArray("required");
        if (props.has("boardId") && !name.equals("search_elements")) {
            required.add("boardId");
        }
        for (String field : List.of("elements", "ids", "query", "locked")) {
            if (props.has(field)) {
                required.add(field);
            }
        }
        if (name.equals("create_elements") || name.equals("update_elements")) {
            schema.set("$defs", JSON.readTree("""
                    {"end": {"type": "object", "description": "An element (id or ref, optionally a side) or a point.",
                      "properties": {"element": {"type": "string"}, "ref": {"type": "string"},
                                     "side": {"type": "string", "enum": ["top", "right", "bottom", "left"]},
                                     "x": {"type": "number"}, "y": {"type": "number"}}}}
                    """));
        }
        return new BoardTool(name, title, description.strip(), schema, readOnly, destructive, call);
    }
}
