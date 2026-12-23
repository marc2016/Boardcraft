package app.boardcraft.publicapi;

import java.net.URI;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.boards.Board;
import app.boardcraft.boards.Role;
import app.boardcraft.mcp.AccessTokens;
import app.boardcraft.mcp.Bearer;
import app.boardcraft.mcp.BoardToolCatalog;
import app.boardcraft.mcp.BoardToolCatalog.BoardTool;
import app.boardcraft.mcp.BoardTools;
import app.boardcraft.mcp.BoardTools.ToolError;
import app.boardcraft.mcp.Scopes;
import app.boardcraft.whiteboard.BoardElements;
import app.boardcraft.whiteboard.Element;

/**
 * The public REST API. Every call goes through the same board tools as the
 * MCP server, so that rights, locks, limits and the live broadcast are the same.
 */
@RestController
@RequestMapping(PublicApiConfiguration.PREFIX)
@SecurityRequirement(name = PublicApiDocs.BEARER)
class PublicApiController {

    /** At most this many ids in one delete by query. */
    static final int MOST_IDS = 200;

    /** Changed elements one read by {@code changedSince} returns. */
    static final int MOST_CHANGED = 1_000;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final BoardToolCatalog catalog;

    private final BoardTools tools;

    private final BoardElements elements;

    private final AccessTokens tokens;

    private final JdbcClient jdbc;

    private final Clock clock;

    /** The fields an element may have when it is created and when it is changed, from the tools' schemas. */
    private final Set<String> createFields;

    private final Set<String> changeFields;

    PublicApiController(BoardToolCatalog catalog, BoardTools tools, BoardElements elements, AccessTokens tokens,
            JdbcClient jdbc, Clock clock) {
        this.clock = clock;
        this.catalog = catalog;
        this.tools = tools;
        this.elements = elements;
        this.tokens = tokens;
        this.jdbc = jdbc;
        this.createFields = fields(catalog.named("create_elements"));
        this.changeFields = fields(catalog.named("update_elements"));
    }

    // ---- The token ---------------------------------------------------------------------

    record Me(@Schema(description = "The person the token acts for.") String name,
            @Schema(description = "The token's name, or the app it was granted to.") String token,
            @Schema(description = "boards:read, and boards:write when the token may change boards.") List<String> scopes,
            @Schema(description = "When the token stops working; null if never.") Instant expiresAt,
            @Schema(description = "The one board the token is limited to; null for every board of the person.") BoardRef board) {
    }

    record BoardRef(UUID id, String name) {
    }

    @Operation(summary = "Who the token is", tags = "Token",
            description = "The person the token acts for, its scopes, its expiry and the board it is limited to.")
    @GetMapping("/me")
    Me me(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer) {
        AccessTokens.About about = this.tokens.about(bearer.tokenId()).orElseThrow();
        return new Me(about.accountName(), about.name(), Scopes.SUPPORTED.stream()
            .filter((scope) -> bearer.scopes().contains(scope) && !scope.equals(Scopes.OFFLINE))
            .toList(), about.expiresAt(),
                about.boardId() != null ? new BoardRef(about.boardId(), about.boardName()) : null);
    }

    // ---- Boards ------------------------------------------------------------------------

    @Operation(summary = "List boards", tags = "Boards", description = """
            The boards the token reaches, the one edited last first: with id, name, the person's role, owner and \
            time of the last edit. A board token lists only its board.""")
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "BoardList")))
    @GetMapping("/boards")
    ObjectNode boards(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @Parameter(description = "Only boards whose name contains all these words.") @RequestParam(required = false) String search) {
        ObjectNode args = JSON.createObjectNode();
        if (search != null) {
            args.put("search", search);
        }
        return call(bearer, "list_boards", args);
    }

    record NewBoard(@Schema(description = "The name of the new board.", requiredMode = Schema.RequiredMode.REQUIRED,
            maxLength = 200) String name) {
    }

    @Operation(summary = "Create a board", tags = "Boards", description = """
            Creates an empty board that the person owns, at the top level of their boards. Needs boards:write and \
            a token for every board.""")
    @ApiResponse(responseCode = "201", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "CreatedBoard")))
    @PostMapping("/boards")
    ResponseEntity<ObjectNode> createBoard(
            @Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @org.springframework.web.bind.annotation.RequestBody NewBoard body) {
        ObjectNode result = call(bearer, "create_board", JSON.createObjectNode().put("name", body.name()));
        String id = result.path("created").path("id").asString();
        return ResponseEntity.created(URI.create(PublicApiConfiguration.PREFIX + "/boards/" + id))
            .body((ObjectNode) result.get("created"));
    }

    @Operation(summary = "Read a board", tags = "Boards", description = """
            The board's name, the person's role, how many elements of which type it holds and the rectangle around \
            them. The elements themselves come from the elements of the board.""")
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "BoardDetails")))
    @GetMapping("/boards/{boardId}")
    ObjectNode board(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId) {
        ObjectNode result = call(bearer, "read_board", boardArgs(boardId).put("offset", Integer.MAX_VALUE));
        result.remove("elements");
        result.remove("leftOut");
        result.remove("nextOffset");
        result.remove("note");
        return result;
    }

    // ---- Elements ----------------------------------------------------------------------

    @Operation(summary = "Read elements", tags = "Elements", description = """
            The elements of a board, at most 1000 at a time: with id, type, position and size, text, colour, the \
            ends of arrows, lock and group. Filter by type, by an area, by text or by the time of the last change. \
            When more match, the answer says so with nextOffset: read on with that offset. With q, at most 100 \
            hits are listed. With changedSince, the answer lists the elements changed after that time and the ids \
            of the elements deleted since then, at most 1000; the time of the answer is the changedSince of the \
            next call.""")
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "ElementPage")))
    @GetMapping("/boards/{boardId}/elements")
    ObjectNode elements(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId,
            @Parameter(description = "Only these types, such as note, shape, text, line. Repeat or separate with commas.") @RequestParam(required = false) List<String> type,
            @Parameter(description = "Only elements overlapping this rectangle: x,y,w,h in board units.", example = "0,0,1200,800") @RequestParam(required = false) String area,
            @Parameter(description = "Only elements whose text, label or title contains all these words.") @RequestParam(required = false) String q,
            @Parameter(description = "Only elements changed after this time (ISO 8601), and the ids of those deleted since.") @RequestParam(required = false) String changedSince,
            @Parameter(description = "Skip this many matching elements: the nextOffset of the answer before.") @RequestParam(required = false) Integer offset) {
        Set<String> types = new HashSet<>();
        if (type != null) {
            type.forEach((one) -> List.of(one.split(",")).forEach((part) -> {
                if (!part.isBlank()) {
                    types.add(part.strip());
                }
            }));
        }
        if (changedSince != null) {
            return changed(bearer, boardId, since(changedSince), types);
        }
        if (q != null) {
            ObjectNode found = call(bearer, "search_elements", boardArgs(boardId).put("query", q));
            ObjectNode result = JSON.createObjectNode();
            ArrayNode list = result.putArray("elements");
            for (JsonNode hit : found.path("hits")) {
                if (types.isEmpty() || types.contains(hit.path("type").asString())) {
                    ObjectNode one = ((ObjectNode) hit).deepCopy();
                    one.remove("boardId");
                    one.remove("boardName");
                    list.add(one);
                }
            }
            if (found.has("note")) {
                result.put("note", found.get("note").asString());
            }
            return result;
        }
        ObjectNode args = boardArgs(boardId);
        if (!types.isEmpty()) {
            ArrayNode list = args.putArray("types");
            types.forEach(list::add);
        }
        if (area != null) {
            args.set("area", area(area));
        }
        if (offset != null) {
            args.put("offset", offset);
        }
        // The API lists elements, each with its id: the strokes of a drawing one by one.
        args.put("strokes", true);
        ObjectNode read = call(bearer, "read_board", args);
        ObjectNode result = JSON.createObjectNode();
        result.set("elements", read.get("elements"));
        if (read.has("nextOffset")) {
            result.put("leftOut", read.get("leftOut").asInt());
            result.put("nextOffset", read.get("nextOffset").asInt());
        }
        return result;
    }

    @Operation(summary = "Read one element", tags = "Elements")
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "Element")))
    @GetMapping("/boards/{boardId}/elements/{elementId}")
    ObjectNode element(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId, @PathVariable UUID elementId) {
        return BoardTools.summary(existing(bearer, boardId, elementId, Role.VIEWER));
    }

    @Operation(summary = "Create elements", tags = "Elements", description = """
            Creates up to 200 sticky notes, shapes, free texts, arrows and special elements in one step, all or \
            none. Elements without x and y are placed in free space to the right of what is on the board. Give \
            elements a ref to connect arrows to them in the same request; arrows can also connect to ids of \
            existing elements. Everybody who has the board open sees them at once. Needs boards:write.""")
    @RequestBody(content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "NewElements")))
    @ApiResponse(responseCode = "201", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "CreatedElements")))
    @PostMapping("/boards/{boardId}/elements")
    ResponseEntity<ObjectNode> create(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId, @org.springframework.web.bind.annotation.RequestBody JsonNode body) {
        JsonNode list = elementList(body, this.createFields);
        ObjectNode result = call(bearer, "create_elements", boardArgs(boardId).set("elements", list));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @Operation(summary = "Change elements", tags = "Elements", description = """
            Changes the given fields of up to 200 elements in one step, all or none: text, colour, position, size, \
            rotation, shape, the text format of shapes, the ends and label of arrows and the fields of special \
            elements. Fields left out stay as they are. Locked elements cannot be changed. Needs boards:write.""")
    @RequestBody(content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "ElementChanges")))
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "ChangedElements")))
    @PatchMapping("/boards/{boardId}/elements")
    ObjectNode change(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId, @org.springframework.web.bind.annotation.RequestBody JsonNode body) {
        JsonNode list = elementList(body, this.changeFields);
        return call(bearer, "update_elements", boardArgs(boardId).set("elements", list));
    }

    @Operation(summary = "Change one element", tags = "Elements", description = """
            Changes the given fields of one element; fields left out stay as they are. Needs boards:write.""")
    @RequestBody(content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "ElementChange")))
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "Element")))
    @PatchMapping("/boards/{boardId}/elements/{elementId}")
    ObjectNode changeOne(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId, @PathVariable UUID elementId,
            @org.springframework.web.bind.annotation.RequestBody JsonNode body) {
        existing(bearer, boardId, elementId, Role.EDITOR);
        if (body == null || !body.isObject()) {
            throw new ToolError("Send the fields to change as a JSON object.");
        }
        ObjectNode change = ((ObjectNode) body).deepCopy().put("id", elementId.toString());
        JsonNode list = elementList(JSON.createArrayNode().add(change), this.changeFields);
        ObjectNode result = call(bearer, "update_elements", boardArgs(boardId).set("elements", list));
        JsonNode changed = result.path("updated").path(0);
        return changed.isObject() ? (ObjectNode) changed : result;
    }

    @Operation(summary = "Delete elements", tags = "Elements", description = """
            Deletes up to 200 elements, all or none. Locked elements cannot be deleted. People on the board can \
            bring them back with undo or the board's history. Needs boards:write.""")
    @ApiResponse(responseCode = "200", content = @Content(schema = @Schema(ref = PublicApiDocs.SCHEMAS + "DeletedElements")))
    @DeleteMapping("/boards/{boardId}/elements")
    ObjectNode delete(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId,
            @Parameter(description = "The ids of the elements. Repeat or separate with commas.", required = true) @RequestParam List<String> ids) {
        ArrayNode list = JSON.createArrayNode();
        ids.forEach((one) -> List.of(one.split(",")).forEach((part) -> {
            if (!part.isBlank()) {
                list.add(part.strip());
            }
        }));
        if (list.isEmpty() || list.size() > MOST_IDS) {
            throw new ToolError("Give from 1 to %d ids.".formatted(MOST_IDS));
        }
        return call(bearer, "delete_elements", boardArgs(boardId).set("ids", list));
    }

    @Operation(summary = "Delete one element", tags = "Elements", description = "Needs boards:write.")
    @ApiResponse(responseCode = "204")
    @DeleteMapping("/boards/{boardId}/elements/{elementId}")
    ResponseEntity<Void> deleteOne(@Parameter(hidden = true) @RequestAttribute(PublicApiFilter.BEARER) Bearer bearer,
            @PathVariable UUID boardId, @PathVariable UUID elementId) {
        existing(bearer, boardId, elementId, Role.EDITOR);
        call(bearer, "delete_elements", boardArgs(boardId).set("ids", JSON.createArrayNode().add(elementId.toString())));
        return ResponseEntity.noContent().build();
    }

    // ---- Tools -------------------------------------------------------------------------

    /** Described one by one in {@link PublicApiDocs}, with the schema of each tool. */
    @Operation(hidden = true)
    @PostMapping("/tools/{name}")
    ObjectNode tool(@RequestAttribute(PublicApiFilter.BEARER) Bearer bearer, @PathVariable String name,
            @org.springframework.web.bind.annotation.RequestBody(required = false) JsonNode body) {
        BoardTool tool = this.catalog.all()
            .stream()
            .filter((one) -> one.name().equals(name))
            .findFirst()
            .orElseThrow(() -> new ToolError(ToolError.Kind.NOT_FOUND, "There is no tool named %s.".formatted(name)));
        JsonNode args = body == null || body.isNull() ? JSON.createObjectNode() : body;
        if (!args.isObject()) {
            throw new ToolError("Send the arguments as a JSON object.");
        }
        return tool.call(bearer, args);
    }

    // ---- Shared ------------------------------------------------------------------------

    private ObjectNode call(Bearer bearer, String tool, JsonNode args) {
        return this.catalog.named(tool).call(bearer, args);
    }

    private static ObjectNode boardArgs(UUID boardId) {
        return JSON.createObjectNode().put("boardId", boardId.toString());
    }

    private Element existing(Bearer bearer, UUID boardId, UUID elementId, Role minimum) {
        Board board = this.tools.board(bearer, boardArgs(boardId), minimum);
        return this.elements.of(board.id())
            .stream()
            .filter((element) -> element.id().equals(elementId))
            .findFirst()
            .orElseThrow(() -> new ToolError(ToolError.Kind.NOT_FOUND, "Element not found."));
    }

    /** What changed on a board after a time: elements as they are now, and the ids of those deleted. */
    private ObjectNode changed(Bearer bearer, UUID boardId, Instant since, Set<String> types) {
        Board board = this.tools.board(bearer, boardArgs(boardId), Role.VIEWER);
        Instant now = this.clock.instant();
        record Change(UUID id, boolean deleted) {
        }
        List<Change> changes = this.jdbc.sql("""
                SELECT id, deleted FROM board_elements
                WHERE board_id = ? AND updated_at > ? AND updated_at <= ?
                ORDER BY updated_at, id
                """)
            .params(board.id(), Timestamp.from(since), Timestamp.from(now))
            .query((rs, row) -> new Change(rs.getObject("id", UUID.class), rs.getBoolean("deleted")))
            .list();
        Map<UUID, Element> live = new java.util.HashMap<>();
        this.elements.of(board.id()).forEach((element) -> live.put(element.id(), element));
        ObjectNode result = JSON.createObjectNode().put("until", now.toString());
        ArrayNode list = result.putArray("elements");
        ArrayNode deleted = result.putArray("deleted");
        int left = 0;
        for (Change change : changes) {
            Element element = live.get(change.id());
            if (change.deleted() || element == null) {
                deleted.add(change.id().toString());
                continue;
            }
            if (!types.isEmpty() && !types.contains(element.type())) {
                continue;
            }
            if (list.size() >= MOST_CHANGED) {
                left++;
                continue;
            }
            list.add(BoardTools.summary(element));
        }
        if (left > 0) {
            result.put("leftOut", left);
            result.put("note", "%d more elements changed. Read the board without changedSince.".formatted(left));
        }
        return result;
    }

    private static Instant since(String value) {
        try {
            return Instant.parse(value);
        }
        catch (DateTimeParseException ex) {
            try {
                return java.time.OffsetDateTime.parse(value).toInstant();
            }
            catch (DateTimeParseException again) {
                throw new ToolError("changedSince has to be a time in ISO 8601, such as 2026-12-22T08:00:00Z.");
            }
        }
    }

    private static ObjectNode area(String value) {
        String[] parts = value.split(",");
        if (parts.length != 4) {
            throw new ToolError("area has to be x,y,w,h.");
        }
        try {
            return JSON.createObjectNode()
                .put("x", Double.parseDouble(parts[0].strip()))
                .put("y", Double.parseDouble(parts[1].strip()))
                .put("w", Double.parseDouble(parts[2].strip()))
                .put("h", Double.parseDouble(parts[3].strip()));
        }
        catch (NumberFormatException ex) {
            throw new ToolError("area has to be four numbers: x,y,w,h.");
        }
    }

    /**
     * The elements of a request: {@code {"elements": [...]}}, a list, or one element. Unknown fields are refused,
     * so that a misspelt field does not vanish without a word.
     */
    private static JsonNode elementList(JsonNode body, Set<String> allowed) {
        JsonNode list = body != null && body.isObject() && body.has("elements") ? body.get("elements")
                : body != null && body.isArray() ? body
                        : body != null && body.isObject() ? JSON.createArrayNode().add(body) : null;
        if (list == null || !list.isArray() || list.isEmpty()) {
            throw new ToolError("Send the elements as {\"elements\": [...]}.");
        }
        if (list.size() > 200) {
            throw new ToolError("At most 200 elements at once.");
        }
        for (int index = 0; index < list.size(); index++) {
            JsonNode element = list.get(index);
            if (!element.isObject()) {
                throw new ToolError("Element %d is not a JSON object.".formatted(index + 1));
            }
            for (String field : element.propertyNames()) {
                if (!allowed.contains(field)) {
                    throw new ToolError("Element %d: there is no field %s.".formatted(index + 1, field));
                }
            }
        }
        return list;
    }

    private static Set<String> fields(BoardTool tool) {
        Set<String> names = new HashSet<>();
        tool.schema().path("properties").path("elements").path("items").path("properties").propertyNames()
            .forEach(names::add);
        return Set.copyOf(new ArrayList<>(names));
    }
}
