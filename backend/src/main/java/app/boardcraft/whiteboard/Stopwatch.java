package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * A stopwatch as the server keeps it, the counterpart of {@link Countdown} for
 * timer elements that count up. A running stopwatch knows since when it would
 * have run had it never been paused, a paused one how much time has elapsed. It
 * has no end. Every change makes a new stopwatch and leaves this one as it was.
 *
 * @param run new at every start, so that a command meant for an earlier run can be told apart
 * @param state running or paused
 * @param since when a running stopwatch would have started without its pauses; null while paused
 * @param elapsed what a paused stopwatch has counted; null while running
 */
public record Stopwatch(UUID run, State state, Instant since, Duration elapsed) {

    public enum State {

        RUNNING, PAUSED

    }

    /** A new stopwatch that counts from now. */
    public static Stopwatch start(Instant now) {
        return new Stopwatch(UUID.randomUUID(), State.RUNNING, now, null);
    }

    /** What it has counted by this moment, never less than nothing. */
    public Duration elapsed(Instant now) {
        if (this.state == State.PAUSED) {
            return this.elapsed;
        }
        Duration counted = Duration.between(this.since, now);
        return counted.isNegative() ? Duration.ZERO : counted;
    }

    /** Holds what it has counted. A paused stopwatch stays as it is. */
    public Stopwatch pause(Instant now) {
        if (this.state == State.PAUSED) {
            return this;
        }
        return new Stopwatch(this.run, State.PAUSED, null, elapsed(now));
    }

    /** Counts on from what it held. A running stopwatch stays as it is. */
    public Stopwatch resume(Instant now) {
        if (this.state == State.RUNNING) {
            return this;
        }
        return new Stopwatch(this.run, State.RUNNING, now.minus(this.elapsed), null);
    }
}
