package app.boardcraft.miro;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.ProxySelector;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.function.IntConsumer;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.images.BoardImages;
import app.boardcraft.mcp.AddressCheck;

/**
 * Reads boards through Miro's REST API v2 with the access a person gave. Calls
 * go only to Miro's API; picture files are fetched from the address the API
 * hands out, without the person's access, over HTTPS and only from public
 * addresses. The access is never written to a log.
 */
@Component
class MiroApi {

    /** A board id as it appears in a board's link, such as {@code uXjVOfjkmAk=}. */
    static final Pattern BOARD_ID = Pattern.compile("[A-Za-z0-9_=-]{4,64}");

    /** An item id, such as {@code 3458764517517819000}. */
    private static final Pattern ITEM_ID = Pattern.compile("[A-Za-z0-9_=-]{1,64}");

    private static final Pattern BOARD_LINK = Pattern.compile("/app/(?:board|live-embed)/([A-Za-z0-9_=-]{4,64})");

    private static final Duration TIMEOUT = Duration.ofSeconds(20);

    private static final int PAGE = 50;

    /** The most pages of one list that are read: far more than a board Boardcraft can take. */
    private static final int MAX_PAGES = 1_000;

    private static final int TRIES = 6;

    private static final Duration MAX_WAIT = Duration.ofSeconds(60);

    private static final Logger log = LoggerFactory.getLogger(MiroApi.class);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .followRedirects(HttpClient.Redirect.NEVER)
        .proxy(ProxySelector.getDefault())
        .build();

    private final URI api;

    private final boolean privateFiles;

    private final AddressCheck addresses;

    MiroApi(@Value("${boardcraft.miro.api-url:https://api.miro.com}") String api,
            @Value("${boardcraft.miro.private-files:false}") boolean privateFiles, AddressCheck addresses) {
        this.api = URI.create(api.endsWith("/") ? api.substring(0, api.length() - 1) : api);
        this.privateFiles = privateFiles;
        this.addresses = addresses;
    }

    URI base() {
        return this.api;
    }

    /** The id of the board a link points at, or the text itself if it is a bare id; null for anything else. */
    static String boardId(String link) {
        if (link == null) {
            return null;
        }
        String text = link.strip();
        if (BOARD_ID.matcher(text).matches() && text.length() >= 8) {
            return text;
        }
        URI uri;
        try {
            uri = new URI(text);
        }
        catch (URISyntaxException ex) {
            return null;
        }
        String host = uri.getHost();
        if (host == null || !(host.equalsIgnoreCase("miro.com") || host.toLowerCase(Locale.ROOT).endsWith(".miro.com"))
                || uri.getRawPath() == null) {
            return null;
        }
        var matcher = BOARD_LINK.matcher(URLDecoder.decode(uri.getRawPath(), StandardCharsets.UTF_8));
        return matcher.find() ? matcher.group(1) : null;
    }

    /** The board's name. */
    String boardName(String token, String board) {
        return json(token, path(board, "")).path("name").asString("");
    }

    /** Every entry of a paged list of the board, such as {@code /items}. {@code pages} hears of each page read. */
    List<JsonNode> list(String token, String board, String what, IntConsumer pages) {
        List<JsonNode> all = new ArrayList<>();
        Set<String> cursors = new HashSet<>();
        String cursor = null;
        for (int page = 0; page < MAX_PAGES; page++) {
            String query = "?limit=" + PAGE + (cursor == null ? "" : "&cursor=" + encode(cursor));
            JsonNode answer = json(token, path(board, what + query));
            for (JsonNode entry : answer.path("data")) {
                all.add(entry);
            }
            pages.accept(all.size());
            cursor = next(answer);
            if (cursor == null || !cursors.add(cursor)) {
                return all;
            }
        }
        return all;
    }

    /**
     * One item as its own endpoint returns it, such as {@code /sticky_notes/<id>}, which unlike the list of
     * items carries its {@code style}; null if Miro no longer has it.
     */
    JsonNode item(String token, String board, String kind, String id) {
        if (!ITEM_ID.matcher(id).matches()) {
            return null;
        }
        try {
            return json(token, path(board, "/" + kind + "/" + id));
        }
        catch (MiroFailure ex) {
            if (ex.code().equals("miro_board_not_found")) {
                return null;
            }
            throw ex;
        }
    }

    /** The number of items Miro reports for the board, or -1 where it says none. */
    int itemTotal(String token, String board) {
        JsonNode answer = json(token, path(board, "/items?limit=10"));
        return answer.path("total").isNumber() ? answer.path("total").intValue() : -1;
    }

    /**
     * The original file of a picture, at most {@link BoardImages#MAX_SIZE}; null where it cannot be had, which
     * leaves out its image and nothing else.
     */
    byte[] picture(String token, String imageUrl) {
        URI uri;
        try {
            uri = withOriginal(new URI(imageUrl));
        }
        catch (URISyntaxException ex) {
            return null;
        }
        if (!sameOrigin(uri, this.api)) {
            // Only Miro's own API is asked with the person's access.
            return null;
        }
        try {
            HttpResponse<InputStream> answer = send(HttpRequest.newBuilder(uri)
                .timeout(TIMEOUT)
                .header("Authorization", "Bearer " + token)
                .GET()
                .build());
            int status = answer.statusCode();
            if (status == 200) {
                return read(answer);
            }
            answer.body().close();
            if (status / 100 != 3) {
                return null;
            }
            String location = answer.headers().firstValue("Location").orElse(null);
            if (location == null) {
                return null;
            }
            URI file = uri.resolve(location);
            if (!allowedFile(file)) {
                return null;
            }
            HttpResponse<InputStream> download = this.http.send(HttpRequest.newBuilder(file).timeout(TIMEOUT).GET().build(),
                    HttpResponse.BodyHandlers.ofInputStream());
            if (download.statusCode() != 200) {
                download.body().close();
                return null;
            }
            return read(download);
        }
        catch (IOException | IllegalArgumentException | MiroFailure ex) {
            log.info("A picture of a Miro board could not be fetched: {}", ex.getMessage());
            return null;
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return null;
        }
    }

    private static byte[] read(HttpResponse<InputStream> answer) throws IOException {
        try (InputStream body = answer.body()) {
            byte[] bytes = body.readNBytes(BoardImages.MAX_SIZE + 1);
            return bytes.length > BoardImages.MAX_SIZE ? null : bytes;
        }
    }

    /** The address of a picture asking for its original file and a redirect to it. */
    private static URI withOriginal(URI uri) throws URISyntaxException {
        List<String> parts = new ArrayList<>();
        if (uri.getRawQuery() != null) {
            for (String part : uri.getRawQuery().split("&")) {
                if (!part.startsWith("format=") && !part.startsWith("redirect=") && !part.isEmpty()) {
                    parts.add(part);
                }
            }
        }
        parts.add("format=original");
        parts.add("redirect=true");
        return new URI(uri.getScheme() + "://" + uri.getRawAuthority() + uri.getRawPath() + "?"
                + String.join("&", parts));
    }

    private static boolean sameOrigin(URI a, URI b) {
        return a.getScheme() != null && a.getScheme().equalsIgnoreCase(b.getScheme()) && a.getHost() != null
                && a.getHost().equalsIgnoreCase(b.getHost()) && a.getPort() == b.getPort()
                && a.getRawUserInfo() == null;
    }

    private boolean allowedFile(URI file) {
        if (file.getHost() == null || file.getRawUserInfo() != null) {
            return false;
        }
        if (this.privateFiles) {
            return "https".equals(file.getScheme()) || "http".equals(file.getScheme());
        }
        if (!"https".equals(file.getScheme())) {
            return false;
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(file.getHost())) {
                if (!this.addresses.isPublic(address)) {
                    return false;
                }
            }
            return true;
        }
        catch (UnknownHostException ex) {
            return false;
        }
    }

    private URI path(String board, String rest) {
        if (!BOARD_ID.matcher(board).matches()) {
            throw new MiroFailure("miro_link_invalid", "This is not the link of a Miro board.");
        }
        return URI.create(this.api + "/v2/boards/" + board + rest);
    }

    private JsonNode json(String token, URI uri) {
        HttpResponse<InputStream> answer;
        try {
            answer = send(HttpRequest.newBuilder(uri)
                .timeout(TIMEOUT)
                .header("Authorization", "Bearer " + token)
                .header("Accept", "application/json")
                .GET()
                .build());
        }
        catch (IOException ex) {
            log.info("Miro could not be reached: {}", ex.getMessage());
            throw unavailable();
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw unavailable();
        }
        int status = answer.statusCode();
        try (InputStream body = answer.body()) {
            if (status == 401) {
                throw new MiroFailure("miro_access_denied", "Miro did not accept the access.");
            }
            if (status == 403 || status == 404) {
                throw new MiroFailure("miro_board_not_found", "Miro did not allow access to this board.");
            }
            if (status != 200) {
                log.info("Miro answered {}", status);
                throw unavailable();
            }
            JsonNode node = JSON.readTree(body.readNBytes(20 * 1024 * 1024));
            if (!node.isObject()) {
                throw unavailable();
            }
            return node;
        }
        catch (IOException | JacksonException ex) {
            throw unavailable();
        }
    }

    /** Sends a request to Miro, waiting and trying again while Miro says it is asked too often. */
    private HttpResponse<InputStream> send(HttpRequest request) throws IOException, InterruptedException {
        for (int attempt = 1;; attempt++) {
            HttpResponse<InputStream> answer = this.http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            int status = answer.statusCode();
            boolean again = status == 429 || status == 502 || status == 503 || status == 504;
            if (!again || attempt >= TRIES) {
                return answer;
            }
            answer.body().close();
            Duration wait = answer.headers()
                .firstValue("Retry-After")
                .flatMap(MiroApi::seconds)
                .orElse(Duration.ofSeconds(1L << Math.min(attempt, 5)));
            Thread.sleep(Math.min(wait.toMillis(), MAX_WAIT.toMillis()));
        }
    }

    private static java.util.Optional<Duration> seconds(String value) {
        try {
            return java.util.Optional.of(Duration.ofSeconds(Math.max(0, Long.parseLong(value.strip()))));
        }
        catch (NumberFormatException ex) {
            return java.util.Optional.empty();
        }
    }

    /** The cursor of the next page, from the field {@code cursor} or the link to the next page. */
    private static String next(JsonNode answer) {
        String cursor = answer.path("cursor").asString("");
        if (!cursor.isEmpty()) {
            return cursor;
        }
        String link = answer.path("links").path("next").asString("");
        int at = link.indexOf("cursor=");
        if (at < 0) {
            return null;
        }
        String rest = link.substring(at + "cursor=".length());
        int amp = rest.indexOf('&');
        String raw = amp < 0 ? rest : rest.substring(0, amp);
        String decoded = URLDecoder.decode(raw, StandardCharsets.UTF_8);
        return decoded.isEmpty() ? null : decoded;
    }

    private static String encode(String value) {
        return java.net.URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static MiroFailure unavailable() {
        return new MiroFailure("miro_unavailable", "Miro could not be reached. Try again later.");
    }
}
