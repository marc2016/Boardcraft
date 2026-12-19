package app.boardcraft.mcp;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Counts per key in fixed windows, in memory of this instance. With several
 * instances each counts on its own, which is good enough against a runaway
 * client.
 */
public final class RateWindows {

    private record Window(Instant start, long count) {
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    private final Clock clock;

    private final Duration length;

    private final long limit;

    public RateWindows(Clock clock, Duration length, long limit) {
        this.clock = clock;
        this.length = length;
        this.limit = limit;
    }

    /**
     * Adds to the key's count if it stays within the limit.
     * @return 0 when taken, else the seconds until the window ends
     */
    public long take(String key, long amount) {
        Instant now = this.clock.instant();
        if (this.windows.size() > 50_000) {
            this.windows.entrySet().removeIf((entry) -> !entry.getValue().start().plus(this.length).isAfter(now));
        }
        long[] wait = { 0 };
        this.windows.compute(key, (k, window) -> {
            if (window == null || !window.start().plus(this.length).isAfter(now)) {
                window = new Window(now, 0);
            }
            if (window.count() + amount > this.limit) {
                wait[0] = Math.max(1, Duration.between(now, window.start().plus(this.length)).toSeconds());
                return window;
            }
            return new Window(window.start(), window.count() + amount);
        });
        return wait[0];
    }
}
