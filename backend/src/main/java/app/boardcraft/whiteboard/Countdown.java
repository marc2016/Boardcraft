package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * A countdown as the server keeps it, without knowing where it belongs: the
 * board timer uses it now, and timer elements can keep the same fields in their
 * data. A running countdown knows when it ends, a paused one what it has left;
 * a running countdown whose end has passed has ended. Every change makes a new
 * countdown and leaves this one as it was.
 *
 * @param run new at every start, so that a command meant for an earlier countdown can be told apart
 * @param state running or paused
 * @param duration the time it was started with, plus the time added since
 * @param endsAt when a running countdown ends; null while paused
 * @param remaining what a paused countdown has left; null while running
 */
public record Countdown(UUID run, State state, Duration duration, Instant endsAt, Duration remaining) {

    /** The shortest time a countdown can be started with. */
    public static final Duration SHORTEST = Duration.ofSeconds(5);

    /** The longest time a countdown can be started with or have left. */
    public static final Duration LONGEST = Duration.ofHours(3);

    public enum State {

        RUNNING, PAUSED

    }

    /** A new countdown that runs from now. @throws IllegalArgumentException when the time is out of range */
    public static Countdown start(Duration duration, Instant now) {
        if (duration.compareTo(SHORTEST) < 0 || duration.compareTo(LONGEST) > 0) {
            throw new IllegalArgumentException("A countdown runs from 5 seconds to 3 hours.");
        }
        return new Countdown(UUID.randomUUID(), State.RUNNING, duration, now.plus(duration), null);
    }

    /** What is left at this moment, never less than nothing. */
    public Duration remaining(Instant now) {
        if (this.state == State.PAUSED) {
            return this.remaining;
        }
        Duration left = Duration.between(now, this.endsAt);
        return left.isNegative() ? Duration.ZERO : left;
    }

    /** Whether the countdown ran out by this moment. A paused countdown has not. */
    public boolean ended(Instant now) {
        return this.state == State.RUNNING && !this.endsAt.isAfter(now);
    }

    /** Holds the time that is left. An ended or paused countdown stays as it is. */
    public Countdown pause(Instant now) {
        if (this.state == State.PAUSED || ended(now)) {
            return this;
        }
        return new Countdown(this.run, State.PAUSED, this.duration, null, remaining(now));
    }

    /** Runs on from the time that was left. A running countdown stays as it is. */
    public Countdown resume(Instant now) {
        if (this.state == State.RUNNING) {
            return this;
        }
        return new Countdown(this.run, State.RUNNING, this.duration, now.plus(this.remaining), null);
    }

    /**
     * Adds time. A paused countdown stays paused; a running or ended one runs
     * with what it had left plus the time added.
     * @throws IllegalArgumentException when more than {@link #LONGEST} would be left
     */
    public Countdown add(Duration more, Instant now) {
        Duration left = remaining(now).plus(more);
        if (more.isNegative() || more.isZero() || left.compareTo(LONGEST) > 0) {
            throw new IllegalArgumentException("A countdown has at most 3 hours left.");
        }
        Duration duration = this.duration.plus(more);
        return this.state == State.PAUSED ? new Countdown(this.run, State.PAUSED, duration, null, left)
                : new Countdown(this.run, State.RUNNING, duration, now.plus(left), null);
    }
}
