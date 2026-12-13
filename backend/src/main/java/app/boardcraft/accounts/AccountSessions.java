package app.boardcraft.accounts;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Ends the sessions of an account. Sessions are rows of Spring Session's table,
 * which records the account's ID as the principal name.
 */
@Component
public class AccountSessions {

    private final JdbcClient jdbc;

    private final ApplicationEventPublisher events;

    AccountSessions(JdbcClient jdbc, ApplicationEventPublisher events) {
        this.jdbc = jdbc;
        this.events = events;
    }

    /** Whether the session exists and belongs to the account. */
    public boolean exists(String sessionId, UUID accountId) {
        return this.jdbc
            .sql("SELECT EXISTS (SELECT 1 FROM spring_session WHERE session_id = ? AND principal_name = ?)")
            .params(sessionId, accountId.toString())
            .query(Boolean.class)
            .single();
    }

    /** How many sessions that have not expired each account has; accounts without any are missing. */
    public Map<UUID, Integer> counts() {
        Map<UUID, Integer> counts = new HashMap<>();
        this.jdbc.sql("""
                SELECT principal_name, count(*) FROM spring_session
                WHERE principal_name IS NOT NULL AND expiry_time > ?
                GROUP BY principal_name
                """).param(System.currentTimeMillis()).query((rs) -> {
            try {
                counts.put(UUID.fromString(rs.getString(1)), rs.getInt(2));
            }
            catch (IllegalArgumentException ex) {
                // A principal that is no account id: not counted.
            }
        });
        return counts;
    }

    public void endAll(UUID accountId) {
        this.jdbc.sql("DELETE FROM spring_session WHERE principal_name = ?").param(accountId.toString()).update();
        this.events.publishEvent(new SessionsEnded(accountId));
    }

    /** Ends every session of the account except the one that is making the request. */
    public void endOthers(UUID accountId, String currentSessionId) {
        this.jdbc.sql("DELETE FROM spring_session WHERE principal_name = ? AND session_id <> ?")
            .params(accountId.toString(), currentSessionId)
            .update();
    }
}
