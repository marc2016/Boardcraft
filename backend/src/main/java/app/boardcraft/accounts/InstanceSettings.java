package app.boardcraft.accounts;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Settings of the instance that an administrator changes while it runs. */
@Repository
public class InstanceSettings {

    private static final String REGISTRATION_OPEN = "registration_open";

    private final JdbcClient jdbc;

    InstanceSettings(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Open unless an administrator closed it. */
    public boolean registrationOpen() {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(REGISTRATION_OPEN)
            .query(String.class)
            .optional()
            .map(Boolean::parseBoolean)
            .orElse(true);
    }

    public void setRegistrationOpen(boolean open) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(REGISTRATION_OPEN, Boolean.toString(open)).update();
    }
}
