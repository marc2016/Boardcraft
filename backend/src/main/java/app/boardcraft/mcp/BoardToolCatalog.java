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

    private static final String SPECIAL = """
            Special elements: icon (icon: a name from search_icons, color), emoji (emoji), timer (label, seconds, \
            mode), parking (a parking lot for open points: label), pad (a pad of sticky notes: color), dotpool \
            (dots to vote with: colors, named), mood (a mood meter: named), inbox (notes from guests: label), todo \
            (title, entries), image (url: an https address of a PNG, JPEG, GIF, WebP or SVG, at most 5 per call) and \
            video (url: a YouTube or Vimeo link). Mind maps and tables have tools of their own.""";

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

    BoardToolCatalog(BoardTools tools, StructureTools structures) {
        this.all = tools(tools, structures);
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

    private static List<BoardTool> tools(BoardTools tools, StructureTools structures) {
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
                        Creates up to 200 sticky notes, shapes, free texts, arrows and special elements in one \
                        step. Elements without x and y are placed in free space to the right of what is on the \
                        board. Give elements a ref to connect arrows to them in the same call; arrows can also \
                        connect to ids of existing elements. An arrow end without side docks at the side facing \
                        the other end. %s %s %s %s""".formatted(COORDINATES, COLOURS, FORMAT, SPECIAL), """
                        {%s,
                         "elements": {"type": "array", "maxItems": 200, "items": {"type": "object",
                           "properties": {
                             "type": {"type": "string", "enum": ["note", "shape", "text", "arrow", "line", "icon",
                                      "emoji", "timer", "parking", "pad", "dotpool", "mood", "inbox", "todo",
                                      "image", "video"]},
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
                             "label": {"type": "string",
                                       "description": "Words on an arrow, a timer, a parking lot or an inbox."},
                             "icon": {"type": "string", "description": "Name of an icon, from search_icons."},
                             "emoji": {"type": "string", "description": "The emoji character itself."},
                             "seconds": {"type": "integer", "description": "Length of a timer."},
                             "mode": {"type": "string", "enum": ["countdown", "stopwatch"]},
                             "colors": {"type": "array", "items": {"type": "string"},
                                        "description": "Dot colours of a dot pool."},
                             "named": {"type": "boolean",
                                       "description": "Dot pool or mood meter that shows who voted."},
                             "title": {"type": "string", "description": "Title of a to-do list or a video."},
                             "entries": {"type": "array", "items": {"type": "string"},
                                         "description": "Entries of a new to-do list."},
                             "hideDone": {"type": "boolean"},
                             "url": {"type": "string", "description": "Address of an image or a video."},
                             "together": {"type": "boolean",
                                          "description": "A video that plays for everybody at once."},
                             "heads": {"type": "string", "enum": ["end", "start", "both", "none"]},
                             "route": {"type": "string", "enum": ["straight", "elbow", "curved"]},
                             "dash": {"type": "string", "enum": ["solid", "dashed", "dotted"]}},
                           "required": ["type"]}}}
                        """.formatted(BOARD_ID), false, false, tools::createElements),
                tool("update_elements", "Change elements", """
                        Changes the given fields of up to 200 elements in one step: text, colour, position, \
                        size, rotation, shape, text size, the text format of shapes, and for arrows label, ends, \
                        heads, route and dash; of special elements label, title, icon, emoji, seconds, mode, \
                        colors, named and hideDone, and of mind map topics text, color, icon and emoji. Locked \
                        elements cannot be changed here. %s %s %s""".formatted(COORDINATES, COLOURS, FORMAT), """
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
                             "icon": {"type": "string"}, "emoji": {"type": "string"},
                             "seconds": {"type": "integer"}, "mode": {"type": "string"},
                             "colors": {"type": "array", "items": {"type": "string"}},
                             "named": {"type": "boolean"}, "title": {"type": "string"},
                             "hideDone": {"type": "boolean"},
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
                        """.formatted(BOARD_ID), false, false, tools::arrangeElements),
                tool("order_elements", "Bring to front or send to back", """
                        Brings elements to the front of the board or sends them behind everything else; among \
                        themselves they keep their order. Locked elements keep their place. Send a shape that \
                        frames other elements to the back.""", """
                        {%s, "ids": {"type": "array", "maxItems": 200, "items": {"type": "string"}},
                         "to": {"type": "string", "enum": ["front", "back"]}}
                        """.formatted(BOARD_ID), false, false, tools::orderElements),
                tool("duplicate_elements", "Duplicate elements", """
                        Copies elements with their content, once or up to 20 times. Copy number k lies k times \
                        dx and dy from the original (24 and 24 if neither is given). Copies are unlocked; lines \
                        between copied elements join the copies; groups become groups of their own; a topic \
                        brings its branch and a table its notes; sticky notes keep their reactions. The result \
                        names the original of each copy in copyOf. At most 200 new elements per call.""", """
                        {%s, "ids": {"type": "array", "maxItems": 200, "items": {"type": "string"}},
                         "copies": {"type": "integer", "minimum": 1, "maximum": 20},
                         "dx": {"type": "number"}, "dy": {"type": "number"}}
                        """.formatted(BOARD_ID), false, false, tools::duplicateElements),
                tool("search_icons", "Search icons", """
                        Names of icons that match the words of the query, for icon elements and marks of mind \
                        map topics. Icon names are English.""", """
                        {"query": {"type": "string"}}
                        """, true, false, tools::searchIcons),
                tool("create_mind_map", "Create a mind map", """
                        Creates a mind map from a tree of topics and lays it out. Topics are objects with text, \
                        optionally color, mark (an emoji or the name of an icon) and children. At most 200 \
                        topics and 8 levels. Without x and y the map is placed in free space.""", """
                        {%s,
                         "centre": {"$ref": "#/$defs/topic"},
                         "x": {"type": "number"}, "y": {"type": "number"}}
                        """.formatted(BOARD_ID), false, false, structures::createMindMap),
                tool("add_topics", "Add topics to a mind map", """
                        Adds topics, with their own children, below a topic of an existing mind map and lays \
                        the map out again. Change the text of a topic with update_elements, remove topics with \
                        delete_elements.""", """
                        {%s,
                         "parent": {"type": "string", "description": "Id of the topic to add below."},
                         "topics": {"type": "array", "items": {"$ref": "#/$defs/topic"}}}
                        """.formatted(BOARD_ID), false, false, structures::addTopics),
                tool("create_table", "Create a table", """
                        Creates a table to sort sticky notes into: named columns, optionally named rows, and \
                        new sticky notes in its cells. Columns and rows are named in cells by their position \
                        from 1 or their name. Without x and y the table is placed in free space.""", """
                        {%s,
                         "columns": {"type": "array", "minItems": 1, "items": {"type": "string"},
                                     "description": "Names of the columns."},
                         "rows": {"type": "array", "items": {"type": "string"},
                                  "description": "Names of the rows; leave out for a table of columns only."},
                         "color": {"type": "string"},
                         "cells": {"type": "array", "items": {"type": "object", "properties": {
                             "column": {"type": "string"}, "row": {"type": "string"},
                             "notes": {"type": "array", "items": {"type": "object", "properties": {
                                 "text": {"type": "string"}, "color": {"type": "string"}}}}},
                           "required": ["column", "notes"]}},
                         "x": {"type": "number"}, "y": {"type": "number"}}
                        """.formatted(BOARD_ID), false, false, structures::createTable),
                tool("sort_into_table", "Sort sticky notes into a table", """
                        Moves existing sticky notes into cells of a table, in the given order. Columns and rows \
                        are named by their position from 1, their name or their id.""", """
                        {%s,
                         "table": {"type": "string", "description": "Id of the table."},
                         "notes": {"type": "array", "maxItems": 200, "items": {"type": "object", "properties": {
                             "id": {"type": "string"}, "column": {"type": "string"}, "row": {"type": "string"}},
                           "required": ["id", "column"]}}}
                        """.formatted(BOARD_ID), false, false, structures::sortIntoTable),
                tool("change_table", "Change a table", """
                        Renames, adds and removes columns and rows of a table. The sticky notes of a removed \
                        column or row stay on the board next to the table.""", """
                        {%s,
                         "table": {"type": "string", "description": "Id of the table."},
                         "rename": {"type": "array", "items": {"type": "object", "properties": {
                             "column": {"type": "string"}, "row": {"type": "string"},
                             "name": {"type": "string"}}, "required": ["name"]}},
                         "remove": {"type": "array", "items": {"type": "object", "properties": {
                             "column": {"type": "string"}, "row": {"type": "string"}}}},
                         "addColumns": {"type": "array", "items": {"type": "string"}},
                         "addRows": {"type": "array", "items": {"type": "string"}}}
                        """.formatted(BOARD_ID), false, false, structures::changeTable),
                tool("change_todo_list", "Change a to-do list", """
                        Adds, writes, ticks, unticks, removes and moves entries of a to-do list, in the given \
                        order. Entries are named by their id, as read_board gives them. On a locked list \
                        entries can only be ticked and unticked.""", """
                        {%s,
                         "list": {"type": "string", "description": "Id of the to-do list."},
                         "ops": {"type": "array", "minItems": 1, "maxItems": 200, "items": {"type": "object",
                           "properties": {
                             "op": {"type": "string",
                                    "enum": ["add", "write", "tick", "untick", "remove", "move"]},
                             "entry": {"type": "string", "description": "Id of the entry; not for add."},
                             "text": {"type": "string"},
                             "after": {"type": "string",
                                       "description": "Id of the entry to put it after; for add and move."}},
                           "required": ["op"]}}}
                        """.formatted(BOARD_ID), false, false, structures::changeTodoList));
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
        for (String field : List.of("elements", "ids", "query", "locked", "centre", "parent", "topics", "columns",
                "table", "notes", "list", "ops", "to")) {
            if (props.has(field) && !(field.equals("columns") && name.equals("arrange_elements"))) {
                required.add(field);
            }
        }
        if (name.equals("create_mind_map") || name.equals("add_topics")) {
            // Children are topics again; three levels are spelled out, deeper ones follow the same form.
            String leaf = """
                    {"type": "object", "properties": {"text": {"type": "string"}, "color": {"type": "string"},
                      "mark": {"type": "string", "description": "An emoji, or the name of an icon."},
                      "children": {"type": "array", "items": {"type": "object",
                        "description": "A topic of the same form, with children of its own."}}},
                     "required": ["text"]}""";
            ObjectNode topic = (ObjectNode) JSON.readTree(leaf);
            ObjectNode second = (ObjectNode) JSON.readTree(leaf);
            ((ObjectNode) second.get("properties").get("children")).set("items", JSON.readTree(leaf));
            ((ObjectNode) topic.get("properties").get("children")).set("items", second);
            topic.put("description", "A topic: text, optionally color, mark and children.");
            schema.putObject("$defs").set("topic", topic);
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
