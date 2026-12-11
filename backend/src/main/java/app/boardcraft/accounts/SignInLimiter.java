package app.boardcraft.accounts;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.OptionalLong;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import static app.boardcraft.accounts.AccountRepository.timestamp;

/**
 * Limits failed password sign-ins per email address and per client address
 * within a sliding window, so that passwords cannot be guessed at speed.
 */
@Component
public class SignInLimiter {

    static final Duration WINDOW = Duration.ofMinutes(15);

    static final int MAX_FAILURES_PER_EMAIL = 5;

    static final int MAX_FAILURES_PER_CLIENT = 20;

    private final JdbcClient jdbc;

    private final Clock clock;

    SignInLimiter(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** The seconds to wait before the next attempt is allowed; empty when one is allowed now. */
    OptionalLong blockedFor(String email, String clientAddress) {
        long wait = Math.max(secondsUntilAllowed(emailSubject(email), MAX_FAILURES_PER_EMAIL),
                secondsUntilAllowed(clientSubject(clientAddress), MAX_FAILURES_PER_CLIENT));
        return wait > 0 ? OptionalLong.of(wait) : OptionalLong.empty();
    }

    void recordFailure(String email, String clientAddress) {
        Instant now = this.clock.instant();
        Timestamp at = timestamp(now);
        this.jdbc.sql("INSERT INTO sign_in_failures (subject, occurred_at) VALUES (?, ?), (?, ?)")
            .params(emailSubject(email), at, clientSubject(clientAddress), at)
            .update();
        this.jdbc.sql("DELETE FROM sign_in_failures WHERE occurred_at < ?")
            .param(timestamp(now.minus(Duration.ofDays(1))))
            .update();
    }

    void recordSuccess(String email) {
        this.jdbc.sql("DELETE FROM sign_in_failures WHERE subject = ?").param(emailSubject(email)).update();
    }

    private long secondsUntilAllowed(String subject, int limit) {
        Instant now = this.clock.instant();
        List<Instant> failures = this.jdbc
            .sql("SELECT occurred_at FROM sign_in_failures WHERE subject = ? AND occurred_at > ? ORDER BY occurred_at DESC LIMIT ?")
            .params(subject, timestamp(now.minus(WINDOW)), limit)
            .query((rs, row) -> rs.getTimestamp(1).toInstant())
            .list();
        if (failures.size() < limit) {
            return 0;
        }
        // Allowed again once the oldest of the counted failures leaves the window.
        Instant allowedAt = failures.getLast().plus(WINDOW);
        return Math.max(1, Duration.between(now, allowedAt).toSeconds() + 1);
    }

    private static String emailSubject(String email) {
        return "email:" + email.strip().toLowerCase(Locale.ROOT);
    }

    private static String clientSubject(String clientAddress) {
        return "client:" + clientAddress;
    }
}
