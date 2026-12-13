package app.boardcraft.accounts;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * The log of what administrators did: disabling and enabling accounts, granting
 * and revoking the role, reset links, deleting accounts and changing the
 * settings of the instance. Entries keep the names as they were.
 */
@Service
public class AdminLog {

    /** What an administrator can do that is logged; the key is stored. */
    public enum Action {

        DISABLED("disabled"), ENABLED("enabled"), MADE_ADMIN("made_admin"), REMOVED_ADMIN("removed_admin"),
        RESET_LINK("reset_link"), DELETED("deleted"), SETTINGS("settings"), SIGNED_OUT("signed_out"),
        EDITED("edited"), PASSKEY_REMOVED("passkey_removed"), OIDC_DISCONNECTED("oidc_disconnected"),
        CREATED("created");

        private final String key;

        Action(String key) {
            this.key = key;
        }

        public String key() {
            return this.key;
        }
    }

    public record Entry(long id, Instant at, UUID actorId, String actorName, String action, UUID targetId,
            String targetName, Map<String, Object> details) {
    }

    /** The most entries one request returns. */
    public static final int MAX_PAGE = 100;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final JdbcClient jdbc;

    private final AccountRepository accounts;

    private final Clock clock;

    AdminLog(JdbcClient jdbc, AccountRepository accounts, Clock clock) {
        this.jdbc = jdbc;
        this.accounts = accounts;
        this.clock = clock;
    }

    /**
     * Records what an administrator did.
     * @param target the account acted on, or null for the instance
     */
    public void record(UUID actorId, Action action, Account target, Map<String, ?> details) {
        String actorName = this.accounts.findById(actorId).map(AdminLog::nameOf).orElse("Unknown");
        this.jdbc.sql("""
                INSERT INTO admin_log (at, actor_id, actor_name, action, target_id, target_name, details)
                VALUES (?, ?, ?, ?, ?, ?, ?::jsonb)
                """)
            .params(Timestamp.from(this.clock.instant()), actorId, actorName, action.key(),
                    target != null ? target.id() : null, target != null ? nameOf(target) : null,
                    JSON.writeValueAsString(details))
            .update();
    }

    /** Entries older than {@code before} (an id; null for the newest), newest first. */
    public List<Entry> page(Long before, int limit) {
        int size = Math.max(1, Math.min(limit, MAX_PAGE));
        return this.jdbc.sql("""
                SELECT id, at, actor_id, actor_name, action, target_id, target_name, details::text AS details
                FROM admin_log WHERE id < coalesce(?::bigint, 9223372036854775807)
                ORDER BY id DESC LIMIT ?
                """)
            .params(before, size)
            .query((rs, row) -> new Entry(rs.getLong("id"), rs.getTimestamp("at").toInstant(),
                    rs.getObject("actor_id", UUID.class), rs.getString("actor_name"), rs.getString("action"),
                    rs.getObject("target_id", UUID.class), rs.getString("target_name"),
                    JSON.readValue(rs.getString("details"), new TypeReference<Map<String, Object>>() {
                    })))
            .list();
    }

    private static String nameOf(Account account) {
        return account.displayName() + " (" + account.email() + ")";
    }
}
