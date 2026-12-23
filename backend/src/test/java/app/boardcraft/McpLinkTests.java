package app.boardcraft;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

/** Link cards made through the tools of assistants (#396). */
class McpLinkTests extends IntegrationTest {

    private static final HttpServer SITE = site();

    private static final String BASE = "http://localhost:" + SITE.getAddress().getPort();

    @DynamicPropertySource
    static void localSite(DynamicPropertyRegistry registry) {
        registry.add("boardcraft.links.allow-private", () -> "true");
    }

    @Test
    void aLinkCardIsMadeFromWhatThePageSays() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Links");
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer created = claude.call("create_elements", Map.of("boardId", board, "elements",
                List.of(Map.of("type", "link", "url", BASE + "/article"),
                        Map.of("type", "link", "url", BASE + "/plain"))));
        assertThat(created.failed()).as(created.result()).isFalse();
        // With a picture a card is as large as a new card with a picture in the app; without one, lower.
        assertThat(JsonPath.<List<Number>>read(created.result(), "$.created[*].h").stream().map(Number::intValue))
            .containsExactly(288, 72);

        String read = claude.call("read_board", Map.of("boardId", board)).result();
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'link')].url"))
            .containsExactly(BASE + "/article", BASE + "/plain");
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'link')].title"))
            .contains("A good read");
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'link')].description"))
            .containsExactly("What it is about");
        assertThat(JsonPath.<List<String>>read(read, "$.elements[?(@.type == 'link')].site")).contains("Example");
    }

    @Test
    void onlyWebAddressesAndFewAtATime() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Links");
        Assistant claude = assistant(personalToken(ada, "write"));

        Assistant.Answer file = claude.call("create_elements",
                Map.of("boardId", board, "elements", List.of(Map.of("type", "link", "url", "file:///etc/passwd"))));
        assertThat(file.failed()).isTrue();
        assertThat(file.result()).contains("no web address");

        Assistant.Answer many = claude.call("create_elements", Map.of("boardId", board, "elements",
                Collections.nCopies(6, Map.of("type", "link", "url", BASE + "/plain"))));
        assertThat(many.failed()).isTrue();
        assertThat(many.result()).contains("At most 5 link cards");
    }

    private static HttpServer site() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/article", (exchange) -> send(exchange, "text/html; charset=utf-8", """
                    <html><head><title>Fallback</title>
                    <meta property="og:title" content="A good read">
                    <meta property="og:description" content="What it is about">
                    <meta property="og:site_name" content="Example">
                    <meta property="og:image" content="/teaser.png">
                    </head><body>Text</body></html>
                    """.getBytes(StandardCharsets.UTF_8)));
            server.createContext("/teaser.png", (exchange) -> send(exchange, "image/png", Images.png(120, 63)));
            server.createContext("/plain", (exchange) -> send(exchange, "text/plain", "hello".getBytes()));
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

    private String personalToken(Browser browser, String access) {
        Browser.Response created = browser.post("/api/account/assistants/tokens",
                Map.of("name", "Claude", "access", access, "days", 90));
        assertThat(created.status()).as(created.body()).isEqualTo(201);
        return created.read("$.token");
    }
}
