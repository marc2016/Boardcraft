package app.boardcraft;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The MCP server for assistants, personal access tokens and the OAuth sign-in (change add-mcp-server). */
class McpTests extends IntegrationTest {

    private static final String REDIRECT = "https://claude.ai/api/mcp/auth_callback";

    // ---- Personal access tokens and the endpoint ----------------------------------------

    @Test
    void withoutATokenTheEndpointPointsToTheSignIn() {
        signedIn("ada@example.com");
        Assistant.Answer answer = assistant(null).initialize();
        assertThat(answer.status()).isEqualTo(401);
        assertThat(answer.headers().firstValue("WWW-Authenticate").orElseThrow())
            .startsWith("Bearer ")
            .contains("resource_metadata=\"http://localhost:8080/.well-known/oauth-protected-resource/mcp\"");
        Assistant.Answer resource = assistant(null).get("/.well-known/oauth-protected-resource/mcp");
        assertThat(resource.status()).isEqualTo(200);
        assertThat(resource.<String>read("$.resource")).isEqualTo("http://localhost:8080/mcp");
        assertThat(resource.<List<String>>read("$.authorization_servers")).containsExactly("http://localhost:8080");
        Assistant.Answer server = assistant(null).get("/.well-known/oauth-authorization-server");
        assertThat(server.<String>read("$.issuer")).isEqualTo("http://localhost:8080");
        assertThat(server.<List<String>>read("$.code_challenge_methods_supported")).containsExactly("S256");
        assertThat(server.<Boolean>read("$.client_id_metadata_document_supported")).isTrue();
        assertThat(server.headers().firstValue("Access-Control-Allow-Origin")).hasValue("*");
    }

    @Test
    void aPersonalTokenReadsAndEditsBoardsLive() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        String token = personalToken(ada, "Claude Code", "write");
        assertThat(token).startsWith("bct_");
        Assistant claude = assistant(token);
        Assistant.Answer init = claude.initialize();
        assertThat(init.status()).isEqualTo(200);
        assertThat(init.<String>read("$.result.serverInfo.name")).isEqualTo("boardcraft");
        List<String> tools = claude.rpc("tools/list", Map.of()).read("$.result.tools[*].name");
        assertThat(tools).contains("list_boards", "read_board", "create_elements", "arrange_elements");

        Assistant.Answer boards = claude.call("list_boards", Map.of());
        assertThat(JsonPath.<List<String>>read(boards.result(), "$.boards[*].name")).containsExactly("Plans");

        Socket socket = ada.socket(board);
        socket.next("init");
        Assistant.Answer created = claude.call("create_elements", Map.of("boardId", board, "elements", List.of(
                Map.of("type", "note", "ref", "a", "text", "Ideas", "color", "blue"),
                Map.of("type", "shape", "ref", "b", "shape", "ellipse", "text", "Goal"),
                Map.of("type", "arrow", "from", Map.of("ref", "a"), "to", Map.of("ref", "b"), "label", "leads to"))));
        assertThat(created.failed()).as(created.body()).isFalse();
        String live = socket.next("elements");
        assertThat(JsonPath.<String>read(live, "$.by")).isEqualTo("assistant");
        assertThat(JsonPath.<List<String>>read(live, "$.elements[*].type")).containsExactly("note", "shape", "line");

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        String note = JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'note')].id").getFirst();
        String shape = JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'shape')].id").getFirst();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'line')].from.element"))
            .containsExactly(note);
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'line')].to.element"))
            .containsExactly(shape);
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'line')].label"))
            .containsExactly("leads to");

        assertThat(claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", note, "text", "Better ideas", "x", 500)))).failed()).isFalse();
        String moved = socket.next("elements");
        assertThat(JsonPath.<List<String>>read(moved, "$.elements[*].data.text")).containsExactly("Better ideas");

        String hits = claude.call("search_elements", Map.of("query", "better")).result();
        assertThat(JsonPath.<List<String>>read(hits, "$.hits[*].id")).containsExactly(note);

        assertThat(claude.call("delete_elements", Map.of("boardId", board, "ids", List.of(shape))).failed()).isFalse();
        String gone = socket.next("elements");
        assertThat(JsonPath.<List<Boolean>>read(gone, "$.elements[*].deleted")).containsExactly(true);

        String history = this.jdbc.sql("SELECT count(*)::text FROM board_elements WHERE board_id = ?::uuid AND updated_by = ?::uuid")
            .params(board, idOf("ada@example.com"))
            .query(String.class)
            .single();
        assertThat(Integer.parseInt(history)).isEqualTo(3);
    }

    @Test
    void groupingAndArranging() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "Claude", "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements", List.of(
                Map.of("type", "note", "x", 0, "y", 0), Map.of("type", "note", "x", 400, "y", 300),
                Map.of("type", "note", "x", 900, "y", 50)))).result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");
        String arranged = claude.call("arrange_elements", Map.of("boardId", board, "ids", ids, "layout", "row"))
            .result();
        assertThat(JsonPath.<List<Integer>>read(arranged, "$.arranged[*].y")).containsOnly(0);
        assertThat(JsonPath.<List<Integer>>read(arranged, "$.arranged[*].x")).containsExactly(0, 168, 336);
        String grouped = claude.call("group_elements", Map.of("boardId", board, "ids", ids.subList(0, 2))).result();
        String group = JsonPath.read(grouped, "$.group");
        assertThat(JsonPath.<List<String>>read(grouped, "$.grouped[*].group")).containsOnly(group);
        String ungrouped = claude.call("ungroup_elements", Map.of("boardId", board, "ids", ids.subList(0, 1)))
            .result();
        assertThat(JsonPath.<List<String>>read(ungrouped, "$.ungrouped[*].id"))
            .containsExactlyInAnyOrderElementsOf(ids.subList(0, 2));
    }

    @Test
    void theTextOfShapesIsFormatted() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant claude = assistant(personalToken(ada, "Claude", "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements", List.of(
                Map.of("type", "shape", "text", "Title", "bold", true, "align", "left", "textSize", "xl"),
                Map.of("type", "note", "text", "Idea")))).result();
        String shape = JsonPath.<List<String>>read(created, "$.created[?(@.type == 'shape')].id").getFirst();
        String note = JsonPath.<List<String>>read(created, "$.created[?(@.type == 'note')].id").getFirst();
        assertThat(JsonPath.<List<String>>read(created, "$.created[?(@.type == 'shape')].align"))
            .containsExactly("left");

        assertThat(claude.call("update_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("id", shape, "font", "mono", "italic", true, "bold", false, "align", "center"))))
            .failed()).isFalse();
        String read = claude.call("read_board", Map.of("boardId", board, "types", List.of("shape"))).result();
        assertThat(JsonPath.<String>read(read, "$.elements[0].font")).isEqualTo("mono");
        assertThat(JsonPath.<Boolean>read(read, "$.elements[0].italic")).isTrue();
        assertThat(JsonPath.<String>read(read, "$.elements[0].textSize")).isEqualTo("xl");
        // Back at the default, a part is stored as if it had never been set.
        String stored = this.jdbc.sql("SELECT data::text FROM board_elements WHERE id = ?::uuid")
            .param(shape)
            .query(String.class)
            .single();
        assertThat(stored).doesNotContain("bold").doesNotContain("align").contains("\"italic\"");

        Assistant.Answer wrong = claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", shape, "font", "comic"))));
        assertThat(wrong.failed()).isTrue();
        Assistant.Answer onANote = claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", note, "bold", true))));
        assertThat(onANote.failed()).isTrue();
        assertThat(onANote.result()).contains("no text format");
    }

    @Test
    void lockedElementsAndBadValuesChangeNothing() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Socket socket = ada.socket(board);
        socket.next("init");
        String locked = UUID.randomUUID().toString();
        socket.put(Map.of("id", locked, "type", "note", "z", 1, "data", Map.of("x", 0, "y", 0, "w", 144, "h", 144,
                "color", "yellow", "text", "Fixed", "locked", true)));
        socket.next("elements");
        Assistant claude = assistant(personalToken(ada, "Claude", "write"));
        Assistant.Answer delete = claude.call("delete_elements", Map.of("boardId", board, "ids", List.of(locked)));
        assertThat(delete.failed()).isTrue();
        assertThat(delete.result()).contains("locked");
        Assistant.Answer bad = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "fine"), Map.of("type", "note", "color", "black"))));
        assertThat(bad.failed()).isTrue();
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<Integer>read(read, "$.elementCount")).isEqualTo(1);
    }

    @Test
    void lockingAndUnlockingChangeNothingElse() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = createBoard(ada, "Plans");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "bob@example.com", "role", "viewer"))
            .status()).isEqualTo(201);
        Assistant claude = assistant(personalToken(ada, "Claude", "write"));
        String created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "Agenda"), Map.of("type", "note", "text", "Ideas")))).result();
        List<String> ids = JsonPath.read(created, "$.created[*].id");

        String locked = claude.call("lock_elements", Map.of("boardId", board, "ids", ids, "locked", true)).result();
        assertThat(JsonPath.<List<Boolean>>read(locked, "$.locked[*].locked")).containsExactly(true, true);
        Assistant.Answer change = claude.call("update_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("id", ids.getFirst(), "text", "Changed"))));
        assertThat(change.failed()).isTrue();
        assertThat(change.result()).contains("locked");

        String again = claude.call("lock_elements", Map.of("boardId", board, "ids", ids, "locked", true)).result();
        assertThat(JsonPath.<List<String>>read(again, "$.locked")).isEmpty();
        assertThat(JsonPath.<List<String>>read(again, "$.alreadyLocked")).containsExactlyElementsOf(ids);

        String unlocked = claude
            .call("lock_elements", Map.of("boardId", board, "ids", ids.subList(0, 1), "locked", false))
            .result();
        assertThat(JsonPath.<List<String>>read(unlocked, "$.unlocked[*].text")).containsExactly("Agenda");
        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.locked == true)].text")).containsExactly("Ideas");

        // A viewer and a token that only reads lock nothing.
        assertThat(assistant(personalToken(bob, "Bob", "write"))
            .call("lock_elements", Map.of("boardId", board, "ids", ids, "locked", false))
            .failed()).isTrue();
        assertThat(assistant(personalToken(ada, "Reader", "read"))
            .call("lock_elements", Map.of("boardId", board, "ids", ids, "locked", false))
            .failed()).isTrue();
    }

    @Test
    void rightsAreThoseOfThePersonAndTheToken() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Plans");
        String secret = createBoard(ada, "Secret");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));
        Assistant viewer = assistant(personalToken(grace, "Claude", "write"));
        assertThat(viewer.call("read_board", Map.of("boardId", board)).failed()).isFalse();
        Assistant.Answer create = viewer.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note"))));
        assertThat(create.failed()).isTrue();
        assertThat(create.result()).contains("role");
        Assistant.Answer other = viewer.call("read_board", Map.of("boardId", secret));
        assertThat(other.failed()).isTrue();
        assertThat(other.result()).contains("not found");

        Assistant reader = assistant(personalToken(ada, "Reader", "read"));
        assertThat(reader.call("read_board", Map.of("boardId", board)).failed()).isFalse();
        Assistant.Answer refused = reader.call("delete_elements", Map.of("boardId", board, "ids",
                List.of(UUID.randomUUID().toString())));
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.headers().firstValue("WWW-Authenticate").orElseThrow())
            .contains("error=\"insufficient_scope\"");
    }

    @Test
    void tokensOnlyReachTheMcpServerAndCookiesDoNotReachIt() {
        Browser ada = signedIn("ada@example.com");
        String token = personalToken(ada, "Claude", "write");
        Browser stranger = browser();
        assertThat(stranger.get("/api/boards", "Authorization", "Bearer " + token).status()).isEqualTo(401);
        Browser.Response withCookie = ada.post("/mcp", Map.of("jsonrpc", "2.0", "id", 1, "method", "ping"));
        assertThat(withCookie.status()).isEqualTo(401);
        Assistant.Answer foreign = assistant(token).post("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"ping\"}",
                "https://evil.example");
        assertThat(foreign.status()).isEqualTo(403);
    }

    @Test
    void revokingAndSigningOutEverywhereEndTokens() {
        Browser ada = signedIn("ada@example.com");
        String first = personalToken(ada, "First", "write");
        String second = personalToken(ada, "Second", "read");
        List<Map<String, Object>> tokens = ada.get("/api/account/assistants").read("$.tokens");
        assertThat(tokens).extracting((token) -> token.get("name")).containsExactly("Second", "First");
        String firstId = (String) tokens.get(1).get("id");
        assertThat(ada.delete("/api/account/assistants/tokens/" + firstId).status()).isEqualTo(204);
        assertThat(assistant(first).initialize().status()).isEqualTo(401);
        assertThat(assistant(second).initialize().status()).isEqualTo(200);
        Browser admin = ada;
        // The administrator signs an account out everywhere through the administration.
        Browser grace = signedIn("grace@example.com");
        String graceToken = personalToken(grace, "Claude", "write");
        assertThat(admin.post("/api/admin/accounts/" + idOf("grace@example.com") + "/sign-out", null).status())
            .isEqualTo(200);
        assertThat(assistant(graceToken).initialize().status()).isEqualTo(401);
    }

    @Test
    void tokenNamesExpiriesAndTheLimit() {
        Browser ada = signedIn("ada@example.com");
        assertThat(ada.post("/api/account/assistants/tokens", Map.of("name", "", "access", "read")).status())
            .isEqualTo(400);
        assertThat(ada.post("/api/account/assistants/tokens", Map.of("name", "x", "access", "admin")).status())
            .isEqualTo(400);
        assertThat(ada.post("/api/account/assistants/tokens", Map.of("name", "x", "access", "read", "days", 7))
            .status()).isEqualTo(400);
        for (int i = 0; i < 20; i++) {
            personalToken(ada, "Token " + i, "read");
        }
        Browser.Response tooMany = ada.post("/api/account/assistants/tokens", Map.of("name", "21", "access", "read"));
        assertThat(tooMany.status()).isEqualTo(409);
        String stored = this.jdbc.sql("SELECT encode(token_hash, 'hex') FROM access_tokens LIMIT 1")
            .query(String.class)
            .single();
        assertThat(stored).hasSize(64);
    }

    @Test
    void switchedOffEverythingIsGone() {
        Browser admin = signedIn("admin@example.com");
        String token = personalToken(admin, "Claude", "write");
        assertThat(admin.put("/api/admin/settings", Map.of("mcpEnabled", false)).<Boolean>read("$.mcpEnabled"))
            .isFalse();
        assertThat(assistant(token).initialize().status()).isEqualTo(404);
        assertThat(assistant(null).get("/.well-known/oauth-authorization-server").status()).isEqualTo(404);
        assertThat(admin.get("/api/account/assistants").<Boolean>read("$.enabled")).isFalse();
        assertThat(admin.put("/api/admin/settings", Map.of("mcpEnabled", true)).<Boolean>read("$.mcpEnabled"))
            .isTrue();
        assertThat(assistant(token).initialize().status()).isEqualTo(200);
    }

    // ---- OAuth -------------------------------------------------------------------------

    @Test
    void claudeConnectsThroughOAuth() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Plans");
        Assistant client = assistant(null);
        String clientId = register(client, REDIRECT);
        String verifier = "a-verifier-that-is-long-enough-for-pkce-0123456789";
        String code = authorize(ada, clientId, REDIRECT, verifier, "boards:read boards:write", "xyz");

        Assistant.Answer wrong = client.postForm("/oauth/token", Map.of("grant_type", "authorization_code", "code",
                code, "client_id", clientId, "redirect_uri", REDIRECT, "code_verifier", verifier + "x"));
        assertThat(wrong.status()).isEqualTo(400);
        assertThat(wrong.<String>read("$.error")).isEqualTo("invalid_grant");

        String code2 = authorize(ada, clientId, REDIRECT, verifier, null, null);
        Assistant.Answer tokens = client.postForm("/oauth/token", Map.of("grant_type", "authorization_code", "code",
                code2, "client_id", clientId, "redirect_uri", REDIRECT, "code_verifier", verifier, "resource",
                "http://localhost:8080/mcp"));
        assertThat(tokens.status()).as(tokens.body()).isEqualTo(200);
        assertThat(tokens.headers().firstValue("Cache-Control").orElseThrow()).contains("no-store");
        String access = tokens.read("$.access_token");
        String refresh = tokens.read("$.refresh_token");
        assertThat(access).startsWith("bca_");
        assertThat(tokens.<Integer>read("$.expires_in")).isEqualTo(3600);

        Assistant claude = assistant(access);
        assertThat(claude.initialize().status()).isEqualTo(200);
        assertThat(claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "note", "text", "From Claude")))).failed()).isFalse();

        Assistant.Answer again = client.postForm("/oauth/token", Map.of("grant_type", "authorization_code", "code",
                code2, "client_id", clientId, "redirect_uri", REDIRECT, "code_verifier", verifier));
        assertThat(again.status()).isEqualTo(400);
        assertThat(claude.initialize().status()).as("a code used twice ends its tokens").isEqualTo(401);
    }

    @Test
    void refreshTokensRotateAndAStolenOneEndsTheConnection() {
        Browser ada = signedIn("ada@example.com");
        Assistant client = assistant(null);
        String clientId = register(client, "http://127.0.0.1/callback");
        String verifier = "another-verifier-that-is-long-enough-for-pkce-012345";
        String code = authorize(ada, clientId, "http://127.0.0.1:43123/callback", verifier, null, null);
        Assistant.Answer tokens = client.postForm("/oauth/token", Map.of("grant_type", "authorization_code", "code",
                code, "client_id", clientId, "redirect_uri", "http://127.0.0.1:43123/callback", "code_verifier",
                verifier));
        String refresh = tokens.read("$.refresh_token");
        Assistant.Answer refreshed = client.postForm("/oauth/token",
                Map.of("grant_type", "refresh_token", "refresh_token", refresh, "client_id", clientId));
        assertThat(refreshed.status()).isEqualTo(200);
        String access = refreshed.read("$.access_token");
        String newRefresh = refreshed.read("$.refresh_token");
        assertThat(newRefresh).isNotEqualTo(refresh);
        assertThat(assistant(access).initialize().status()).isEqualTo(200);

        List<Map<String, Object>> apps = ada.get("/api/account/assistants").read("$.apps");
        assertThat(apps).hasSize(1);

        Assistant.Answer stolen = client.postForm("/oauth/token",
                Map.of("grant_type", "refresh_token", "refresh_token", refresh, "client_id", clientId));
        assertThat(stolen.<String>read("$.error")).isEqualTo("invalid_grant");
        assertThat(assistant(access).initialize().status()).isEqualTo(401);
        assertThat(client.postForm("/oauth/token",
                Map.of("grant_type", "refresh_token", "refresh_token", newRefresh, "client_id", clientId))
            .status()).isEqualTo(400);
        assertThat(ada.get("/api/account/assistants").<List<Object>>read("$.apps")).isEmpty();
    }

    @Test
    void disconnectingEndsTheTokens() {
        Browser ada = signedIn("ada@example.com");
        Assistant client = assistant(null);
        String clientId = register(client, REDIRECT);
        String verifier = "yet-another-verifier-that-is-long-enough-for-pkce-01";
        String code = authorize(ada, clientId, REDIRECT, verifier, "boards:read", null);
        Assistant.Answer tokens = client.postForm("/oauth/token", Map.of("grant_type", "authorization_code", "code",
                code, "client_id", clientId, "redirect_uri", REDIRECT, "code_verifier", verifier));
        assertThat(tokens.<String>read("$.scope")).isEqualTo("boards:read");
        String access = tokens.read("$.access_token");
        List<Map<String, Object>> apps = ada.get("/api/account/assistants").read("$.apps");
        assertThat(apps.getFirst().get("name")).isEqualTo("Claude");
        assertThat(apps.getFirst().get("checked")).isEqualTo(false);
        assertThat(ada.delete("/api/account/assistants/apps/" + apps.getFirst().get("id")).status()).isEqualTo(204);
        assertThat(assistant(access).initialize().status()).isEqualTo(401);
    }

    @Test
    void consentCanBeDeniedAndBadRequestsAreNotRedirected() {
        Browser ada = signedIn("ada@example.com");
        Assistant client = assistant(null);
        String clientId = register(client, REDIRECT);
        Assistant.Answer unknownRedirect = client.get("/oauth/authorize?" + query(Map.of("response_type", "code",
                "client_id", clientId, "redirect_uri", "https://evil.example/cb", "code_challenge",
                challenge("v".repeat(50)), "code_challenge_method", "S256")));
        assertThat(unknownRedirect.status()).isEqualTo(400);
        assertThat(unknownRedirect.headers().firstValue("Location")).isEmpty();
        Assistant.Answer unknownClient = client.get("/oauth/authorize?client_id=nobody&response_type=code");
        assertThat(unknownClient.status()).isEqualTo(400);
        Assistant.Answer noPkce = client.get("/oauth/authorize?" + query(Map.of("response_type", "code", "client_id",
                clientId, "redirect_uri", REDIRECT, "state", "s1")));
        assertThat(noPkce.status()).isEqualTo(302);
        assertThat(noPkce.headers().firstValue("Location").orElseThrow()).startsWith(REDIRECT + "?error=invalid_request")
            .contains("state=s1");

        String id = begin(client, clientId, REDIRECT, "v".repeat(50), null, "s2");
        Browser.Response pending = ada.get("/api/oauth/requests/" + id);
        assertThat(pending.<String>read("$.clientName")).isEqualTo("Claude");
        assertThat(pending.<String>read("$.returnsTo")).isEqualTo("claude.ai");
        assertThat(pending.<List<String>>read("$.scopes")).containsExactly("boards:read", "boards:write");
        String denied = ada.post("/api/oauth/requests/" + id, Map.of("allow", false)).read("$.redirect");
        assertThat(denied).startsWith(REDIRECT + "?error=access_denied&state=s2&iss=");
        assertThat(ada.post("/api/oauth/requests/" + id, Map.of("allow", true)).status()).isEqualTo(404);
        assertThat(browser().get("/api/oauth/requests/" + id).status()).isEqualTo(401);
    }

    @Test
    void registrationAcceptsOnlySafeRedirects() {
        signedIn("ada@example.com");
        Assistant client = assistant(null);
        assertThat(client.postJson("/oauth/register", Map.of("client_name", "App", "redirect_uris",
                List.of("myapp://callback"))).status()).isEqualTo(400);
        assertThat(client.postJson("/oauth/register", Map.of("client_name", "App", "redirect_uris",
                List.of("http://example.com/callback"))).status()).isEqualTo(400);
        Assistant.Answer ok = client.postJson("/oauth/register", Map.of("client_name", "App", "redirect_uris",
                List.of("http://localhost/callback"), "token_endpoint_auth_method", "client_secret_basic"));
        assertThat(ok.status()).isEqualTo(201);
        assertThat(ok.<String>read("$.token_endpoint_auth_method")).isEqualTo("none");
    }

    // ---- Helpers -----------------------------------------------------------------------

    private String personalToken(Browser browser, String name, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", name, "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }

    private static String register(Assistant client, String redirect) {
        Assistant.Answer registered = client.postJson("/oauth/register",
                Map.of("client_name", "Claude", "redirect_uris", List.of(redirect)));
        assertThat(registered.status()).as(registered.body()).isEqualTo(201);
        return registered.read("$.client_id");
    }

    private static String begin(Assistant client, String clientId, String redirect, String verifier, String scope,
            String state) {
        Map<String, String> params = new LinkedHashMap<>();
        params.put("response_type", "code");
        params.put("client_id", clientId);
        params.put("redirect_uri", redirect);
        params.put("code_challenge", challenge(verifier));
        params.put("code_challenge_method", "S256");
        params.put("resource", "http://localhost:8080/mcp");
        if (scope != null) {
            params.put("scope", scope);
        }
        if (state != null) {
            params.put("state", state);
        }
        Assistant.Answer answer = client.get("/oauth/authorize?" + query(params));
        assertThat(answer.status()).as(answer.body()).isEqualTo(302);
        String location = answer.headers().firstValue("Location").orElseThrow();
        assertThat(location).startsWith("http://localhost:8080/connect/");
        return location.substring(location.lastIndexOf('/') + 1);
    }

    private String authorize(Browser person, String clientId, String redirect, String verifier, String scope,
            String state) {
        String id = begin(assistant(null), clientId, redirect, verifier, scope, state);
        String back = person.post("/api/oauth/requests/" + id, Map.of("allow", true)).read("$.redirect");
        assertThat(back).startsWith(redirect + "?code=").contains("iss=http%3A%2F%2Flocalhost%3A8080");
        if (state != null) {
            assertThat(back).contains("state=" + state);
        }
        String code = back.substring(back.indexOf("code=") + 5);
        return code.substring(0, code.indexOf('&'));
    }

    private static String challenge(String verifier) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        }
        catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static String query(Map<String, String> params) {
        StringBuilder query = new StringBuilder();
        params.forEach((key, value) -> {
            if (!query.isEmpty()) {
                query.append('&');
            }
            query.append(key).append('=').append(java.net.URLEncoder.encode(value, StandardCharsets.UTF_8));
        });
        return query.toString();
    }
}
