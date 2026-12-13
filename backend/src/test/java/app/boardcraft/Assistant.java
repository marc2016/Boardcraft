package app.boardcraft;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

import com.jayway.jsonpath.JsonPath;
import tools.jackson.databind.json.JsonMapper;

/** An MCP client in tests: JSON-RPC over HTTP to /mcp with a bearer token, and plain OAuth calls. */
final class Assistant {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final HttpClient CLIENT = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();

    record Answer(int status, String body, java.net.http.HttpHeaders headers) {

        <T> T read(String path) {
            return JsonPath.read(this.body, path);
        }

        /** The tool's result as JSON text, for a tools/call. */
        String result() {
            return read("$.result.content[0].text");
        }

        boolean failed() {
            Boolean error = read("$.result.isError");
            return Boolean.TRUE.equals(error);
        }
    }

    private final int port;

    private final String token;

    private final AtomicLong ids = new AtomicLong();

    Assistant(int port, String token) {
        this.port = port;
        this.token = token;
    }

    Answer initialize() {
        return rpc("initialize", Map.of("protocolVersion", "2025-06-18", "capabilities", Map.of(), "clientInfo",
                Map.of("name", "test", "version", "1")));
    }

    Answer call(String tool, Map<String, ?> arguments) {
        return rpc("tools/call", Map.of("name", tool, "arguments", arguments));
    }

    Answer rpc(String method, Map<String, ?> params) {
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("jsonrpc", "2.0");
        message.put("id", this.ids.incrementAndGet());
        message.put("method", method);
        message.put("params", params);
        return post(JSON.writeValueAsString(message), null);
    }

    Answer post(String body, String origin) {
        HttpRequest.Builder request = HttpRequest.newBuilder(uri("/mcp"))
            .header("Content-Type", "application/json")
            .header("Accept", "application/json, text/event-stream")
            .POST(HttpRequest.BodyPublishers.ofString(body));
        if (this.token != null) {
            request.header("Authorization", "Bearer " + this.token);
        }
        if (origin != null) {
            request.header("Origin", origin);
        }
        return send(request);
    }

    Answer get(String path) {
        return send(HttpRequest.newBuilder(uri(path)).GET());
    }

    Answer postJson(String path, Object body) {
        return send(HttpRequest.newBuilder(uri(path))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(body))));
    }

    Answer postForm(String path, Map<String, String> form) {
        String body = form.entrySet()
            .stream()
            .map((e) -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
            .collect(Collectors.joining("&"));
        return send(HttpRequest.newBuilder(uri(path))
            .header("Content-Type", "application/x-www-form-urlencoded")
            .POST(HttpRequest.BodyPublishers.ofString(body)));
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + this.port + path);
    }

    private static Answer send(HttpRequest.Builder request) {
        try {
            HttpResponse<String> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
            return new Answer(response.statusCode(), response.body(), response.headers());
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(ex);
        }
    }
}
