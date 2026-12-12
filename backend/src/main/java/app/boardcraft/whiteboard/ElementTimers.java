package app.boardcraft.whiteboard;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * How the timer elements of each board run, as it is stored. A timer element
 * without a row here was never started or was reset.
 */
@Repository
public class ElementTimers {

    /**
     * The run of one timer element: a countdown or a stopwatch, never both.
     * @param element the id of the timer element
     */
    public record ElementTimer(UUID element, Countdown countdown, Stopwatch stopwatch) {

        public ElementTimer {
            if ((countdown == null) == (stopwatch == null)) {
                throw new IllegalArgumentException("A timer runs as a countdown or as a stopwatch.");
            }
        }

        static ElementTimer of(UUID element, Countdown countdown) {
            return new ElementTimer(element, countdown, null);
        }

        static ElementTimer of(UUID element, Stopwatch stopwatch) {
            return new ElementTimer(element, null, stopwatch);
        }

        public UUID run() {
            return this.countdown != null ? this.countdown.run() : this.stopwatch.run();
        }

        /** Whether it is a countdown that ran out by this moment. A stopwatch never does. */
        public boolean ended(Instant now) {
            return this.countdown != null && this.countdown.ended(now);
        }
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    ElementTimers(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** The timers of a board that run or are paused. */
    public List<ElementTimer> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT element_id, run_id, mode, state, duration_ms, mark_at, held_ms
                FROM element_timers WHERE board_id = ?
                """).param(boardId).query(ElementTimers::row).list();
    }

    /** Stores the run of a timer element in place of the one it had. */
    public void save(UUID boardId, ElementTimer timer) {
        String mode;
        boolean running;
        Long duration;
        Instant mark;
        Duration held;
        if (timer.countdown() != null) {
            Countdown countdown = timer.countdown();
            mode = "countdown";
            running = countdown.state() == Countdown.State.RUNNING;
            duration = countdown.duration().toMillis();
            mark = countdown.endsAt();
            held = countdown.remaining();
        }
        else {
            Stopwatch stopwatch = timer.stopwatch();
            mode = "stopwatch";
            running = stopwatch.state() == Stopwatch.State.RUNNING;
            duration = null;
            mark = stopwatch.since();
            held = stopwatch.elapsed();
        }
        this.jdbc.sql("""
                INSERT INTO element_timers (board_id, element_id, run_id, mode, state, duration_ms, mark_at, held_ms,
                    updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (board_id, element_id) DO UPDATE SET run_id = excluded.run_id, mode = excluded.mode,
                    state = excluded.state, duration_ms = excluded.duration_ms, mark_at = excluded.mark_at,
                    held_ms = excluded.held_ms, updated_at = excluded.updated_at
                """)
            .params(boardId, timer.element(), timer.run(), mode, running ? "running" : "paused", duration,
                    mark != null ? Timestamp.from(mark) : null, held != null ? held.toMillis() : null,
                    Timestamp.from(this.clock.instant()))
            .update();
    }

    /** Forgets how these timer elements ran, so that they show their set time again. */
    public void delete(UUID boardId, Collection<UUID> elements) {
        if (elements.isEmpty()) {
            return;
        }
        this.jdbc.sql("DELETE FROM element_timers WHERE board_id = :board AND element_id IN (:elements)")
            .param("board", boardId)
            .param("elements", elements)
            .update();
    }

    private static ElementTimer row(ResultSet rs, int row) throws SQLException {
        UUID element = rs.getObject("element_id", UUID.class);
        UUID run = rs.getObject("run_id", UUID.class);
        boolean running = "running".equals(rs.getString("state"));
        Timestamp mark = rs.getTimestamp("mark_at");
        Duration held = running ? null : Duration.ofMillis(rs.getLong("held_ms"));
        if ("countdown".equals(rs.getString("mode"))) {
            return ElementTimer.of(element,
                    new Countdown(run, running ? Countdown.State.RUNNING : Countdown.State.PAUSED,
                            Duration.ofMillis(rs.getLong("duration_ms")), running ? mark.toInstant() : null, held));
        }
        return ElementTimer.of(element, new Stopwatch(run, running ? Stopwatch.State.RUNNING : Stopwatch.State.PAUSED,
                running ? mark.toInstant() : null, held));
    }
}
