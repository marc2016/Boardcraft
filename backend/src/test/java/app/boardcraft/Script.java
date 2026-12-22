package app.boardcraft;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import tools.jackson.databind.json.JsonMapper;

/** A script in tests that calls the public API with a bearer token, without cookies. */
final class Script {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final HttpClient CLIENT = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();

    private final int port;

    private final String token;

    Script(int port, String token) {
        this.port = port;
        this.token = token;
    }

    Browser.Response get(String path, String... headers) {
        return send(request(path, headers).GET());
    }

    Browser.Response post(String path, Object body) {
        return send(request(path).POST(json(body)));
    }

    Browser.Response patch(String path, Object body) {
        return send(request(path).method("PATCH", json(body)));
    }

    Browser.Response delete(String path) {
        return send(request(path).DELETE());
    }

    Browser.Response postRaw(String path, String body) {
        return send(request(path).POST(HttpRequest.BodyPublishers.ofString(body)));
    }

    private HttpRequest.Builder request(String path, String... headers) {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + this.port + path))
            .header("Content-Type", "application/json");
        if (this.token != null) {
            request.header("Authorization", "Bearer " + this.token);
        }
        if (headers.length > 0) {
            request.headers(headers);
        }
        return request;
    }

    private static HttpRequest.BodyPublisher json(Object body) {
        return HttpRequest.BodyPublishers.ofString(body instanceof String text ? text : JSON.writeValueAsString(body));
    }

    private static Browser.Response send(HttpRequest.Builder request) {
        try {
            HttpResponse<String> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
            return new Browser.Response(response.statusCode(), response.body(), response.headers());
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
