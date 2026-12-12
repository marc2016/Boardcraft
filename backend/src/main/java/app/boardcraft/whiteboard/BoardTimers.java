package app.boardcraft.whiteboard;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import app.boardcraft.whiteboard.Countdown.State;

/** The countdown of each board, as it is stored: at most one per board. */
@Repository
public class BoardTimers {

    /** How long an ended timer stays before it is forgotten. */
    public static final Duration KEPT_AFTER_END = Duration.ofHours(1);

    /**
     * A board's timer and who started it.
     * @param startedBy the account, or null when it is gone
     * @param startedByName the name of that account, or an empty string
     */
    public record BoardTimer(Countdown countdown, UUID startedBy, String startedByName) {

        BoardTimer with(Countdown countdown) {
            return new BoardTimer(countdown, this.startedBy, this.startedByName);
        }

        /** Whether it ended so long ago that it is to be forgotten. */
        boolean forgotten(Instant now) {
            return this.countdown.ended(now) && !this.countdown.endsAt().plus(KEPT_AFTER_END).isAfter(now);
        }
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    BoardTimers(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public Optional<BoardTimer> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT t.run_id, t.state, t.duration_ms, t.ends_at, t.remaining_ms, t.started_by, a.display_name
                FROM board_timers t LEFT JOIN accounts a ON a.id = t.started_by
                WHERE t.board_id = ?
                """).param(boardId).query(BoardTimers::row).optional();
    }

    /** Stores the board's timer in place of the one it had. */
    public void save(UUID boardId, BoardTimer timer) {
        Countdown countdown = timer.countdown();
        this.jdbc.sql("""
                INSERT INTO board_timers (board_id, run_id, state, duration_ms, ends_at, remaining_ms, started_by, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (board_id) DO UPDATE SET run_id = excluded.run_id, state = excluded.state,
                    duration_ms = excluded.duration_ms, ends_at = excluded.ends_at,
                    remaining_ms = excluded.remaining_ms, started_by = excluded.started_by,
                    updated_at = excluded.updated_at
                """)
            .params(boardId, countdown.run(), countdown.state() == State.RUNNING ? "running" : "paused",
                    countdown.duration().toMillis(),
                    countdown.endsAt() != null ? Timestamp.from(countdown.endsAt()) : null,
                    countdown.remaining() != null ? countdown.remaining().toMillis() : null, timer.startedBy(),
                    Timestamp.from(this.clock.instant()))
            .update();
    }

    public void delete(UUID boardId) {
        this.jdbc.sql("DELETE FROM board_timers WHERE board_id = ?").param(boardId).update();
    }

    /** Deletes the timers that ended more than an hour ago. @return how many */
    public int purge() {
        return this.jdbc.sql("DELETE FROM board_timers WHERE state = 'running' AND ends_at <= ?")
            .param(Timestamp.from(this.clock.instant().minus(KEPT_AFTER_END)))
            .update();
    }

    private static BoardTimer row(ResultSet rs, int row) throws SQLException {
        boolean running = "running".equals(rs.getString("state"));
        Timestamp endsAt = rs.getTimestamp("ends_at");
        long remaining = rs.getLong("remaining_ms");
        Countdown countdown = new Countdown(rs.getObject("run_id", UUID.class), running ? State.RUNNING : State.PAUSED,
                Duration.ofMillis(rs.getLong("duration_ms")), running ? endsAt.toInstant() : null,
                running ? null : Duration.ofMillis(remaining));
        String name = rs.getString("display_name");
        return new BoardTimer(countdown, rs.getObject("started_by", UUID.class), name != null ? name : "");
    }
}
