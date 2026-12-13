package app.boardcraft.mcp;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.config.BoardcraftSettings;

import static app.boardcraft.mcp.Secrets.instant;
import static app.boardcraft.mcp.Secrets.timestamp;

/**
 * The authorization code flow with PKCE, from the client's request over the
 * person's consent to tokens, and the grants it leaves: one per connected app,
 * with a refresh token that rotates.
 */
@Service
public class OAuthFlow {

    /** How long a person has to agree after the client asked. */
    static final Duration REQUEST_LIFETIME = Duration.ofMinutes(10);

    /** How long a code may wait to be exchanged. */
    static final Duration CODE_LIFETIME = Duration.ofMinutes(5);

    /** A connection unused for this long ends. */
    static final Duration GRANT_IDLE = Duration.ofDays(90);

    static final String CODE_PREFIX = "bcc_";

    static final String REFRESH_PREFIX = "bcr_";

    /** What the consent page shows about a request. */
    public record Pending(UUID id, String clientName, boolean clientChecked, String clientId, String returnsTo,
            List<String> scopes) {
    }

    /** A connected app, as the settings list it. */
    public record Connected(UUID id, String name, boolean checked, List<String> scopes, Instant createdAt,
            Instant lastUsedAt) {
    }

    /** What the token endpoint answers. */
    record Tokens(String accessToken, long expiresIn, String refreshToken, String scope) {

        Map<String, Object> json() {
            Map<String, Object> json = new LinkedHashMap<>();
            json.put("access_token", this.accessToken);
            json.put("token_type", "Bearer");
            json.put("expires_in", this.expiresIn);
            json.put("refresh_token", this.refreshToken);
            json.put("scope", this.scope);
            return json;
        }
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    private final AccessTokens tokens;

    private final BoardcraftSettings settings;

    OAuthFlow(JdbcClient jdbc, Clock clock, AccessTokens tokens, BoardcraftSettings settings) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.tokens = tokens;
        this.settings = settings;
    }

    /** The issuer: the app's own address. */
    String issuer() {
        return this.settings.baseUrl().toString().replaceAll("/+$", "");
    }

    /** The one protected resource: the MCP endpoint. */
    String resource() {
        return issuer() + "/mcp";
    }

    /** Keeps a checked authorization request until the person decides. */
    UUID begin(OAuthClient client, String redirectUri, String state, String codeChallenge, String scope) {
        Instant now = this.clock.instant();
        UUID id = UUID.randomUUID();
        this.jdbc.sql("DELETE FROM oauth_authorizations WHERE expires_at < ?")
            .param(timestamp(now.minus(Duration.ofDays(1))))
            .update();
        this.jdbc.sql("""
                INSERT INTO oauth_authorizations (id, client_id, client_name, client_checked, redirect_uri, state,
                                                  code_challenge, scope, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """)
            .params(id, client.clientId(), client.name(), client.checked(), redirectUri, state, codeChallenge, scope,
                    timestamp(now.plus(REQUEST_LIFETIME)))
            .update();
        return id;
    }

    /** A request waiting for the person's decision. */
    public Optional<Pending> pending(UUID id) {
        return this.jdbc.sql("""
                SELECT id, client_id, client_name, client_checked, redirect_uri, scope FROM oauth_authorizations
                WHERE id = ? AND account_id IS NULL AND used_at IS NULL AND expires_at > ?
                """)
            .params(id, timestamp(this.clock.instant()))
            .query((rs, row) -> new Pending(rs.getObject("id", UUID.class), rs.getString("client_name"),
                    rs.getBoolean("client_checked"), rs.getString("client_id"),
                    RedirectUris.host(rs.getString("redirect_uri")), List.copyOf(Scopes.parse(rs.getString("scope")))))
            .optional();
    }

    /**
     * The person's decision. @return where to send the browser: back to the
     * client with a code, or with {@code access_denied}; empty if the request is
     * unknown, decided before or too old
     */
    @Transactional
    public Optional<String> decide(UUID id, UUID accountId, boolean allow) {
        Instant now = this.clock.instant();
        record Request(String redirectUri, String state) {
        }
        Optional<Request> request = this.jdbc.sql("""
                SELECT redirect_uri, state FROM oauth_authorizations
                WHERE id = ? AND account_id IS NULL AND used_at IS NULL AND expires_at > ?
                FOR UPDATE
                """)
            .params(id, timestamp(now))
            .query((rs, row) -> new Request(rs.getString("redirect_uri"), rs.getString("state")))
            .optional();
        if (request.isEmpty()) {
            return Optional.empty();
        }
        Map<String, String> answer = new LinkedHashMap<>();
        if (allow) {
            String code = Secrets.create(CODE_PREFIX);
            this.jdbc.sql("UPDATE oauth_authorizations SET account_id = ?, code_hash = ?, expires_at = ? WHERE id = ?")
                .params(accountId, Secrets.hash(code), timestamp(now.plus(CODE_LIFETIME)), id)
                .update();
            answer.put("code", code);
        }
        else {
            this.jdbc.sql("UPDATE oauth_authorizations SET used_at = ? WHERE id = ?").params(timestamp(now), id).update();
            answer.put("error", "access_denied");
        }
        if (request.get().state() != null) {
            answer.put("state", request.get().state());
        }
        answer.put("iss", issuer());
        return Optional.of(withQuery(request.get().redirectUri(), answer));
    }

    /** Where an authorization error goes, once client and redirect address are known to be right. */
    String errorRedirect(String redirectUri, String error, String description, String state) {
        Map<String, String> answer = new LinkedHashMap<>();
        answer.put("error", error);
        answer.put("error_description", description);
        if (state != null) {
            answer.put("state", state);
        }
        answer.put("iss", issuer());
        return withQuery(redirectUri, answer);
    }

    /** Exchanges a code for tokens. A code that comes a second time ends what the first brought. */
    @Transactional(noRollbackFor = OAuthError.class)
    Tokens exchange(String clientId, String code, String redirectUri, String verifier) {
        if (code == null || verifier == null || clientId == null) {
            throw new OAuthError("invalid_request", "code, code_verifier and client_id are required.");
        }
        Instant now = this.clock.instant();
        record Code(UUID id, String clientId, String clientName, boolean checked, String redirectUri,
                String challenge, String scope, UUID accountId, UUID grantId, Instant expiresAt, Instant usedAt) {
        }
        Code found = this.jdbc.sql("""
                SELECT id, client_id, client_name, client_checked, redirect_uri, code_challenge, scope, account_id,
                       grant_id, expires_at, used_at
                FROM oauth_authorizations WHERE code_hash = ? FOR UPDATE
                """)
            .param(Secrets.hash(code))
            .query((rs, row) -> new Code(rs.getObject("id", UUID.class), rs.getString("client_id"),
                    rs.getString("client_name"), rs.getBoolean("client_checked"), rs.getString("redirect_uri"),
                    rs.getString("code_challenge"), rs.getString("scope"), rs.getObject("account_id", UUID.class),
                    rs.getObject("grant_id", UUID.class), instant(rs.getTimestamp("expires_at")),
                    instant(rs.getTimestamp("used_at"))))
            .optional()
            .orElseThrow(() -> new OAuthError("invalid_grant", "The code is not valid."));
        if (found.usedAt() != null) {
            if (found.grantId() != null) {
                revokeGrant(found.grantId());
            }
            throw new OAuthError("invalid_grant", "The code was used before.");
        }
        this.jdbc.sql("UPDATE oauth_authorizations SET used_at = ? WHERE id = ?").params(timestamp(now), found.id())
            .update();
        if (!found.expiresAt().isAfter(now) || !found.clientId().equals(clientId)
                || (redirectUri != null && !redirectUri.equals(found.redirectUri()))
                || !Secrets.same(Secrets.s256(verifier), found.challenge())) {
            throw new OAuthError("invalid_grant", "The code is not valid for this request.");
        }
        UUID grantId = UUID.randomUUID();
        String refresh = Secrets.create(REFRESH_PREFIX);
        this.jdbc.sql("""
                INSERT INTO oauth_grants (id, account_id, client_id, client_name, client_checked, scope, refresh_hash,
                                          created_at, last_used_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """)
            .params(grantId, found.accountId(), found.clientId(), found.clientName(), found.checked(), found.scope(),
                    Secrets.hash(refresh), timestamp(now), timestamp(now))
            .update();
        this.jdbc.sql("UPDATE oauth_authorizations SET grant_id = ? WHERE id = ?").params(grantId, found.id()).update();
        String access = this.tokens.issueAccess(found.accountId(), grantId, found.scope());
        return new Tokens(access, AccessTokens.ACCESS_LIFETIME.toSeconds(), refresh, found.scope());
    }

    /**
     * Swaps a refresh token for new tokens. A refresh token that was swapped
     * before means that two parties hold it: the connection ends.
     */
    @Transactional(noRollbackFor = OAuthError.class)
    Tokens refresh(String clientId, String refreshToken, String scope) {
        if (refreshToken == null || clientId == null) {
            throw new OAuthError("invalid_request", "refresh_token and client_id are required.");
        }
        Instant now = this.clock.instant();
        byte[] hash = Secrets.hash(refreshToken);
        record Grant(UUID id, UUID accountId, String clientId, String scope, Instant lastUsedAt) {
        }
        Optional<Grant> grant = this.jdbc.sql("""
                SELECT g.id, g.account_id, g.client_id, g.scope, g.last_used_at FROM oauth_grants g
                JOIN accounts a ON a.id = g.account_id
                WHERE g.refresh_hash = ? AND g.revoked_at IS NULL AND a.disabled_at IS NULL
                FOR UPDATE OF g
                """)
            .param(hash)
            .query((rs, row) -> new Grant(rs.getObject("id", UUID.class), rs.getObject("account_id", UUID.class),
                    rs.getString("client_id"), rs.getString("scope"), instant(rs.getTimestamp("last_used_at"))))
            .optional();
        if (grant.isEmpty()) {
            this.jdbc.sql("SELECT id FROM oauth_grants WHERE previous_refresh_hash = ? AND revoked_at IS NULL")
                .param(hash)
                .query(UUID.class)
                .list()
                .forEach(this::revokeGrant);
            throw new OAuthError("invalid_grant", "The refresh token is not valid.");
        }
        Grant found = grant.get();
        if (!found.clientId().equals(clientId)) {
            throw new OAuthError("invalid_grant", "The refresh token belongs to another client.");
        }
        if (found.lastUsedAt().plus(GRANT_IDLE).isBefore(now)) {
            revokeGrant(found.id());
            throw new OAuthError("invalid_grant", "The connection has ended.");
        }
        String granted = found.scope();
        if (scope != null && !scope.isBlank()) {
            if (!Scopes.parse(found.scope()).containsAll(Scopes.parse(scope))) {
                throw new OAuthError("invalid_scope", "A refresh cannot add scopes.");
            }
            granted = Scopes.requested(scope);
        }
        String refresh = Secrets.create(REFRESH_PREFIX);
        this.jdbc.sql("""
                UPDATE oauth_grants SET previous_refresh_hash = refresh_hash, refresh_hash = ?, last_used_at = ?
                WHERE id = ?
                """).params(Secrets.hash(refresh), timestamp(now), found.id()).update();
        String access = this.tokens.issueAccess(found.accountId(), found.id(), granted);
        return new Tokens(access, AccessTokens.ACCESS_LIFETIME.toSeconds(), refresh, granted);
    }

    /** RFC 7009: ends a token; a refresh token ends its whole connection. Unknown tokens are no error. */
    @Transactional
    void revoke(String token) {
        if (token == null) {
            return;
        }
        if (token.startsWith(REFRESH_PREFIX)) {
            this.jdbc.sql("SELECT id FROM oauth_grants WHERE refresh_hash = ?")
                .param(Secrets.hash(token))
                .query(UUID.class)
                .optional()
                .ifPresent(this::revokeGrant);
            return;
        }
        this.tokens.revoke(token);
    }

    /** The apps connected to the account. */
    public List<Connected> connected(UUID accountId) {
        return this.jdbc.sql("""
                SELECT id, client_name, client_checked, scope, created_at, last_used_at FROM oauth_grants
                WHERE account_id = ? AND revoked_at IS NULL AND last_used_at > ?
                ORDER BY last_used_at DESC, id
                """)
            .params(accountId, timestamp(this.clock.instant().minus(GRANT_IDLE)))
            .query(OAuthFlow::connected)
            .list();
    }

    /** Ends a connection of the account. @return whether there was one */
    @Transactional
    public boolean disconnect(UUID accountId, UUID grantId) {
        boolean found = this.jdbc
            .sql("SELECT 1 FROM oauth_grants WHERE id = ? AND account_id = ? AND revoked_at IS NULL")
            .params(grantId, accountId)
            .query(Integer.class)
            .optional()
            .isPresent();
        if (found) {
            revokeGrant(grantId);
        }
        return found;
    }

    private void revokeGrant(UUID grantId) {
        this.jdbc.sql("UPDATE oauth_grants SET revoked_at = coalesce(revoked_at, ?) WHERE id = ?")
            .params(timestamp(this.clock.instant()), grantId)
            .update();
        this.tokens.revokeOfGrant(grantId);
    }

    private static Connected connected(ResultSet rs, int row) throws SQLException {
        return new Connected(rs.getObject("id", UUID.class), rs.getString("client_name"),
                rs.getBoolean("client_checked"),
                List.copyOf(Scopes.parse(rs.getString("scope")).stream().filter((s) -> !s.equals(Scopes.OFFLINE)).toList()),
                instant(rs.getTimestamp("created_at")), instant(rs.getTimestamp("last_used_at")));
    }

    private static String withQuery(String uri, Map<String, String> params) {
        StringBuilder out = new StringBuilder(uri);
        char separator = uri.contains("?") ? '&' : '?';
        for (Map.Entry<String, String> param : params.entrySet()) {
            out.append(separator)
                .append(param.getKey())
                .append('=')
                .append(URLEncoder.encode(param.getValue(), StandardCharsets.UTF_8));
            separator = '&';
        }
        return out.toString();
    }
}
