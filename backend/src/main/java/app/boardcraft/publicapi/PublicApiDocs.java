package app.boardcraft.publicapi;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import io.swagger.v3.core.util.Json31;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.parameters.RequestBody;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.tags.Tag;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.BoardcraftApplication;
import app.boardcraft.mcp.BoardToolCatalog;
import app.boardcraft.mcp.BoardToolCatalog.BoardTool;

/**
 * The OpenAPI description of the public API and what springdoc cannot see by
 * itself: the schemas of elements, taken from the board tools, and one
 * operation per board tool.
 */
@Configuration(proxyBeanMethods = false)
class PublicApiDocs {

    static final String BEARER = "token";

    static final String SCHEMAS = "#/components/schemas/";

    /** Where the description and the Swagger page are served; they need no token. */
    static final String DESCRIPTION = PublicApiConfiguration.PREFIX + "/openapi.json";

    static final String PAGE = PublicApiConfiguration.PREFIX + "/docs";

    /** Where springdoc serves the files of the Swagger page, next to the page's address. */
    static final String PAGE_FILES = PublicApiConfiguration.PREFIX + "/swagger-ui/";

    /** The tools that the resources already offer, or that make no sense without a board open in the app. */
    private static final List<String> COVERED = List.of("list_boards", "read_board", "search_elements",
            "create_elements", "update_elements", "delete_elements", "create_board");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    static boolean isDocs(String path) {
        return path.equals(DESCRIPTION) || path.startsWith(DESCRIPTION + "/") || path.equals(PAGE)
                || path.startsWith(PAGE + "/") || path.startsWith(PAGE_FILES);
    }

    @Bean
    OpenAPI publicApiDescription() {
        String version = BoardcraftApplication.class.getPackage().getImplementationVersion();
        return new OpenAPI().info(new Info().title("Boardcraft API")
            .version(version != null ? version : "dev")
            .description("""
                    Read and fill the boards of Boardcraft from scripts and other tools. Every call acts for the \
                    person a token belongs to, with that person's role on each board. Changes appear live for \
                    everybody who has the board open, and in the board's history as the person's own.

                    **Tokens.** Create a token in the account settings (for every board) or in a board's sharing \
                    dialog (for that board only), and send it as `Authorization: Bearer <token>`. A token with \
                    "Read only" has the scope `boards:read`; "Read and edit" adds `boards:write`.

                    **Coordinates** are in board units; x grows to the right, y downwards. A new sticky note is \
                    about 144 by 144.

                    **Limits.** 120 calls and 2000 changed elements per minute and token, together with the MCP \
                    server; bodies up to 1 MB; up to 200 elements per change. Over a limit, the answer is 429 with \
                    `Retry-After`.

                    **Errors** are problem details (`application/problem+json`) with a `code`: `unauthorized`, \
                    `forbidden`, `not_found`, `locked`, `invalid`, `too_large`, `rate_limited`."""))
            .servers(List.of(new Server().url("/").description("This server")))
            .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme().type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .description("A token of Boardcraft, starting with bct_ (personal) or bca_ (app).")))
            .tags(List.of(new Tag().name("Token"), new Tag().name("Boards"), new Tag().name("Elements"),
                    new Tag().name("Tools").description("""
                            Everything else that assistants can do over the MCP server, with the same arguments: \
                            mind maps, tables, to-do lists, timers, dot voting, grouping, arranging, tidying up and \
                            more. The board is named by boardId in the body.""")));
    }

    @Bean
    OpenApiCustomizer publicApiSchemas(BoardToolCatalog catalog) {
        return (api) -> {
            Components components = api.getComponents() != null ? api.getComponents() : new Components();
            api.setComponents(components);
            schemas(catalog).forEach(components::addSchemas);
            for (BoardTool tool : catalog.all()) {
                if (!COVERED.contains(tool.name())) {
                    api.path(PublicApiConfiguration.PREFIX + "/tools/" + tool.name(), toolPath(tool));
                }
            }
            if (api.getPaths() != null) {
                api.getPaths().values().forEach((path) -> path.readOperations().forEach((operation) -> {
                    if (operation.getResponses() != null && operation.getResponses().getDefault() == null) {
                        operation.getResponses().setDefault(problemResponse());
                    }
                }));
            }
        };
    }

    private static PathItem toolPath(BoardTool tool) {
        String needs = tool.readOnly() ? "" : "\n\nNeeds boards:write.";
        Operation operation = new Operation().operationId(tool.name())
            .summary(tool.title())
            .description(tool.description() + needs)
            .addTagsItem("Tools")
            .addSecurityItem(new SecurityRequirement().addList(BEARER))
            .requestBody(new RequestBody().required(true)
                .content(new Content().addMediaType("application/json",
                        new MediaType().schema(schema(BoardToolCatalog.plainSchema(tool))))))
            .responses(new ApiResponses().addApiResponse("200",
                    new ApiResponse().description("What the tool did.")
                        .content(new Content().addMediaType("application/json",
                                new MediaType().schema(new Schema<>().type("object")))))
                .addApiResponse("default", problemResponse()));
        return new PathItem().post(operation);
    }

    private static ApiResponse problemResponse() {
        return new ApiResponse().description("An error.")
            .content(new Content().addMediaType("application/problem+json",
                    new MediaType().schema(new Schema<>().$ref(SCHEMAS + "Problem"))));
    }

    private static Map<String, Schema> schemas(BoardToolCatalog catalog) {
        Map<String, Schema> all = new LinkedHashMap<>();
        ObjectNode create = BoardToolCatalog.plainSchema(catalog.named("create_elements"));
        ObjectNode update = BoardToolCatalog.plainSchema(catalog.named("update_elements"));
        all.put("NewElement", schema((ObjectNode) create.path("properties").path("elements").path("items"))
            .additionalProperties(false));
        all.put("ElementChange", schema((ObjectNode) update.path("properties").path("elements").path("items"))
            .additionalProperties(false));
        all.put("NewElements", json("""
                {"type": "object", "required": ["elements"],
                 "properties": {"elements": {"type": "array", "minItems": 1, "maxItems": 200,
                                             "items": {"$ref": "#/components/schemas/NewElement"}}}}"""));
        all.put("ElementChanges", json("""
                {"type": "object", "required": ["elements"],
                 "properties": {"elements": {"type": "array", "minItems": 1, "maxItems": 200,
                                             "items": {"$ref": "#/components/schemas/ElementChange"}}}}"""));
        all.put("Element", json("""
                {"type": "object", "description": "An element as the API reads it. Fields that do not apply to a type are left out.",
                 "required": ["id", "type"],
                 "properties": {
                   "id": {"type": "string", "format": "uuid"},
                   "type": {"type": "string", "description": "note, shape, text, line, icon, emoji, image, video, timer, topic, todo, table, matrix, poll, ..."},
                   "x": {"type": "number"}, "y": {"type": "number"}, "w": {"type": "number"}, "h": {"type": "number"},
                   "text": {"type": "string"}, "title": {"type": "string"}, "label": {"type": "string"},
                   "color": {"type": "string"}, "shape": {"type": "string"}, "size": {"type": "string"},
                   "rotation": {"type": "number"}, "icon": {"type": "string"}, "emoji": {"type": "string"},
                   "from": {"type": "object", "description": "Start of an arrow: an element (id, side) or a point (x, y)."},
                   "to": {"type": "object", "description": "End of an arrow: an element (id, side) or a point (x, y)."},
                   "heads": {"type": "string", "enum": ["end", "start", "both", "none"]},
                   "entries": {"type": "array", "items": {}},
                   "reactions": {"type": "object", "additionalProperties": {"type": "integer"},
                                 "description": "Reactions on a sticky note, counted per kind."},
                   "locked": {"type": "boolean"},
                   "group": {"type": "string", "description": "The group the element belongs to."},
                   "ref": {"type": "string", "description": "In answers to a creation: the ref given for it."}},
                 "additionalProperties": true}"""));
        all.put("ElementPage", json("""
                {"type": "object", "properties": {
                   "elements": {"type": "array", "items": {"$ref": "#/components/schemas/Element"}},
                   "leftOut": {"type": "integer", "description": "How many more elements match."},
                   "nextOffset": {"type": "integer", "description": "The offset to read on with."},
                   "deleted": {"type": "array", "items": {"type": "string", "format": "uuid"},
                               "description": "With changedSince: elements deleted since then."},
                   "until": {"type": "string", "format": "date-time",
                             "description": "With changedSince: the changedSince of the next call."},
                   "note": {"type": "string"}}}"""));
        all.put("CreatedElements", json("""
                {"type": "object", "properties": {
                   "created": {"type": "array", "items": {"$ref": "#/components/schemas/Element"}},
                   "note": {"type": "string"}}}"""));
        all.put("ChangedElements", json("""
                {"type": "object", "properties": {
                   "updated": {"type": "array", "items": {"$ref": "#/components/schemas/Element"}}}}"""));
        all.put("DeletedElements", json("""
                {"type": "object", "properties": {
                   "deleted": {"type": "array", "items": {"type": "string", "format": "uuid"}}}}"""));
        all.put("BoardList", json("""
                {"type": "object", "properties": {"boards": {"type": "array", "items": {"type": "object", "properties": {
                   "id": {"type": "string", "format": "uuid"}, "name": {"type": "string"},
                   "role": {"type": "string", "enum": ["owner", "editor", "viewer"]},
                   "owner": {"type": "string"}, "lastEdited": {"type": ["string", "null"], "format": "date-time"}}}}}}"""));
        all.put("BoardDetails", json("""
                {"type": "object", "properties": {
                   "id": {"type": "string", "format": "uuid"}, "name": {"type": "string"},
                   "role": {"type": "string", "enum": ["owner", "editor", "viewer"]},
                   "elementCount": {"type": "integer"},
                   "kinds": {"type": "object", "additionalProperties": {"type": "integer"},
                             "description": "How many elements of which type."},
                   "bounds": {"type": "object", "description": "The rectangle around all elements.",
                              "properties": {"x": {"type": "number"}, "y": {"type": "number"},
                                             "w": {"type": "number"}, "h": {"type": "number"}}}}}"""));
        all.put("CreatedBoard", json("""
                {"type": "object", "properties": {"id": {"type": "string", "format": "uuid"},
                   "name": {"type": "string"}, "role": {"type": "string"}}}"""));
        all.put("Problem", json("""
                {"type": "object", "description": "An error (RFC 9457).", "properties": {
                   "type": {"type": "string"}, "title": {"type": "string"}, "status": {"type": "integer"},
                   "detail": {"type": "string"},
                   "code": {"type": "string", "enum": ["unauthorized", "forbidden", "not_found", "locked", "invalid",
                                                      "too_large", "rate_limited", "server_error"]}}}"""));
        return all;
    }

    private static Schema<?> schema(ObjectNode node) {
        return json(JSON.writeValueAsString(node));
    }

    private static Schema<?> json(String text) {
        return Json31.mapper().readValue(text, Schema.class);
    }
}
