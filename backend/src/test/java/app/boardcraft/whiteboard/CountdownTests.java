package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;

import app.boardcraft.whiteboard.Countdown.State;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** How a countdown runs, holds and ends, on a clock the test moves. */
class CountdownTests {

    private static final Instant START = Instant.parse("2026-12-12T10:00:00Z");

    private static Instant at(int seconds) {
        return START.plusSeconds(seconds);
    }

    @Test
    void runsFromItsStartToItsEnd() {
        Countdown countdown = Countdown.start(Duration.ofMinutes(5), START);

        assertThat(countdown.state()).isEqualTo(State.RUNNING);
        assertThat(countdown.endsAt()).isEqualTo(at(300));
        assertThat(countdown.remaining(at(60))).isEqualTo(Duration.ofMinutes(4));
        assertThat(countdown.ended(at(299))).isFalse();
        assertThat(countdown.ended(at(300))).isTrue();
        assertThat(countdown.remaining(at(400))).isZero();
    }

    @Test
    void startsOnlyFromFiveSecondsToThreeHours() {
        assertThatThrownBy(() -> Countdown.start(Duration.ofSeconds(4), START))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> Countdown.start(Duration.ofHours(3).plusSeconds(1), START))
            .isInstanceOf(IllegalArgumentException.class);
        assertThat(Countdown.start(Duration.ofSeconds(5), START).remaining(START)).hasSeconds(5);
        assertThat(Countdown.start(Duration.ofHours(3), START).remaining(START)).hasHours(3);
    }

    @Test
    void holdsWhilePausedAndRunsOnFromThere() {
        Countdown paused = Countdown.start(Duration.ofMinutes(5), START).pause(at(108));

        assertThat(paused.state()).isEqualTo(State.PAUSED);
        assertThat(paused.endsAt()).isNull();
        assertThat(paused.remaining(at(1000))).isEqualTo(Duration.ofSeconds(192));
        assertThat(paused.ended(at(10_000))).isFalse();
        assertThat(paused.pause(at(200))).isSameAs(paused);

        Countdown resumed = paused.resume(at(168));
        assertThat(resumed.state()).isEqualTo(State.RUNNING);
        assertThat(resumed.endsAt()).isEqualTo(at(168 + 192));
        assertThat(resumed.run()).isEqualTo(paused.run());
        assertThat(resumed.resume(at(200))).isSameAs(resumed);
    }

    @Test
    void anEndedCountdownIsNotPaused() {
        Countdown countdown = Countdown.start(Duration.ofSeconds(30), START);

        assertThat(countdown.pause(at(31))).isSameAs(countdown);
    }

    @Test
    void addingTimeLengthensWhatIsLeft() {
        Countdown countdown = Countdown.start(Duration.ofMinutes(1), START);

        Countdown running = countdown.add(Duration.ofMinutes(1), at(20));
        assertThat(running.remaining(at(20))).isEqualTo(Duration.ofSeconds(100));
        assertThat(running.duration()).isEqualTo(Duration.ofMinutes(2));

        Countdown paused = countdown.pause(at(20)).add(Duration.ofMinutes(1), at(30));
        assertThat(paused.state()).isEqualTo(State.PAUSED);
        assertThat(paused.remaining(at(500))).isEqualTo(Duration.ofSeconds(100));
    }

    @Test
    void addingTimeToAnEndedCountdownMakesItRunAgain() {
        Countdown countdown = Countdown.start(Duration.ofMinutes(1), START);

        Countdown again = countdown.add(Duration.ofMinutes(1), at(600));

        assertThat(again.run()).isEqualTo(countdown.run());
        assertThat(again.ended(at(600))).isFalse();
        assertThat(again.endsAt()).isEqualTo(at(660));
    }

    @Test
    void neverHasMoreThanThreeHoursLeft() {
        Countdown countdown = Countdown.start(Duration.ofHours(3).minusSeconds(30), START);

        assertThatThrownBy(() -> countdown.add(Duration.ofMinutes(1), START))
            .isInstanceOf(IllegalArgumentException.class);
        assertThat(countdown.add(Duration.ofMinutes(1), at(30)).remaining(at(30))).isEqualTo(Duration.ofHours(3));
    }
}
