package app.boardcraft.accounts;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Settings of the instance that an administrator changes while it runs. */
@Repository
public class InstanceSettings {

    private static final String REGISTRATION_OPEN = "registration_open";

    private static final String VIDEOS_ENABLED = "videos_enabled";

    private final JdbcClient jdbc;

    InstanceSettings(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Open unless an administrator closed it. */
    public boolean registrationOpen() {
        return flag(REGISTRATION_OPEN);
    }

    public void setRegistrationOpen(boolean open) {
        setFlag(REGISTRATION_OPEN, open);
    }

    /** Whether videos of YouTube and Vimeo may be put on boards and played: on unless an administrator switched them off. */
    public boolean videosEnabled() {
        return flag(VIDEOS_ENABLED);
    }

    public void setVideosEnabled(boolean enabled) {
        setFlag(VIDEOS_ENABLED, enabled);
    }

    /** A setting that is on unless it was switched off. */
    private boolean flag(String key) {
        return this.jdbc.sql("SELECT value FROM instance_settings WHERE key = ?")
            .param(key)
            .query(String.class)
            .optional()
            .map(Boolean::parseBoolean)
            .orElse(true);
    }

    private void setFlag(String key, boolean on) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES (?, ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).params(key, Boolean.toString(on)).update();
    }
}
