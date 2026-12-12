package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;

import app.boardcraft.whiteboard.Playback.State;

import static org.assertj.core.api.Assertions.assertThat;

/** Where a video played for everybody is, on a clock the test moves. */
class PlaybackTests {

    private static final Instant START = Instant.parse("2026-12-12T10:00:00Z");

    private static Instant at(int seconds) {
        return START.plusSeconds(seconds);
    }

    @Test
    void playsOnFromWhereItWasStarted() {
        Playback playback = Playback.paused(Duration.ZERO, START).play(Duration.ofSeconds(10), START);

        assertThat(playback.state()).isEqualTo(State.PLAYING);
        assertThat(playback.position(at(30))).isEqualTo(Duration.ofSeconds(40));
        assertThat(playback.position(START.minusSeconds(5))).isEqualTo(Duration.ofSeconds(10));
    }

    @Test
    void pausesWhereTheSenderWas() {
        Playback paused = Playback.paused(Duration.ZERO, START).play(Duration.ZERO, START)
            .pause(Duration.ofSeconds(29), at(30));

        assertThat(paused.state()).isEqualTo(State.PAUSED);
        assertThat(paused.position(at(300))).isEqualTo(Duration.ofSeconds(29));
    }

    @Test
    void jumpsAndKeepsPlayingOrStandingStill() {
        Playback playing = Playback.paused(Duration.ZERO, START).play(Duration.ZERO, START)
            .seek(Duration.ofSeconds(150), at(5));
        assertThat(playing.state()).isEqualTo(State.PLAYING);
        assertThat(playing.position(at(10))).isEqualTo(Duration.ofSeconds(155));

        Playback paused = Playback.paused(Duration.ZERO, START).seek(Duration.ofSeconds(150), at(5));
        assertThat(paused.state()).isEqualTo(State.PAUSED);
        assertThat(paused.position(at(10))).isEqualTo(Duration.ofSeconds(150));
    }

    @Test
    void positionsStayWithinADay() {
        assertThat(Playback.paused(Duration.ofSeconds(-5), START).position(START)).isZero();
        assertThat(Playback.paused(Duration.ofDays(3), START).position(START)).isEqualTo(Playback.LONGEST);
        assertThat(Playback.paused(Duration.ZERO, START).play(Duration.ofHours(23), START).position(at(7200)))
            .isEqualTo(Playback.LONGEST);
    }
}
