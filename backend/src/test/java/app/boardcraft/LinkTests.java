package app.boardcraft;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import app.boardcraft.images.BoardImages;

import static org.assertj.core.api.Assertions.assertThat;

/** Link cards (#390): turning an address into a card, its kept pictures and the element. */
class LinkTests extends IntegrationTest {

    private static final HttpServer SITE = site();

    private static final String BASE = "http://localhost:" + SITE.getAddress().getPort();

    @Autowired
    BoardImages images;

    @DynamicPropertySource
    static void localSite(DynamicPropertyRegistry registry) {
        registry.add("boardcraft.links.allow-private", () -> "true");
    }

    @Test
    void anEditorTurnsAnAddressIntoACardWithItsPicturesKept() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Links");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role",
                "viewer")).status()).isEqualTo(201);

        Browser.Response resolved = ada.post("/api/boards/" + board + "/links", Map.of("url", BASE + "/article"));

        assertThat(resolved.status()).isEqualTo(200);
        assertThat(resolved.<String>read("$.url")).isEqualTo(BASE + "/article");
        assertThat(resolved.<String>read("$.title")).isEqualTo("A good read");
        assertThat(resolved.<String>read("$.description")).isEqualTo("What it is about");
        assertThat(resolved.<String>read("$.site")).isEqualTo("Example");
        assertThat(resolved.<String>read("$.favicon")).startsWith("data:image/png;base64,");
        String image = resolved.read("$.image");
        // Members get the picture from Boardcraft, not from the site.
        assertThat(grace.getBytes("/api/images/" + image).statusCode()).isEqualTo(200);

        // A viewer cannot add cards.
        assertThat(grace.post("/api/boards/" + board + "/links", Map.of("url", BASE + "/article")).status())
            .isEqualTo(403);

        // The card keeps its picture while it is on the board.
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.send("put", Map.of("elements", List.of(card(image, resolved.read("$.favicon")))));
        tab.next("elements");
        this.clock.advance(Duration.ofDays(3));
        assertThat(this.images.purge()).isZero();
        String copy = ada.post("/api/boards/" + board + "/duplicate", Map.of()).read("$.id");
        Socket copyTab = ada.socket(copy);
        String copiedImage = JsonPath.read(copyTab.next("init"), "$.elements[0].data.image");
        assertThat(copiedImage).isNotEqualTo(image);
        assertThat(ada.getBytes("/api/images/" + copiedImage).statusCode()).isEqualTo(200);
    }

    @Test
    void aPageThatCannotBeReadLeavesTheDomain() {
        Browser ada = signedIn("ada@example.com");
        String path = "/api/boards/" + createBoard(ada, "Links") + "/links";

        Browser.Response missing = ada.post(path, Map.of("url", BASE + "/missing"));
        assertThat(missing.status()).isEqualTo(200);
        assertThat(missing.<String>read("$.title")).isEmpty();
        assertThat(missing.<String>read("$.site")).isEqualTo("localhost");
        assertThat(missing.<Object>read("$.image")).isNull();
        assertThat(missing.<Object>read("$.favicon")).isNull();

        Browser.Response script = ada.post(path, Map.of("url", "javascript:alert(1)"));
        assertThat(script.status()).isEqualTo(400);
        assertThat(script.<String>read("$.code")).isEqualTo("not_a_link");
    }

    private static Map<String, Object> card(String image, String favicon) {
        Map<String, Object> data = new HashMap<>();
        data.put("x", 0);
        data.put("y", 0);
        data.put("w", 320);
        data.put("h", 264);
        data.put("url", BASE + "/article");
        data.put("title", "A good read");
        data.put("description", "");
        data.put("site", "Example");
        data.put("image", image);
        data.put("favicon", favicon);
        return Map.of("id", UUID.randomUUID().toString(), "type", "link", "z", 1, "data", data);
    }

    /** A web site with one article, its picture and its icon. */
    private static HttpServer site() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/article", (exchange) -> send(exchange, "text/html; charset=utf-8", """
                    <html><head><title>Fallback</title>
                    <meta property="og:title" content="A good read">
                    <meta property="og:description" content="What it is about">
                    <meta property="og:site_name" content="Example">
                    <meta property="og:image" content="/teaser.png">
                    <link rel="icon" href="/icon.png">
                    </head><body>Text</body></html>
                    """.getBytes(StandardCharsets.UTF_8)));
            server.createContext("/teaser.png", (exchange) -> send(exchange, "image/png", Images.png(120, 63)));
            server.createContext("/icon.png", (exchange) -> send(exchange, "image/png", Images.png(64, 64)));
            server.createContext("/missing", (exchange) -> {
                exchange.sendResponseHeaders(404, -1);
                exchange.close();
            });
            server.start();
            return server;
        }
        catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static void send(HttpExchange exchange, String type, byte[] body) throws IOException {
        exchange.getResponseHeaders().add("Content-Type", type);
        exchange.sendResponseHeaders(200, body.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(body);
        }
    }
}
