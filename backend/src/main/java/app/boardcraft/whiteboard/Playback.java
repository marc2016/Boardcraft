package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;

/**
 * Where a video played for everybody is, as the server keeps it: the position
 * it had at a moment, and whether it plays on from there. A playing video is
 * at {@code position + (now - since)}. The server does not know how long a
 * video is; a browser shows its end when the position passes it. Every change
 * makes a new playback and leaves this one as it was.
 *
 * @param state playing or paused
 * @param position where it was at {@code since}
 * @param since when it was at {@code position}
 */
public record Playback(State state, Duration position, Instant since) {

    /** Positions are kept within a day. */
    public static final Duration LONGEST = Duration.ofHours(24);

    public enum State {

        PLAYING, PAUSED

    }

    /** A video paused at the start. */
    public static Playback paused(Duration position, Instant now) {
        return new Playback(State.PAUSED, clamp(position), now);
    }

    /** Where it is at this moment. */
    public Duration position(Instant now) {
        if (this.state == State.PAUSED) {
            return this.position;
        }
        Duration played = Duration.between(this.since, now);
        return clamp(this.position.plus(played.isNegative() ? Duration.ZERO : played));
    }

    /** Plays on from this position. */
    public Playback play(Duration at, Instant now) {
        return new Playback(State.PLAYING, clamp(at), now);
    }

    /** Stands still at this position. */
    public Playback pause(Duration at, Instant now) {
        return new Playback(State.PAUSED, clamp(at), now);
    }

    /** Jumps to this position and keeps playing or standing still. */
    public Playback seek(Duration to, Instant now) {
        return new Playback(this.state, clamp(to), now);
    }

    private static Duration clamp(Duration position) {
        if (position.isNegative()) {
            return Duration.ZERO;
        }
        return position.compareTo(LONGEST) > 0 ? LONGEST : position;
    }
}
