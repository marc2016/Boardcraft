package app.boardcraft.mcp;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.Array;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Repository;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static app.boardcraft.mcp.Secrets.timestamp;

/**
 * The clients of the authorization server: those that registered themselves
 * (RFC 7591), and those whose id is the address of a Client ID Metadata
 * Document, which is fetched when needed.
 */
@Repository
public class OAuthClients {

    static final int MOST_REDIRECT_URIS = 5;

    static final int MAX_NAME = 100;

    /** A registered client that was never used for this long is removed. */
    private static final Duration UNUSED = Duration.ofDays(30);

    private static final Duration DOCUMENT_KEPT = Duration.ofHours(1);

    private static final Duration FETCH_TIMEOUT = Duration.ofSeconds(5);

    private static final int MAX_DOCUMENT = 64 * 1024;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final Logger log = LoggerFactory.getLogger(OAuthClients.class);

    private record Kept(OAuthClient client, Instant until) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    private final AddressCheck addresses;

    private final HttpClient http;

    private final Map<String, Kept> documents = new ConcurrentHashMap<>();

    OAuthClients(JdbcClient jdbc, Clock clock, AddressCheck addresses) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.addresses = addresses;
        this.http = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NEVER)
            .connectTimeout(FETCH_TIMEOUT)
            .proxy(HttpClient.Builder.NO_PROXY)
            .build();
    }

    /** Registers a client. The caller has checked name and redirect addresses. */
    OAuthClient register(String name, List<String> redirectUris) {
        Instant now = this.clock.instant();
        String clientId = UUID.randomUUID().toString();
        this.jdbc.sql("""
                INSERT INTO oauth_clients (client_id, name, redirect_uris, created_at, last_used_at)
                VALUES (?, ?, ?, ?, ?)
                """).params(clientId, name, redirectUris.toArray(String[]::new), timestamp(now), timestamp(now)).update();
        return new OAuthClient(clientId, name, List.copyOf(redirectUris), false);
    }

    /** The client with this id, fetching its metadata document if the id is its address. */
    Optional<OAuthClient> find(String clientId) {
        if (clientId == null || clientId.isBlank() || clientId.length() > 2000) {
            return Optional.empty();
        }
        if (isDocumentAddress(clientId)) {
            return document(clientId);
        }
        return this.jdbc.sql("SELECT client_id, name, redirect_uris FROM oauth_clients WHERE client_id = ?")
            .param(clientId)
            .query((rs, row) -> new OAuthClient(rs.getString("client_id"), rs.getString("name"),
                    strings(rs.getArray("redirect_uris")), false))
            .optional();
    }

    void used(String clientId) {
        this.jdbc.sql("UPDATE oauth_clients SET last_used_at = ? WHERE client_id = ?")
            .params(timestamp(this.clock.instant()), clientId)
            .update();
    }

    /** Removes registered clients nobody used for a month and nobody is connected with. */
    @Scheduled(fixedDelay = 6, initialDelay = 1, timeUnit = TimeUnit.HOURS)
    void purge() {
        this.jdbc.sql("""
                DELETE FROM oauth_clients c WHERE last_used_at < ?
                    AND NOT EXISTS (SELECT 1 FROM oauth_grants g WHERE g.client_id = c.client_id AND g.revoked_at IS NULL)
                """).param(timestamp(this.clock.instant().minus(UNUSED))).update();
    }

    static boolean isDocumentAddress(String clientId) {
        if (!clientId.startsWith("https://")) {
            return false;
        }
        try {
            URI uri = new URI(clientId);
            return uri.getHost() != null && uri.getRawPath() != null && uri.getRawPath().length() > 1
                    && uri.getRawFragment() == null && uri.getRawUserInfo() == null;
        }
        catch (URISyntaxException ex) {
            return false;
        }
    }

    private Optional<OAuthClient> document(String clientId) {
        Instant now = this.clock.instant();
        Kept kept = this.documents.get(clientId);
        if (kept != null && kept.until().isAfter(now)) {
            return Optional.of(kept.client());
        }
        Optional<OAuthClient> fetched = fetch(clientId);
        fetched.ifPresent((client) -> {
            if (this.documents.size() > 1_000) {
                this.documents.clear();
            }
            this.documents.put(clientId, new Kept(client, now.plus(DOCUMENT_KEPT)));
        });
        return fetched;
    }

    /**
     * Fetches a metadata document: only from a public address, over https,
     * without redirects, quickly and small. The host's addresses are resolved and
     * checked before the request; the JVM keeps a looked-up name for a while, so
     * the request goes to an address that was checked.
     */
    private Optional<OAuthClient> fetch(String clientId) {
        try {
            URI uri = new URI(clientId);
            InetAddress[] resolved = InetAddress.getAllByName(uri.getHost());
            for (InetAddress address : resolved) {
                if (!this.addresses.isPublic(address)) {
                    log.info("Client metadata at {} not fetched: {} is not a public address", clientId, address);
                    return Optional.empty();
                }
            }
            HttpRequest request = HttpRequest.newBuilder(uri)
                .timeout(FETCH_TIMEOUT)
                .header("Accept", "application/json")
                .GET()
                .build();
            HttpResponse<InputStream> response = this.http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() != 200) {
                    return Optional.empty();
                }
                byte[] bytes = body.readNBytes(MAX_DOCUMENT + 1);
                if (bytes.length > MAX_DOCUMENT) {
                    return Optional.empty();
                }
                return parseDocument(clientId, JSON.readTree(bytes));
            }
        }
        catch (URISyntaxException | UnknownHostException | JacksonException | IllegalArgumentException ex) {
            return Optional.empty();
        }
        catch (IOException ex) {
            log.info("Client metadata at {} not fetched: {}", clientId, ex.toString());
            return Optional.empty();
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }

    static Optional<OAuthClient> parseDocument(String clientId, JsonNode document) {
        if (document == null || !document.isObject() || !clientId.equals(document.path("client_id").asString(null))) {
            return Optional.empty();
        }
        String method = document.path("token_endpoint_auth_method").asString("none");
        if (!method.equals("none")) {
            return Optional.empty();
        }
        List<String> redirects = new ArrayList<>();
        JsonNode list = document.path("redirect_uris");
        if (!list.isArray() || list.isEmpty() || list.size() > 20) {
            return Optional.empty();
        }
        for (JsonNode one : list) {
            String uri = one.asString(null);
            if (!RedirectUris.acceptable(uri)) {
                return Optional.empty();
            }
            redirects.add(uri);
        }
        String name = document.path("client_name").asString("").strip();
        if (name.isEmpty()) {
            name = URI.create(clientId).getHost();
        }
        if (name.length() > MAX_NAME) {
            name = name.substring(0, MAX_NAME);
        }
        return Optional.of(new OAuthClient(clientId, name, List.copyOf(redirects), true));
    }

    private static List<String> strings(Array array) throws SQLException {
        return List.of((String[]) array.getArray());
    }
}
