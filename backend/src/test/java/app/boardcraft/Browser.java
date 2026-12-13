package app.boardcraft;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.CookieManager;
import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Optional;

import com.jayway.jsonpath.JsonPath;
import tools.jackson.databind.json.JsonMapper;

/**
 * Talks to a running application the way the web app in a browser does: it keeps
 * cookies between requests and repeats the CSRF token from its cookie in a header
 * on every request that changes something. Redirects are not followed, so that
 * tests can look at them.
 */
final class Browser {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    record Response(int status, String body, java.net.http.HttpHeaders headers) {

        <T> T read(String jsonPath) {
            return JsonPath.read(this.body, jsonPath);
        }

        String code() {
            return read("$.code");
        }

        String location() {
            return this.headers.firstValue("Location").orElseThrow();
        }

        List<String> setCookies() {
            return this.headers.allValues("Set-Cookie");
        }
    }

    private final int port;

    private final CookieManager cookies = new CookieManager();

    private final HttpClient client = HttpClient.newBuilder()
        .cookieHandler(this.cookies)
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    Browser(int port) {
        this.port = port;
    }

    Response get(String path, String... headers) {
        return send(request(path, headers).GET());
    }

    Response post(String path, Object body, String... headers) {
        return send(changing(path, headers).POST(json(body)));
    }

    Response put(String path, Object body) {
        return send(changing(path).PUT(json(body)));
    }

    /** Sends bytes as they are, as the web app does with a picture. */
    Response putBytes(String path, byte[] body, String contentType) {
        if (cookie("XSRF-TOKEN").isEmpty()) {
            get("/api/session");
        }
        return send(request(path).header("Content-Type", contentType)
            .header("X-XSRF-TOKEN", cookie("XSRF-TOKEN").orElseThrow())
            .PUT(HttpRequest.BodyPublishers.ofByteArray(body)));
    }

    /** Posts bytes as they are, as the web app does with an image file. */
    Response postBytes(String path, byte[] body, String contentType) {
        if (cookie("XSRF-TOKEN").isEmpty()) {
            get("/api/session");
        }
        return send(request(path).header("Content-Type", contentType)
            .header("X-XSRF-TOKEN", cookie("XSRF-TOKEN").orElseThrow())
            .POST(HttpRequest.BodyPublishers.ofByteArray(body)));
    }

    /** The body of an answer as bytes, and its status and type. */
    HttpResponse<byte[]> getBytes(String path, String... headers) {
        try {
            return this.client.send(request(path, headers).GET().build(), HttpResponse.BodyHandlers.ofByteArray());
        }
        catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(ex);
        }
    }

    Response patch(String path, Object body) {
        return send(changing(path).method("PATCH", json(body)));
    }

    Response delete(String path) {
        return send(changing(path).DELETE());
    }

    /** A changing request as another site could forge it: with the cookies, without the token header. */
    Response postWithoutCsrfToken(String path, Object body, String... headers) {
        return send(request(path, headers).header("Content-Type", "application/json").POST(json(body)));
    }

    Optional<String> cookie(String name) {
        return this.cookies.getCookieStore()
            .getCookies()
            .stream()
            .filter((cookie) -> cookie.getName().equals(name))
            .map(HttpCookie::getValue)
            .findFirst();
    }

    /** Opens the live connection of a board from a page of this instance. */
    Socket socket(String boardId) {
        return Socket.open(socketUri(boardId), cookieHeader(), Socket.OWN_ORIGIN);
    }

    /** The status with which the live connection of a board is refused, or 101 if it is not. */
    int socketStatus(String boardId, String origin) {
        return Socket.status(socketUri(boardId), cookieHeader(), origin);
    }

    /** Opens the live connection of a guest link, with the cookies this browser has. */
    Socket guestSocket(String token) {
        return Socket.open(guestSocketUri(token), cookieHeader(), Socket.OWN_ORIGIN);
    }

    /** The status with which the live connection of a guest link is refused, or 101 if it is not. */
    int guestSocketStatus(String token) {
        return Socket.status(guestSocketUri(token), cookieHeader(), Socket.OWN_ORIGIN);
    }

    private URI guestSocketUri(String token) {
        return URI.create("ws://localhost:" + this.port + "/ws/guest/" + token);
    }

    private URI socketUri(String boardId) {
        return URI.create("ws://localhost:" + this.port + "/ws/boards/" + boardId);
    }

    private String cookieHeader() {
        return this.cookies.getCookieStore()
            .getCookies()
            .stream()
            .map((cookie) -> cookie.getName() + "=" + cookie.getValue())
            .collect(java.util.stream.Collectors.joining("; "));
    }

    /** Puts a cookie into this browser, as if it had been kept from earlier. */
    void setCookie(String name, String value) {
        HttpCookie cookie = new HttpCookie(name, value);
        cookie.setPath("/");
        // Version 1, the default of this class, would be sent as $Version="1"; name="value".
        cookie.setVersion(0);
        this.cookies.getCookieStore().add(uri("/"), cookie);
    }

    private HttpRequest.Builder changing(String path, String... headers) {
        if (cookie("XSRF-TOKEN").isEmpty()) {
            // The web app asks for the session first, too; the answer carries the token cookie.
            get("/api/session");
        }
        return request(path, headers).header("Content-Type", "application/json")
            .header("X-XSRF-TOKEN", cookie("XSRF-TOKEN").orElseThrow());
    }

    private HttpRequest.Builder request(String path, String... headers) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(uri(path)).header("Accept", "application/json");
        if (headers.length > 0) {
            builder.headers(headers);
        }
        return builder;
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + this.port + path);
    }

    private static HttpRequest.BodyPublisher json(Object body) {
        if (body == null) {
            return HttpRequest.BodyPublishers.noBody();
        }
        return HttpRequest.BodyPublishers.ofString(body instanceof String text ? text : JSON.writeValueAsString(body));
    }

    private Response send(HttpRequest.Builder request) {
        try {
            HttpResponse<String> response = this.client.send(request.build(), HttpResponse.BodyHandlers.ofString());
            return new Response(response.statusCode(), response.body(), response.headers());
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
