package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;

import app.boardcraft.whiteboard.Stopwatch.State;

import static org.assertj.core.api.Assertions.assertThat;

/** How a stopwatch counts and holds, on a clock the test moves. */
class StopwatchTests {

    private static final Instant START = Instant.parse("2026-12-12T10:00:00Z");

    private static Instant at(int seconds) {
        return START.plusSeconds(seconds);
    }

    @Test
    void countsFromItsStart() {
        Stopwatch stopwatch = Stopwatch.start(START);

        assertThat(stopwatch.state()).isEqualTo(State.RUNNING);
        assertThat(stopwatch.elapsed(START)).isZero();
        assertThat(stopwatch.elapsed(at(90))).isEqualTo(Duration.ofSeconds(90));
        assertThat(stopwatch.elapsed(START.minusSeconds(1))).isZero();
    }

    @Test
    void holdsWhilePausedAndCountsOnAfterwards() {
        Stopwatch started = Stopwatch.start(START);
        Stopwatch paused = started.pause(at(60));

        assertThat(paused.state()).isEqualTo(State.PAUSED);
        assertThat(paused.run()).isEqualTo(started.run());
        assertThat(paused.since()).isNull();
        assertThat(paused.elapsed(at(600))).isEqualTo(Duration.ofSeconds(60));

        Stopwatch resumed = paused.resume(at(600));
        assertThat(resumed.state()).isEqualTo(State.RUNNING);
        assertThat(resumed.elapsed()).isNull();
        assertThat(resumed.elapsed(at(630))).isEqualTo(Duration.ofSeconds(90));
    }

    @Test
    void pausingAPausedOrResumingARunningStopwatchChangesNothing() {
        Stopwatch running = Stopwatch.start(START);
        Stopwatch paused = running.pause(at(5));

        assertThat(running.resume(at(10))).isSameAs(running);
        assertThat(paused.pause(at(10))).isSameAs(paused);
    }

    @Test
    void everyStartIsANewRun() {
        assertThat(Stopwatch.start(START).run()).isNotEqualTo(Stopwatch.start(START).run());
    }
}
