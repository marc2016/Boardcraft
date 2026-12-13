package app.boardcraft.mcp;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.accounts.SessionsEnded;

import static app.boardcraft.mcp.Secrets.instant;
import static app.boardcraft.mcp.Secrets.timestamp;

/**
 * Bearer tokens for the MCP server: personal ones a person makes in the
 * settings, and access tokens of OAuth grants. Only hashes are stored.
 */
@Repository
public class AccessTokens {

    /** Prefix of personal access tokens, so that secret scanners recognise them. */
    static final String PERSONAL_PREFIX = "bct_";

    /** Prefix of OAuth access tokens. */
    static final String ACCESS_PREFIX = "bca_";

    /** How long an OAuth access token is valid. */
    static final Duration ACCESS_LIFETIME = Duration.ofHours(1);

    /** The most personal tokens an account has that still work. */
    public static final int MOST_PERSONAL = 20;

    /** Last use is written at most this often per token. */
    private static final Duration TOUCH_EVERY = Duration.ofMinutes(1);

    /** A personal token as the settings list it. */
    public record Personal(UUID id, String name, String scope, Instant createdAt, Instant expiresAt,
            Instant lastUsedAt) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    private final ConcurrentHashMap<UUID, Instant> touched = new ConcurrentHashMap<>();

    AccessTokens(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Creates a personal token and returns it; it is not shown again. */
    @Transactional
    public Optional<String> createPersonal(UUID accountId, String name, String scope, Duration validity) {
        Instant now = this.clock.instant();
        // Serialises creations of one account, so that the limit holds.
        this.jdbc.sql("SELECT id FROM accounts WHERE id = ? FOR UPDATE").param(accountId).query(UUID.class).list();
        int live = this.jdbc.sql("""
                SELECT count(*) FROM access_tokens
                WHERE account_id = ? AND grant_id IS NULL AND revoked_at IS NULL
                    AND (expires_at IS NULL OR expires_at > ?)
                """).params(accountId, timestamp(now)).query(Integer.class).single();
        if (live >= MOST_PERSONAL) {
            return Optional.empty();
        }
        String token = Secrets.create(PERSONAL_PREFIX);
        insert(accountId, null, name, scope, token, now, validity != null ? now.plus(validity) : null);
        return Optional.of(token);
    }

    /** Issues an access token of a grant. */
    String issueAccess(UUID accountId, UUID grantId, String scope) {
        Instant now = this.clock.instant();
        String token = Secrets.create(ACCESS_PREFIX);
        insert(accountId, grantId, null, scope, token, now, now.plus(ACCESS_LIFETIME));
        // Access tokens that ran out are of no further use.
        this.jdbc.sql("DELETE FROM access_tokens WHERE grant_id IS NOT NULL AND expires_at < ?")
            .param(timestamp(now.minus(Duration.ofDays(1))))
            .update();
        return token;
    }

    private void insert(UUID accountId, UUID grantId, String name, String scope, String token, Instant now,
            Instant expires) {
        this.jdbc.sql("""
                INSERT INTO access_tokens (id, account_id, grant_id, name, scope, token_hash, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """)
            .params(UUID.randomUUID(), accountId, grantId, name, scope, Secrets.hash(token), timestamp(now),
                    timestamp(expires))
            .update();
    }

    /** The personal tokens of an account that were not revoked, the newest first. */
    public List<Personal> personal(UUID accountId) {
        return this.jdbc.sql("""
                SELECT id, name, scope, created_at, expires_at, last_used_at FROM access_tokens
                WHERE account_id = ? AND grant_id IS NULL AND revoked_at IS NULL
                ORDER BY created_at DESC, id
                """).param(accountId).query(AccessTokens::personal).list();
    }

    /** Revokes a personal token of the account. @return whether there was one */
    public boolean revokePersonal(UUID accountId, UUID tokenId) {
        return this.jdbc.sql("""
                UPDATE access_tokens SET revoked_at = ?
                WHERE id = ? AND account_id = ? AND grant_id IS NULL AND revoked_at IS NULL
                """).params(timestamp(this.clock.instant()), tokenId, accountId).update() > 0;
    }

    /** Revokes the access tokens of a grant. */
    void revokeOfGrant(UUID grantId) {
        this.jdbc.sql("UPDATE access_tokens SET revoked_at = ? WHERE grant_id = ? AND revoked_at IS NULL")
            .params(timestamp(this.clock.instant()), grantId)
            .update();
    }

    /** Revokes one token, whatever kind, by its value. @return the grant it belonged to, if any */
    Optional<UUID> revoke(String token) {
        return this.jdbc.sql("""
                UPDATE access_tokens SET revoked_at = coalesce(revoked_at, ?) WHERE token_hash = ?
                RETURNING grant_id
                """)
            .params(timestamp(this.clock.instant()), Secrets.hash(token))
            .query((rs, row) -> Optional.ofNullable(rs.getObject("grant_id", UUID.class)))
            .optional()
            .flatMap((grant) -> grant);
    }

    /**
     * Who a token stands for, if it works: known, not revoked, not expired, of an
     * account that is not disabled, and of a grant that was not revoked.
     */
    public Optional<Bearer> authenticate(String token) {
        if (token == null || !(token.startsWith(PERSONAL_PREFIX) || token.startsWith(ACCESS_PREFIX))) {
            return Optional.empty();
        }
        Instant now = this.clock.instant();
        Optional<Bearer> bearer = this.jdbc.sql("""
                SELECT t.id, t.account_id, t.scope FROM access_tokens t
                JOIN accounts a ON a.id = t.account_id
                LEFT JOIN oauth_grants g ON g.id = t.grant_id
                WHERE t.token_hash = ? AND t.revoked_at IS NULL AND (t.expires_at IS NULL OR t.expires_at > ?)
                    AND a.disabled_at IS NULL AND (t.grant_id IS NULL OR g.revoked_at IS NULL)
                """)
            .params(Secrets.hash(token), timestamp(now))
            .query((rs, row) -> new Bearer(rs.getObject("account_id", UUID.class),
                    Scopes.parse(rs.getString("scope")), rs.getObject("id", UUID.class)))
            .optional();
        bearer.ifPresent((found) -> touch(found.tokenId(), now));
        return bearer;
    }

    private void touch(UUID tokenId, Instant now) {
        Instant last = this.touched.get(tokenId);
        if (last != null && last.plus(TOUCH_EVERY).isAfter(now)) {
            return;
        }
        this.touched.put(tokenId, now);
        this.jdbc.sql("UPDATE access_tokens SET last_used_at = ? WHERE id = ?").params(timestamp(now), tokenId).update();
        if (this.touched.size() > 10_000) {
            this.touched.clear();
        }
    }

    /** Everything an assistant holds of the account ends when all its sessions are ended. */
    @EventListener
    @Transactional
    void onSessionsEnded(SessionsEnded event) {
        revokeAll(event.accountId());
    }

    @Transactional
    public void revokeAll(UUID accountId) {
        Instant now = this.clock.instant();
        this.jdbc.sql("UPDATE access_tokens SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL")
            .params(timestamp(now), accountId)
            .update();
        this.jdbc.sql("UPDATE oauth_grants SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL")
            .params(timestamp(now), accountId)
            .update();
    }

    private static Personal personal(ResultSet rs, int row) throws SQLException {
        return new Personal(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("scope"),
                instant(rs.getTimestamp("created_at")), instant(rs.getTimestamp("expires_at")),
                instant(rs.getTimestamp("last_used_at")));
    }
}
