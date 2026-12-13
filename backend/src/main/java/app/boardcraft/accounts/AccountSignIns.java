package app.boardcraft.accounts;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * The last sign-ins of every account: when, how and a rough device read from the
 * browser's user agent. No IP address and not the user agent itself.
 */
@Component
public class AccountSignIns {

    /** How many are kept per account. */
    public static final int KEPT = 20;

    /** The ways of signing in. */
    public enum Method {

        PASSWORD, PASSKEY, OIDC, REGISTRATION;

        public String code() {
            return name().toLowerCase(Locale.ROOT);
        }

    }

    public record SignIn(Instant at, String method, String device) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    AccountSignIns(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Records a sign-in and drops those beyond the newest {@link #KEPT} of the account. */
    public void record(UUID accountId, Method method, String userAgent) {
        this.jdbc.sql("INSERT INTO account_sign_ins (account_id, at, method, device) VALUES (?, ?, ?, ?)")
            .params(accountId, Timestamp.from(this.clock.instant()), method.code(), device(userAgent))
            .update();
        this.jdbc.sql("""
                DELETE FROM account_sign_ins WHERE account_id = ? AND id NOT IN (
                    SELECT id FROM account_sign_ins WHERE account_id = ? ORDER BY at DESC, id DESC LIMIT ?)
                """).params(accountId, accountId, KEPT).update();
    }

    /** The recorded sign-ins of an account, newest first. */
    public List<SignIn> recent(UUID accountId) {
        return this.jdbc
            .sql("SELECT at, method, device FROM account_sign_ins WHERE account_id = ? ORDER BY at DESC, id DESC")
            .param(accountId)
            .query((rs, row) -> new SignIn(rs.getTimestamp("at").toInstant(), rs.getString("method"),
                    rs.getString("device")))
            .list();
    }

    /** Browser and system without versions, such as "Firefox on Linux"; parts not recognised are left out. */
    static String device(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) {
            return "";
        }
        String browser = browser(userAgent);
        String system = system(userAgent);
        if (browser == null) {
            return system == null ? "" : system;
        }
        return system == null ? browser : browser + " on " + system;
    }

    private static String browser(String agent) {
        if (agent.contains("Edg/") || agent.contains("EdgA/") || agent.contains("EdgiOS/")) {
            return "Edge";
        }
        if (agent.contains("OPR/")) {
            return "Opera";
        }
        if (agent.contains("Firefox/") || agent.contains("FxiOS/")) {
            return "Firefox";
        }
        if (agent.contains("Chrome/") || agent.contains("CriOS/") || agent.contains("Chromium/")) {
            return "Chrome";
        }
        if (agent.contains("Safari/") && agent.contains("Version/")) {
            return "Safari";
        }
        return null;
    }

    private static String system(String agent) {
        if (agent.contains("iPhone") || agent.contains("iPad") || agent.contains("iPod")) {
            return "iOS";
        }
        if (agent.contains("Android")) {
            return "Android";
        }
        if (agent.contains("Windows")) {
            return "Windows";
        }
        if (agent.contains("Mac OS X") || agent.contains("Macintosh")) {
            return "macOS";
        }
        if (agent.contains("CrOS")) {
            return "ChromeOS";
        }
        if (agent.contains("Linux")) {
            return "Linux";
        }
        return null;
    }

}
