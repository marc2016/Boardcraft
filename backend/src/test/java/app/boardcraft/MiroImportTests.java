package app.boardcraft;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import com.jayway.jsonpath.JsonPath;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Importing boards from Miro. Miro's REST API is a small server of the test
 * that answers with recorded shapes of Miro's answers.
 */
class MiroImportTests extends IntegrationTest {

    private static final String TOKEN = "miro-test-token-1234567890";

    private static final String OAUTH_TOKEN = "oauth-access-token-0987654321";

    private static final byte[] PNG = Images.png(4, 3);

    private static final HttpServer MIRO = miro();

    /** How often the first page of items was asked for; the first time Miro answers 429. */
    private static final AtomicInteger throttled = new AtomicInteger();

    /** How often the style of a single item was asked for. */
    private static final AtomicInteger styleAsks = new AtomicInteger();

    @DynamicPropertySource
    static void miroAddresses(DynamicPropertyRegistry registry) {
        String base = "http://localhost:" + MIRO.getAddress().getPort();
        registry.add("boardcraft.miro.api-url", () -> base);
        registry.add("boardcraft.miro.authorize-url", () -> base + "/oauth/authorize");
        registry.add("boardcraft.miro.private-files", () -> "true");
        registry.add("boardcraft.miro.client-id", () -> "client-1");
        registry.add("boardcraft.miro.client-secret", () -> "secret-1");
    }

    @BeforeEach
    void reset() {
        throttled.set(0);
        styleAsks.set(0);
    }

    @Test
    void aBoardIsImportedWithAToken() {
        Browser ada = signedIn("ada@example.com");

        Map<String, Object> done = importBoard(ada, "https://miro.com/app/board/uXjVWorkshop=/?moveToWidget=1", TOKEN);

        assertThat(done.get("state")).isEqualTo("DONE");
        assertThat(done.get("name")).isEqualTo("Workshop");
        assertThat(done.get("skipped")).isEqualTo(Map.of("connector", 1, "document", 1));
        // Miro said "slow down" to the first ask for the first page, and the import asked again.
        assertThat(throttled.get()).isEqualTo(2);
        // Miro's list of items has no styles: those of the notes, shapes and text were asked for one by one.
        assertThat(styleAsks.get()).isEqualTo(5);
        String board = (String) done.get("board");
        assertThat(ada.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("owner");

        List<Map<String, String>> rows = this.jdbc
            .sql("SELECT id::text, type, data::text FROM board_elements WHERE board_id = ?::uuid ORDER BY z")
            .param(board)
            .query((rs, row) -> Map.of("id", rs.getString(1), "type", rs.getString(2), "data", rs.getString(3)))
            .list();
        assertThat(rows).extracting((row) -> row.get("type"))
            .containsExactly("shape", "text", "note", "shape", "shape", "text", "image", "note", "video", "note",
                    "line");
        assertThat(done.get("imported")).isEqualTo(11);

        // The frame: a rectangle without fill and its title above it.
        String frame = rows.get(0).get("data");
        assertThat(JsonPath.<Boolean>read(frame, "$.fill")).isFalse();
        assertThat(JsonPath.<Double>read(frame, "$.x")).isEqualTo(600.0);
        assertThat(JsonPath.<String>read(rows.get(1).get("data"), "$.text")).isEqualTo("Ideas");

        String note = rows.get(2).get("data");
        assertThat(JsonPath.<String>read(note, "$.color")).isEqualTo("blue");
        assertThat(JsonPath.<String>read(note, "$.text")).isEqualTo("Idea & more\nsecond line");
        assertThat(JsonPath.<Double>read(note, "$.x")).isEqualTo(-100.0);
        assertThat(JsonPath.<Double>read(note, "$.rotation")).isEqualTo(10.0);

        String star = rows.get(3).get("data");
        assertThat(JsonPath.<String>read(star, "$.shape")).isEqualTo("rectangle");
        assertThat(JsonPath.<String>read(star, "$.text")).isEqualTo("Star");
        String circle = rows.get(4).get("data");
        assertThat(JsonPath.<String>read(circle, "$.shape")).isEqualTo("ellipse");
        assertThat(JsonPath.<String>read(circle, "$.color")).isEqualTo("blue");
        assertThat(JsonPath.<Boolean>read(circle, "$.fill")).isTrue();

        String text = rows.get(5).get("data");
        assertThat(JsonPath.<String>read(text, "$.size")).isEqualTo("l");
        assertThat(JsonPath.<String>read(text, "$.color")).isEqualTo("red");

        // The picture is kept in Boardcraft.
        String image = JsonPath.read(rows.get(6).get("data"), "$.image");
        assertThat(ada.getBytes("/api/images/" + image).body()).isEqualTo(PNG);

        // The note in the frame lies in the frame's rectangle.
        String inFrame = rows.get(7).get("data");
        assertThat(JsonPath.<Double>read(inFrame, "$.x")).isEqualTo(650.0);
        assertThat(JsonPath.<Double>read(inFrame, "$.y")).isEqualTo(-250.0);

        assertThat(JsonPath.<String>read(rows.get(8).get("data"), "$.provider")).isEqualTo("youtube");
        assertThat(JsonPath.<String>read(rows.get(9).get("data"), "$.text")).isEqualTo("Card title\nCard text");

        // The arrow is docked to the star and the circle, dashed, with a head at the end only.
        String line = rows.get(10).get("data");
        assertThat(JsonPath.<String>read(line, "$.from.element")).isEqualTo(rows.get(3).get("id"));
        assertThat(JsonPath.<String>read(line, "$.from.side")).isEqualTo("right");
        assertThat(JsonPath.<String>read(line, "$.to.element")).isEqualTo(rows.get(4).get("id"));
        assertThat(JsonPath.<String>read(line, "$.to.side")).isEqualTo("left");
        assertThat(JsonPath.<String>read(line, "$.dash")).isEqualTo("dashed");
        assertThat(JsonPath.<String>read(line, "$.route")).isEqualTo("elbow");
        assertThat(JsonPath.<Boolean>read(line, "$.startHead")).isFalse();
        assertThat(JsonPath.<Boolean>read(line, "$.endHead")).isTrue();
        assertThat(JsonPath.<String>read(line, "$.label")).isEqualTo("leads to");

        // The star and the circle were grouped in Miro.
        String group = JsonPath.read(star, "$.group");
        assertThat(JsonPath.<String>read(circle, "$.group")).isEqualTo(group);
        assertThat(note).doesNotContain("\"group\"");

        // The token is kept nowhere.
        assertThat(this.jdbc.sql("SELECT count(*) FROM spring_session_attributes "
                + "WHERE position(convert_to(?, 'UTF8') in attribute_bytes) > 0")
            .param(TOKEN)
            .query(Integer.class)
            .single()).isZero();
    }

    @Test
    void connectingMiroGivesAccessForOneImport() {
        Browser ada = signedIn("ada@example.com");
        assertThat(ada.get("/api/miro").<Boolean>read("$.oauth")).isTrue();
        assertThat(ada.get("/api/miro").<Boolean>read("$.connected")).isFalse();

        Browser.Response toMiro = ada.get("/api/miro/connect");
        assertThat(toMiro.status()).isEqualTo(302);
        URI authorize = URI.create(toMiro.headers().firstValue("Location").orElseThrow());
        assertThat(authorize.getPath()).isEqualTo("/oauth/authorize");
        String state = query(authorize, "state");
        assertThat(query(authorize, "client_id")).isEqualTo("client-1");

        // A wrong state is not taken.
        Browser.Response wrong = ada.get("/api/miro/callback?code=good-code&state=other");
        assertThat(wrong.headers().firstValue("Location").orElseThrow()).endsWith("/?miro=failed");

        Browser.Response back = ada.get("/api/miro/callback?code=good-code&state=" + state);
        assertThat(back.status()).isEqualTo(302);
        assertThat(back.headers().firstValue("Location").orElseThrow()).endsWith("/?miro=connected");
        assertThat(ada.get("/api/miro").<Boolean>read("$.connected")).isTrue();

        // Another person is not connected by it.
        Browser grace = signedIn("grace@example.com");
        assertThat(grace.post("/api/miro/imports", Map.of("link", "uXjVWorkshop=")).<String>read("$.code"))
            .isEqualTo("miro_not_connected");

        Map<String, Object> done = importBoard(ada, "uXjVWorkshop=", null);
        assertThat(done.get("state")).isEqualTo("DONE");
        // The access is forgotten once the import has ended.
        assertThat(ada.get("/api/miro").<Boolean>read("$.connected")).isFalse();
    }

    @Test
    void failuresCreateNoBoard() {
        Browser ada = signedIn("ada@example.com");

        Browser.Response notALink = ada.post("/api/miro/imports",
                Map.of("link", "https://example.com/app/board/uXjVWorkshop=/", "token", TOKEN));
        assertThat(notALink.status()).isEqualTo(400);
        assertThat(notALink.<String>read("$.code")).isEqualTo("miro_link_invalid");

        assertThat(importBoard(ada, "uXjVWorkshop=", "wrong-token").get("error")).isEqualTo("miro_access_denied");
        assertThat(importBoard(ada, "uXjVNoAccess=", TOKEN).get("error")).isEqualTo("miro_board_not_found");
        assertThat(importBoard(ada, "uXjVBroken==", TOKEN).get("error")).isEqualTo("miro_unavailable");

        assertThat(this.jdbc.sql("SELECT count(*) FROM boards").query(Integer.class).single()).isZero();
    }

    @Test
    void administratorsCanSwitchTheImportOff() {
        Browser admin = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        assertThat(admin.get("/api/admin/settings").<Boolean>read("$.miroImport")).isTrue();
        assertThat(admin.get("/api/admin/settings").<Boolean>read("$.miroConnect")).isTrue();
        assertThat(grace.get("/api/session").<Boolean>read("$.miroImport")).isTrue();

        admin.put("/api/admin/settings", Map.of("miroImport", false));

        assertThat(grace.get("/api/session").<Boolean>read("$.miroImport")).isFalse();
        Browser.Response refused = grace.post("/api/miro/imports", Map.of("link", "uXjVWorkshop=", "token", TOKEN));
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.<String>read("$.code")).isEqualTo("miro_import_disabled");
    }

    @Test
    void importsOfOthersCannotBeSeen() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String id = ada.post("/api/miro/imports", Map.of("link", "uXjVWorkshop=", "token", TOKEN)).read("$.id");

        assertThat(grace.get("/api/miro/imports/" + id).status()).isEqualTo(404);
        assertThat(ada.get("/api/miro/imports/" + id).status()).isEqualTo(200);
        waitFor(ada, id);
    }

    private static Map<String, Object> importBoard(Browser browser, String link, String token) {
        Map<String, Object> body = token == null ? Map.of("link", link) : Map.of("link", link, "token", token);
        Browser.Response started = browser.post("/api/miro/imports", body);
        assertThat(started.status()).isEqualTo(201);
        assertThat(started.body()).doesNotContain(TOKEN);
        return waitFor(browser, started.read("$.id"));
    }

    private static Map<String, Object> waitFor(Browser browser, String id) {
        Instant until = Instant.now().plus(Duration.ofSeconds(20));
        while (Instant.now().isBefore(until)) {
            Map<String, Object> view = browser.get("/api/miro/imports/" + id).read("$");
            if (!"RUNNING".equals(view.get("state"))) {
                return view;
            }
            try {
                Thread.sleep(50);
            }
            catch (InterruptedException ex) {
                throw new IllegalStateException(ex);
            }
        }
        throw new AssertionError("The import did not end");
    }

    private static String query(URI uri, String name) {
        for (String part : uri.getRawQuery().split("&")) {
            if (part.startsWith(name + "=")) {
                return URLDecoder.decode(part.substring(name.length() + 1), StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    // ---- The fake Miro --------------------------------------------------------------

    private static HttpServer miro() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/v2/boards/", MiroImportTests::boards);
            server.createContext("/v1/oauth/token", MiroImportTests::token);
            server.createContext("/files/", (exchange) -> {
                if (exchange.getRequestHeaders().containsKey("Authorization")) {
                    answer(exchange, 403, "{}");
                    return;
                }
                exchange.getResponseHeaders().add("Content-Type", "image/png");
                exchange.sendResponseHeaders(200, PNG.length);
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(PNG);
                }
            });
            server.start();
            return server;
        }
        catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static void token(HttpExchange exchange) throws IOException {
        String form = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        if (!form.contains("code=good-code") || !form.contains("client_secret=secret-1")) {
            answer(exchange, 400, "{\"error\":\"invalid_grant\"}");
            return;
        }
        answer(exchange, 200, "{\"access_token\":\"" + OAUTH_TOKEN + "\",\"expires_in\":3599,\"token_type\":\"bearer\"}");
    }

    private static void boards(HttpExchange exchange) throws IOException {
        String auth = exchange.getRequestHeaders().getFirst("Authorization");
        if (!("Bearer " + TOKEN).equals(auth) && !("Bearer " + OAUTH_TOKEN).equals(auth)) {
            answer(exchange, 401, "{\"status\":401}");
            return;
        }
        String path = exchange.getRequestURI().getPath();
        String query = exchange.getRequestURI().getRawQuery();
        if (path.startsWith("/v2/boards/uXjVNoAccess=")) {
            answer(exchange, 404, "{\"status\":404}");
            return;
        }
        if (path.startsWith("/v2/boards/uXjVBroken==")) {
            if (path.endsWith("/connectors")) {
                answer(exchange, 500, "{}");
            }
            else if (path.endsWith("/items")) {
                answer(exchange, 200, "{\"data\": [], \"total\": 0}");
            }
            else {
                answer(exchange, 200, "{\"name\": \"Broken\"}");
            }
            return;
        }
        String board = "/v2/boards/uXjVWorkshop=";
        if (path.equals(board)) {
            answer(exchange, 200, "{\"id\": \"uXjVWorkshop=\", \"name\": \"Workshop\"}");
        }
        else if (path.equals(board + "/items") && "limit=10".equals(query)) {
            answer(exchange, 200, "{\"data\": [], \"total\": 10, \"size\": 0}");
        }
        else if (path.equals(board + "/items") && query.contains("cursor=page2")) {
            answer(exchange, 200, ITEMS_2);
        }
        else if (path.equals(board + "/items")) {
            if (throttled.getAndIncrement() == 0) {
                exchange.getResponseHeaders().add("Retry-After", "0");
                answer(exchange, 429, "{}");
                return;
            }
            answer(exchange, 200, ITEMS_1);
        }
        else if (path.equals(board + "/connectors")) {
            answer(exchange, 200, CONNECTORS);
        }
        else if (path.equals(board + "/groups")) {
            answer(exchange, 200, GROUPS);
        }
        else if (STYLES.containsKey(path.substring(board.length()))) {
            // The list of items carries no style; each item's own endpoint does.
            styleAsks.incrementAndGet();
            answer(exchange, 200, STYLES.get(path.substring(board.length())));
        }
        else if (path.equals(board + "/resources/img1")) {
            if (!query.contains("format=original") || !query.contains("redirect=true")) {
                answer(exchange, 400, "{}");
                return;
            }
            exchange.getResponseHeaders().add("Location", "/files/img1.png");
            exchange.sendResponseHeaders(307, -1);
            exchange.close();
        }
        else {
            answer(exchange, 404, "{}");
        }
    }

    private static void answer(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }

    private static final String ITEMS_1 = """
            {"data": [
              {"id": "n1", "type": "sticky_note",
               "data": {"content": "<p>Idea &amp; more</p><p>second line</p>", "shape": "square"},
               "position": {"x": 0, "y": 0, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 200, "height": 200, "rotation": 10}},
              {"id": "s1", "type": "shape",
               "data": {"content": "<p>Star</p>", "shape": "star"},
               "position": {"x": -300, "y": 300, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 100, "height": 100}},
              {"id": "s2", "type": "shape",
               "data": {"content": "", "shape": "circle"},
               "position": {"x": 0, "y": 300, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 100, "height": 100}},
              {"id": "t1", "type": "text",
               "data": {"content": "<p><strong>Big</strong> title</p>"},
               "position": {"x": 0, "y": -400, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 400}},
              {"id": "f1", "type": "frame",
               "data": {"title": "Ideas", "format": "custom"},
               "position": {"x": 1000, "y": 0, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 800, "height": 600}}
            ],
            "total": 10, "size": 5, "limit": 50, "cursor": "page2"}""";

    private static final String ITEMS_2 = """
            {"data": [
              {"id": "i1", "type": "image",
               "data": {"imageUrl": "%s/v2/boards/uXjVWorkshop=/resources/img1?format=preview&redirect=false",
                        "title": "Photo"},
               "position": {"x": -600, "y": 0, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 40, "height": 30}},
              {"id": "n2", "type": "sticky_note",
               "data": {"content": "In the frame"},
               "parent": {"id": "f1"},
               "position": {"x": 100, "y": 100, "origin": "center", "relativeTo": "parent_top_left"},
               "geometry": {"width": 100, "height": 100}},
              {"id": "e1", "type": "embed",
               "data": {"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "mode": "inline"},
               "position": {"x": 0, "y": 800, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 480, "height": 270}},
              {"id": "c1", "type": "card",
               "data": {"title": "Card title", "description": "<p>Card text</p>"},
               "position": {"x": 400, "y": 800, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 320, "height": 94}},
              {"id": "d1", "type": "document",
               "data": {"title": "Spec.pdf"},
               "position": {"x": 800, "y": 800, "origin": "center", "relativeTo": "canvas_center"},
               "geometry": {"width": 100, "height": 140}}
            ],
            "total": 10, "size": 5, "limit": 50}""".formatted("http://localhost:" + MIRO.getAddress().getPort());

    private static final String CONNECTORS = """
            {"data": [
              {"id": "k1", "type": "connector", "shape": "elbowed",
               "startItem": {"id": "s1", "position": {"x": "100%", "y": "50%"}},
               "endItem": {"id": "s2", "position": {"x": "0%", "y": "50%"}},
               "style": {"strokeStyle": "dashed", "startStrokeCap": "none", "endStrokeCap": "arrow",
                         "strokeColor": "#000000", "strokeWidth": "2.0"},
               "captions": [{"content": "<p>leads to</p>"}]},
              {"id": "k2", "type": "connector",
               "startItem": {"id": "gone"}, "endItem": {"id": "s2"}}
            ], "size": 2, "limit": 50}""";

    /** What the endpoints of single items answer: the item with its style, here only the style. */
    private static final Map<String, String> STYLES = Map.of(
            "/sticky_notes/n1", """
                    {"id": "n1", "type": "sticky_note", "style": {"fillColor": "light_blue", "textAlign": "center"}}""",
            "/shapes/s1", """
                    {"id": "s1", "type": "shape",
                     "style": {"fillColor": "#ffffff", "fillOpacity": "1.0", "borderColor": "#1a1a1a"}}""",
            "/shapes/s2", """
                    {"id": "s2", "type": "shape", "style": {"fillColor": "#2563eb", "fillOpacity": "1.0"}}""",
            "/texts/t1", """
                    {"id": "t1", "type": "text", "style": {"color": "#e6331a", "fontSize": "48"}}""",
            "/sticky_notes/n2", """
                    {"id": "n2", "type": "sticky_note", "style": {"fillColor": "yellow"}}""");

    private static final String GROUPS = """
            {"data": [{"id": "g1", "type": "group", "data": {"items": ["s1", "s2"]}}], "size": 1, "limit": 50}""";
}
