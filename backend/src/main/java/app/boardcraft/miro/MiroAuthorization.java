package app.boardcraft.miro;

import java.io.IOException;
import java.net.ProxySelector;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.config.BoardcraftSettings;

/**
 * Connecting a person's Miro account through the Miro app the administrator
 * registered ({@code BOARDCRAFT_MIRO_CLIENT_ID} and {@code
 * BOARDCRAFT_MIRO_CLIENT_SECRET}). The access Miro grants is kept in memory
 * only, for an hour at most, and is forgotten when an import ends; it never
 * reaches the database or a log.
 */
@Component
public class MiroAuthorization {

    /** How long a person has to allow access in Miro. */
    private static final Duration STATE_LIFETIME = Duration.ofMinutes(10);

    /** The longest an access is kept, as long as Miro's access tokens last. */
    private static final Duration ACCESS_LIFETIME = Duration.ofMinutes(55);

    private static final Logger log = LoggerFactory.getLogger(MiroAuthorization.class);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final SecureRandom RANDOM = new SecureRandom();

    private record Pending(UUID account, Instant until) {
    }

    private record Access(String token, Instant until) {
    }

    private final String clientId;

    private final String clientSecret;

    private final URI authorize;

    private final MiroApi api;

    private final BoardcraftSettings settings;

    private final Clock clock;

    private final Map<String, Pending> pending = new ConcurrentHashMap<>();

    private final Map<UUID, Access> access = new ConcurrentHashMap<>();

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .followRedirects(HttpClient.Redirect.NEVER)
        .proxy(ProxySelector.getDefault())
        .build();

    MiroAuthorization(@Value("${boardcraft.miro.client-id:}") String clientId,
            @Value("${boardcraft.miro.client-secret:}") String clientSecret,
            @Value("${boardcraft.miro.authorize-url:https://miro.com/oauth/authorize}") String authorize, MiroApi api,
            BoardcraftSettings settings, Clock clock) {
        this.clientId = clientId == null ? "" : clientId.strip();
        this.clientSecret = clientSecret == null ? "" : clientSecret.strip();
        this.authorize = URI.create(authorize);
        this.api = api;
        this.settings = settings;
        this.clock = clock;
        if (this.clientId.isEmpty() != this.clientSecret.isEmpty()) {
            log.warn("Connecting Miro needs both BOARDCRAFT_MIRO_CLIENT_ID and BOARDCRAFT_MIRO_CLIENT_SECRET; "
                    + "until both are set, people import from Miro with a token only.");
        }
    }

    /** Whether the administrator registered a Miro app, so that people can connect Miro. */
    public boolean configured() {
        return !this.clientId.isEmpty() && !this.clientSecret.isEmpty();
    }

    /** The address Miro sends people back to. */
    String redirectUri() {
        return this.settings.link("/api/miro/callback");
    }

    /** Where to send the person to allow access in Miro. */
    URI start(UUID account) {
        if (!configured()) {
            throw new MiroFailure("miro_not_configured", "No Miro app is configured on this instance.");
        }
        sweep();
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        this.pending.put(state, new Pending(account, this.clock.instant().plus(STATE_LIFETIME)));
        return URI.create(this.authorize + "?response_type=code&client_id=" + encode(this.clientId)
                + "&redirect_uri=" + encode(redirectUri()) + "&state=" + encode(state));
    }

    /** Takes the answer Miro sent the person back with. @return whether the person is connected now */
    boolean finish(UUID account, String code, String state) {
        Pending started = state == null ? null : this.pending.remove(state);
        if (started == null || !started.account().equals(account) || started.until().isBefore(this.clock.instant())
                || code == null || code.isBlank() || !configured()) {
            return false;
        }
        URI uri = URI.create(this.api.base() + "/v1/oauth/token");
        String form = "grant_type=authorization_code&client_id=" + encode(this.clientId) + "&client_secret="
                + encode(this.clientSecret) + "&code=" + encode(code) + "&redirect_uri=" + encode(redirectUri());
        try {
            HttpResponse<byte[]> answer = this.http.send(HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build(), HttpResponse.BodyHandlers.ofByteArray());
            if (answer.statusCode() != 200) {
                log.info("Miro answered {} when asked for access", answer.statusCode());
                return false;
            }
            JsonNode json = JSON.readTree(answer.body());
            String token = json.path("access_token").asString("");
            if (token.isEmpty()) {
                return false;
            }
            long seconds = json.path("expires_in").isNumber() ? json.path("expires_in").longValue() : 3600;
            Duration lifetime = Duration.ofSeconds(Math.max(60, seconds - 60));
            if (lifetime.compareTo(ACCESS_LIFETIME) > 0) {
                lifetime = ACCESS_LIFETIME;
            }
            this.access.put(account, new Access(token, this.clock.instant().plus(lifetime)));
            return true;
        }
        catch (IOException | JacksonException ex) {
            log.info("Miro could not be asked for access: {}", ex.getMessage());
            return false;
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    /** The access the person gave by connecting Miro, while it lasts. */
    Optional<String> token(UUID account) {
        Access given = this.access.get(account);
        if (given == null) {
            return Optional.empty();
        }
        if (given.until().isBefore(this.clock.instant())) {
            this.access.remove(account, given);
            return Optional.empty();
        }
        return Optional.of(given.token());
    }

    boolean connected(UUID account) {
        return token(account).isPresent();
    }

    /** Forgets the person's access, as when an import with it has ended. */
    void forget(UUID account) {
        this.access.remove(account);
    }

    private void sweep() {
        Instant now = this.clock.instant();
        this.pending.values().removeIf((started) -> started.until().isBefore(now));
        this.access.values().removeIf((given) -> given.until().isBefore(now));
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
