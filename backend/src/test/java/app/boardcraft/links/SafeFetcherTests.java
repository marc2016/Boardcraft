package app.boardcraft.links;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SafeFetcherTests {

    private static HttpServer server;

    private static String base;

    @BeforeAll
    static void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.createContext("/page", (exchange) -> {
            byte[] body = "<title>Hi</title>".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "text/html");
            exchange.sendResponseHeaders(200, body.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(body);
            }
        });
        server.createContext("/loop", (exchange) -> {
            exchange.getResponseHeaders().add("Location", "/loop");
            exchange.sendResponseHeaders(302, -1);
            exchange.close();
        });
        server.createContext("/big", (exchange) -> {
            exchange.getResponseHeaders().add("Content-Type", "image/png");
            exchange.sendResponseHeaders(200, 0);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(new byte[5000]);
            }
        });
        server.createContext("/moved", (exchange) -> {
            exchange.getResponseHeaders().add("Location", "/page");
            exchange.sendResponseHeaders(301, -1);
            exchange.close();
        });
        server.start();
        base = "http://localhost:" + server.getAddress().getPort();
    }

    @AfterAll
    static void stop() {
        server.stop(0);
    }

    @Test
    void neverAsksTheOwnMachineOrPrivateNetworks() throws IOException {
        try (SafeFetcher fetcher = new SafeFetcher(2000, false)) {
            assertThat(fetcher.fetch(URI.create(base + "/page"), "*/*", 1000)).isEmpty();
            assertThat(fetcher.fetch(URI.create("http://localhost/page"), "*/*", 1000)).isEmpty();
            assertThat(fetcher.fetch(URI.create("http://127.0.0.1/page"), "*/*", 1000)).isEmpty();
            assertThat(fetcher.fetch(URI.create("http://[::1]/page"), "*/*", 1000)).isEmpty();
            assertThat(fetcher.allowed(URI.create("http://169.254.169.254/latest/meta-data/"))).isFalse();
            assertThat(fetcher.allowed(URI.create("http://10.0.0.1/"))).isFalse();
            assertThat(fetcher.allowed(URI.create("https://example.com:22/"))).isFalse();
            assertThat(fetcher.allowed(URI.create("https://example.com/"))).isTrue();
        }
    }

    @Test
    void followsRedirectsAFewTimesAndCutsAnswers() throws IOException {
        try (SafeFetcher fetcher = new SafeFetcher(2000, true)) {
            SafeFetcher.Fetched page = fetcher.fetch(URI.create(base + "/moved"), "*/*", 1000).orElseThrow();
            assertThat(page.uri()).hasToString(base + "/page");
            assertThat(new String(page.body(), StandardCharsets.UTF_8)).isEqualTo("<title>Hi</title>");
            assertThat(fetcher.fetch(URI.create(base + "/loop"), "*/*", 1000)).isEmpty();
            assertThat(fetcher.fetch(URI.create(base + "/big"), "*/*", 1000)).isEmpty();
        }
    }
}
