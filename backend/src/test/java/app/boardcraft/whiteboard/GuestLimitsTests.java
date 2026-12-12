package app.boardcraft.whiteboard;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class GuestLimitsTests {

    private Instant now = Instant.parse("2026-12-12T18:00:00Z");

    private final GuestLimits limits = new GuestLimits(new Clock() {

        @Override
        public Instant instant() {
            return GuestLimitsTests.this.now;
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }
    });

    @Test
    void tenNotesAMinuteFromOneDevice() {
        for (int i = 0; i < 10; i++) {
            assertThat(this.limits.take("phone", "10.0.0.1")).isZero();
            this.now = this.now.plusSeconds(1);
        }
        assertThat(this.limits.take("phone", "10.0.0.1")).isEqualTo(51);
        assertThat(this.limits.take("other phone", "10.0.0.1")).isZero();
        this.now = this.now.plus(Duration.ofSeconds(51));
        assertThat(this.limits.take("phone", "10.0.0.1")).isZero();
    }

    @Test
    void thirtyNotesAMinuteFromOneAddress() {
        for (int i = 0; i < 30; i++) {
            assertThat(this.limits.take("phone " + i, "10.0.0.1")).isZero();
        }
        assertThat(this.limits.take("phone 31", "10.0.0.1")).isPositive();
        assertThat(this.limits.take("phone 31", "10.0.0.2")).isZero();
    }

    @Test
    void sweepingForgetsWhoWasQuiet() {
        this.limits.take("phone", "10.0.0.1");
        this.now = this.now.plus(Duration.ofMinutes(2));
        this.limits.sweep();
        for (int i = 0; i < 10; i++) {
            assertThat(this.limits.take("phone", "10.0.0.1")).isZero();
        }
    }
}
