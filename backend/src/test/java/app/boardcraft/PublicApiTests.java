package app.boardcraft;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The public REST API, its description and tokens of one board (change add-public-rest-api). */
class PublicApiTests extends IntegrationTest {

    // ---- Tokens and the token ------------------------------------------------------------

    @Test
    void aTokenSaysWhoItIs() {
        Browser ada = signedIn("ada@example.com");
        Script script = script(accountToken(ada, "Import", "write"));
        Browser.Response me = script.get("/api/v1/me");
        assertThat(me.status()).as(me.body()).isEqualTo(200);
        assertThat(me.<String>read("$.name")).isEqualTo("Name of ada@example.com");
        assertThat(me.<String>read("$.token")).isEqualTo("Import");
        assertThat(me.<List<String>>read("$.scopes")).containsExactly("boards:read", "boards:write");
        assertThat(me.<Object>read("$.board")).isNull();
        assertThat(me.headers().firstValue("Cache-Control")).hasValue("no-store");
    }

    @Test
    void withoutATokenNothingIsAnswered() {
        Browser ada = signedIn("ada@example.com");
        createBoard(ada, "Plans");
        Browser.Response bare = script(null).get("/api/v1/boards");
        assertThat(bare.status()).isEqualTo(401);
        assertThat(bare.headers().firstValue("Content-Type").orElseThrow()).startsWith("application/problem+json");
        assertThat(bare.code()).isEqualTo("unauthorized");
        assertThat(script("bct_nonsense").get("/api/v1/boards").status()).isEqualTo(401);
        // The session of the web app does not count here.
        assertThat(ada.get("/api/v1/boards").status()).isEqualTo(401);
    }

    @Test
    void tokensStillDoNotSignInToTheAppsOwnApi() {
        Browser ada = signedIn("ada@example.com");
        String token = accountToken(ada, "Import", "write");
        assertThat(script(token).get("/api/boards").status()).isEqualTo(401);
    }

    // ---- Boards and elements ---------------------------------------------------------------

    @Test
    void aScriptFillsABoardLive() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Script script = script(accountToken(ada, "Import", "write"));
        Browser.Response boards = script.get("/api/v1/boards");
        assertThat(boards.<List<String>>read("$.boards[*].name")).containsExactly("Retro");

        Socket socket = ada.socket(board);
        socket.next("init");
        Browser.Response created = script.post("/api/v1/boards/" + board + "/elements", Map.of("elements", List.of(
                Map.of("type", "note", "text", "Went well", "color", "green", "ref", "a"),
                Map.of("type", "note", "text", "Went badly", "color", "pink", "ref", "b"),
                Map.of("type", "arrow", "from", Map.of("ref", "a"), "to", Map.of("ref", "b")))));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        assertThat(created.<List<String>>read("$.created[*].type")).containsExactly("note", "note", "line");
        String live = socket.next("elements");
        assertThat(JsonPath.<List<String>>read(live, "$.elements[*].type")).containsExactly("note", "note", "line");

        Browser.Response notes = script.get("/api/v1/boards/" + board + "/elements?type=note");
        assertThat(notes.<List<String>>read("$.elements[*].text")).containsExactlyInAnyOrder("Went well", "Went badly");
        String note = created.<List<String>>read("$.created[?(@.text == 'Went well')].id").getFirst();

        Browser.Response one = script.get("/api/v1/boards/" + board + "/elements/" + note);
        assertThat(one.<String>read("$.color")).isEqualTo("green");

        Browser.Response changed = script.patch("/api/v1/boards/" + board + "/elements/" + note,
                Map.of("text", "Went very well"));
        assertThat(changed.status()).as(changed.body()).isEqualTo(200);
        assertThat(changed.<String>read("$.text")).isEqualTo("Went very well");
        assertThat(JsonPath.<List<String>>read(socket.next("elements"), "$.elements[*].data.text"))
            .containsExactly("Went very well");

        Browser.Response found = script.get("/api/v1/boards/" + board + "/elements?q=very");
        assertThat(found.<List<String>>read("$.elements[*].id")).containsExactly(note);

        Browser.Response details = script.get("/api/v1/boards/" + board);
        assertThat(details.<Integer>read("$.elementCount")).isEqualTo(3);
        assertThat(details.<Integer>read("$.kinds.note")).isEqualTo(2);
        assertThat(details.<Object>read("$")).asString().doesNotContain("\"elements\"");

        assertThat(script.delete("/api/v1/boards/" + board + "/elements/" + note).status()).isEqualTo(204);
        assertThat(script.get("/api/v1/boards/" + board + "/elements/" + note).status()).isEqualTo(404);
    }

    @Test
    void elementsChangedSinceATime() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Script script = script(accountToken(ada, "Sync", "write"));
        String path = "/api/v1/boards/" + board + "/elements";
        List<String> ids = script.post(path, Map.of("elements", List.of(Map.of("type", "note", "text", "One"),
                Map.of("type", "note", "text", "Two")))).read("$.created[*].id");
        String until = script.get(path + "?changedSince=2000-01-01T00:00:00Z").read("$.until");
        this.clock.advance(Duration.ofSeconds(5));
        script.patch(path, Map.of("elements", List.of(Map.of("id", ids.get(0), "text", "One more"))));
        script.delete(path + "?ids=" + ids.get(1));
        Browser.Response since = script.get(path + "?changedSince=" + until);
        assertThat(since.<List<String>>read("$.elements[*].text")).containsExactly("One more");
        assertThat(since.<List<String>>read("$.deleted")).containsExactly(ids.get(1));
        assertThat(script.get(path + "?changedSince=yesterday").code()).isEqualTo("invalid");
    }

    @Test
    void aBatchIsAllOrNothing() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Script script = script(accountToken(ada, "Import", "write"));
        Browser.Response refused = script.post("/api/v1/boards/" + board + "/elements", Map.of("elements",
                List.of(Map.of("type", "note", "text", "Fine"), Map.of("type", "note", "colour", "blue"))));
        assertThat(refused.status()).isEqualTo(400);
        assertThat(refused.code()).isEqualTo("invalid");
        assertThat(refused.<String>read("$.detail")).contains("Element 2").contains("colour");
        assertThat(script.get("/api/v1/boards/" + board).<Integer>read("$.elementCount")).isZero();
        assertThat(script.postRaw("/api/v1/boards/" + board + "/elements", "{not json").code()).isEqualTo("invalid");
    }

    @Test
    void aReadOnlyTokenOnlyReads() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Script script = script(accountToken(ada, "Reader", "read"));
        assertThat(script.get("/api/v1/boards/" + board + "/elements").status()).isEqualTo(200);
        Browser.Response refused = script.post("/api/v1/boards/" + board + "/elements",
                Map.of("elements", List.of(Map.of("type", "note"))));
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("forbidden");
        assertThat(script.post("/api/v1/boards", Map.of("name", "New")).status()).isEqualTo(403);
    }

    @Test
    void theRoleOfThePersonLimitsTheToken() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        String other = createBoard(ada, "Secret");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));
        Script script = script(accountToken(grace, "Grace's script", "write"));
        assertThat(script.get("/api/v1/boards/" + board + "/elements").status()).isEqualTo(200);
        assertThat(script.post("/api/v1/boards/" + board + "/elements",
                Map.of("elements", List.of(Map.of("type", "note")))).status()).isEqualTo(403);
        assertThat(script.get("/api/v1/boards/" + other).status()).isEqualTo(404);
        assertThat(script.get("/api/v1/boards/not-an-id").status()).isEqualTo(404);
    }

    @Test
    void lockedElementsStayAsTheyAre() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Script script = script(accountToken(ada, "Import", "write"));
        String note = script.post("/api/v1/boards/" + board + "/elements",
                Map.of("elements", List.of(Map.of("type", "note", "text", "Fixed")))).read("$.created[0].id");
        Browser.Response locked = script.post("/api/v1/tools/lock_elements",
                Map.of("boardId", board, "ids", List.of(note), "locked", true));
        assertThat(locked.status()).as(locked.body()).isEqualTo(200);
        Browser.Response refused = script.patch("/api/v1/boards/" + board + "/elements/" + note, Map.of("text", "x"));
        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("locked");
        assertThat(script.delete("/api/v1/boards/" + board + "/elements/" + note).status()).isEqualTo(409);
        assertThat(script.post("/api/v1/tools/no_such_tool", Map.of()).status()).isEqualTo(404);
    }

    @Test
    void creatingABoard() {
        Browser ada = signedIn("ada@example.com");
        Script script = script(accountToken(ada, "Import", "write"));
        Browser.Response created = script.post("/api/v1/boards", Map.of("name", "From outside"));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        assertThat(created.location()).isEqualTo("/api/v1/boards/" + created.<String>read("$.id"));
        assertThat(script.get("/api/v1/boards").<List<String>>read("$.boards[*].name")).containsExactly("From outside");
    }

    @Test
    void callsAreLimited() {
        Browser ada = signedIn("ada@example.com");
        Script script = script(accountToken(ada, "Busy", "read"));
        for (int i = 0; i < 120; i++) {
            assertThat(script.get("/api/v1/me").status()).isEqualTo(200);
        }
        Browser.Response limited = script.get("/api/v1/me");
        assertThat(limited.status()).isEqualTo(429);
        assertThat(limited.code()).isEqualTo("rate_limited");
        assertThat(limited.headers().firstValue("Retry-After")).isPresent();
        this.clock.advance(Duration.ofMinutes(1));
        assertThat(script.get("/api/v1/me").status()).isEqualTo(200);
    }

    // ---- Tokens of one board -----------------------------------------------------------------

    @Test
    void aBoardTokenReachesOnlyItsBoard() {
        Browser ada = signedIn("ada@example.com");
        String retro = createBoard(ada, "Retro");
        String other = createBoard(ada, "Other");
        Browser.Response made = ada.post("/api/boards/" + retro + "/tokens",
                Map.of("name", "Import", "access", "write", "days", 90));
        assertThat(made.status()).as(made.body()).isEqualTo(201);
        String token = made.read("$.token");
        assertThat(made.<List<String>>read("$.overview.tokens[*].name")).containsExactly("Import");
        Script script = script(token);

        assertThat(script.get("/api/v1/me").<String>read("$.board.name")).isEqualTo("Retro");
        assertThat(script.get("/api/v1/boards").<List<String>>read("$.boards[*].name")).containsExactly("Retro");
        assertThat(script.post("/api/v1/boards/" + retro + "/elements",
                Map.of("elements", List.of(Map.of("type", "note")))).status()).isEqualTo(201);
        assertThat(script.get("/api/v1/boards/" + other).status()).isEqualTo(404);
        assertThat(script.post("/api/v1/boards", Map.of("name", "New")).status()).isEqualTo(403);
        assertThat(script.post("/api/v1/tools/copy_elements_to_board",
                Map.of("fromBoard", retro, "toBoard", other, "ids", List.of())).status()).isEqualTo(404);

        // Over MCP the same.
        Assistant assistant = assistant(token);
        String listed = assistant.call("list_boards", Map.of()).result();
        assertThat(JsonPath.<List<String>>read(listed, "$.boards[*].name")).containsExactly("Retro");
        assertThat(assistant.call("read_board", Map.of("boardId", other)).failed()).isTrue();

        // The settings list it with its board.
        Browser.Response settings = ada.get("/api/account/assistants");
        assertThat(settings.<List<String>>read("$.tokens[*].boardName")).containsExactly("Retro");
    }

    @Test
    void aBoardTokenEndsWithThePersonsAccess() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        String token = grace.post("/api/boards/" + board + "/tokens", Map.of("name", "Grace's", "access", "write"))
            .read("$.token");
        Script script = script(token);
        assertThat(script.get("/api/v1/boards/" + board).status()).isEqualTo(200);
        ada.patch("/api/boards/" + board + "/members/" + idOf("grace@example.com"), Map.of("role", "viewer"));
        assertThat(script.post("/api/v1/boards/" + board + "/elements",
                Map.of("elements", List.of(Map.of("type", "note")))).status()).isEqualTo(403);
        ada.delete("/api/boards/" + board + "/members/" + idOf("grace@example.com"));
        assertThat(script.get("/api/v1/boards/" + board).status()).isEqualTo(404);
    }

    @Test
    void viewersMakeOnlyReadingTokensAndOwnersSeeAll() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser linus = signedIn("linus@example.com");
        String board = createBoard(ada, "Retro");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));
        ada.post("/api/boards/" + board + "/members", Map.of("email", "linus@example.com", "role", "editor"));
        assertThat(grace.post("/api/boards/" + board + "/tokens", Map.of("name", "W", "access", "write")).status())
            .isEqualTo(403);
        assertThat(grace.post("/api/boards/" + board + "/tokens", Map.of("name", "R", "access", "read")).status())
            .isEqualTo(201);
        String linusToken = linus.post("/api/boards/" + board + "/tokens", Map.of("name", "L", "access", "write"))
            .read("$.token");
        ada.post("/api/boards/" + board + "/tokens", Map.of("name", "A", "access", "read"));

        assertThat(grace.get("/api/boards/" + board + "/tokens").<List<String>>read("$.tokens[*].name"))
            .containsExactly("R");
        Browser.Response all = ada.get("/api/boards/" + board + "/tokens");
        assertThat(all.<Boolean>read("$.all")).isTrue();
        assertThat(all.<List<String>>read("$.tokens[*].name")).containsExactlyInAnyOrder("R", "L", "A");
        assertThat(all.<String>read("$.address")).isEqualTo("http://localhost:8080/api/v1");

        String linusId = all.<List<String>>read("$.tokens[?(@.name == 'L')].id").getFirst();
        assertThat(grace.delete("/api/boards/" + board + "/tokens/" + linusId).status()).isEqualTo(404);
        assertThat(ada.delete("/api/boards/" + board + "/tokens/" + linusId).status()).isEqualTo(204);
        assertThat(script(linusToken).get("/api/v1/me").status()).isEqualTo(401);
        assertThat(script(null).get("/api/v1/me").status()).isEqualTo(401);
        assertThat(signedIn("eve@example.com").get("/api/boards/" + board + "/tokens").status()).isEqualTo(404);
    }

    @Test
    void deletingTheBoardEndsItsTokens() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        String token = ada.post("/api/boards/" + board + "/tokens", Map.of("name", "Import", "access", "write"))
            .read("$.token");
        ada.delete("/api/boards/" + board);
        assertThat(script(token).get("/api/v1/boards/" + board).status()).isEqualTo(404);
        ada.delete("/api/boards/trash/" + board);
        assertThat(script(token).get("/api/v1/me").status()).isEqualTo(401);
    }

    // ---- Description, Swagger and the switch ---------------------------------------------------

    @Test
    void theDescriptionCoversOnlyThePublicApi() {
        signedIn("ada@example.com");
        Browser.Response description = script(null).get("/api/v1/openapi.json");
        assertThat(description.status()).as(description.body()).isEqualTo(200);
        assertThat(description.<String>read("$.openapi")).startsWith("3.1");
        Map<String, Object> paths = description.read("$.paths");
        assertThat(paths).containsKeys("/api/v1/me", "/api/v1/boards", "/api/v1/boards/{boardId}/elements",
                "/api/v1/tools/create_mind_map", "/api/v1/tools/lock_elements");
        assertThat(paths.keySet()).allMatch((path) -> path.startsWith("/api/v1/"));
        assertThat(paths).doesNotContainKey("/api/v1/tools/{name}");
        assertThat(description.<List<String>>read("$.components.schemas.NewElement.properties.type.enum"))
            .contains("note", "shape", "arrow");
        assertThat(description.<String>read("$.components.securitySchemes.token.scheme")).isEqualTo("bearer");
        Browser.Response page = script(null).get("/api/v1/docs");
        assertThat(page.status()).isIn(200, 302);
    }

    @Test
    void anAdministratorSwitchesTheApiOff() {
        Browser ada = signedIn("ada@example.com");
        assertThat(ada.get("/api/admin/settings").<Boolean>read("$.apiEnabled")).isTrue();
        String token = accountToken(ada, "Import", "write");
        assertThat(ada.put("/api/admin/settings", Map.of("apiEnabled", false)).status()).isEqualTo(200);
        assertThat(script(token).get("/api/v1/boards").status()).isEqualTo(404);
        assertThat(script(null).get("/api/v1/openapi.json").status()).isEqualTo(404);
        assertThat(ada.get("/api/account/assistants").<Boolean>read("$.api")).isFalse();
        ada.put("/api/admin/settings", Map.of("apiEnabled", true));
        assertThat(script(token).get("/api/v1/boards").status()).isEqualTo(200);
    }

    private String accountToken(Browser browser, String name, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", name, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
