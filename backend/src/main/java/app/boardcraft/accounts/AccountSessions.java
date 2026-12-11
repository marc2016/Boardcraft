package app.boardcraft.accounts;

import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Ends the sessions of an account. Sessions are rows of Spring Session's table,
 * which records the account's ID as the principal name.
 */
@Component
public class AccountSessions {

    private final JdbcClient jdbc;

    AccountSessions(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void endAll(UUID accountId) {
        this.jdbc.sql("DELETE FROM spring_session WHERE principal_name = ?").param(accountId.toString()).update();
    }

    /** Ends every session of the account except the one that is making the request. */
    public void endOthers(UUID accountId, String currentSessionId) {
        this.jdbc.sql("DELETE FROM spring_session WHERE principal_name = ? AND session_id <> ?")
            .params(accountId.toString(), currentSessionId)
            .update();
    }
}
