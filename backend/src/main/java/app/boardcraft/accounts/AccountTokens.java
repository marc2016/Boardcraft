package app.boardcraft.accounts;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import static app.boardcraft.accounts.AccountRepository.timestamp;

/**
 * The secrets in password reset and email confirmation links. A link carries a
 * random token; the database holds only its hash, so that reading the database
 * does not yield a usable link.
 */
@Repository
public class AccountTokens {

    public enum Purpose {

        PASSWORD_RESET, EMAIL_CONFIRMATION

    }

    /** What a valid token stood for. */
    public record Redeemed(UUID accountId, String newEmail, boolean sentByEmail) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    private final SecureRandom random = new SecureRandom();

    AccountTokens(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /**
     * Creates a token and returns it. Earlier unused tokens of the same account and
     * purpose stop working.
     */
    String create(UUID accountId, Purpose purpose, Duration validity, String newEmail, boolean sentByEmail) {
        Instant now = this.clock.instant();
        this.jdbc.sql("DELETE FROM account_tokens WHERE account_id = ? AND purpose = ? AND used_at IS NULL")
            .params(accountId, purpose.name())
            .update();
        // Used and expired tokens are of no further use.
        this.jdbc.sql("DELETE FROM account_tokens WHERE expires_at < ?").param(timestamp(now.minus(Duration.ofDays(7)))).update();
        byte[] secret = new byte[32];
        this.random.nextBytes(secret);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
        this.jdbc.sql("""
                INSERT INTO account_tokens (account_id, purpose, token_hash, new_email, sent_by_email,
                                            expires_at, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """)
            .params(accountId, purpose.name(), hash(token), newEmail, sentByEmail, timestamp(now.plus(validity)),
                    timestamp(now))
            .update();
        return token;
    }

    /** Uses a token up. Empty when it is unknown, was used before, or has expired. */
    Optional<Redeemed> redeem(String token, Purpose purpose) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        Instant now = this.clock.instant();
        return this.jdbc.sql("""
                UPDATE account_tokens SET used_at = ?
                WHERE token_hash = ? AND purpose = ? AND used_at IS NULL AND expires_at > ?
                RETURNING account_id, new_email, sent_by_email
                """)
            .params(timestamp(now), hash(token), purpose.name(), timestamp(now))
            .query((rs, row) -> new Redeemed(rs.getObject("account_id", UUID.class), rs.getString("new_email"),
                    rs.getBoolean("sent_by_email")))
            .optional();
    }

    private static byte[] hash(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        }
        catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
