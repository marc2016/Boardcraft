package app.boardcraft.boards;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * How many guests joined through guest links from one network address lately.
 * Kept in the memory of this process: with several server instances each
 * counts on its own.
 */
@Component
public class GuestJoinLimits {

    static final Duration WINDOW = Duration.ofMinutes(10);

    /** The most joins from one network address in the window. */
    static final int PER_ADDRESS = 20;

    private final Map<String, Deque<Instant>> addresses = new ConcurrentHashMap<>();

    private final Clock clock;

    GuestJoinLimits(Clock clock) {
        this.clock = clock;
    }

    /**
     * Counts a join from this address, if it has not reached its limit.
     * @return the seconds to wait before the next join, or 0 if this one was counted
     */
    public synchronized long take(String address) {
        Instant now = this.clock.instant();
        Deque<Instant> joins = this.addresses.computeIfAbsent(address, (key) -> new ArrayDeque<>());
        while (!joins.isEmpty() && !joins.peekFirst().isAfter(now.minus(WINDOW))) {
            joins.removeFirst();
        }
        if (joins.size() >= PER_ADDRESS) {
            return Math.max(1, Duration.between(now, joins.peekFirst().plus(WINDOW)).toSeconds());
        }
        joins.addLast(now);
        return 0;
    }

    /** Forgets everything, for tests. */
    public synchronized void clear() {
        this.addresses.clear();
    }

    @Scheduled(fixedDelay = 10, timeUnit = TimeUnit.MINUTES)
    synchronized void sweep() {
        Instant cutoff = this.clock.instant().minus(WINDOW);
        this.addresses.values().removeIf((joins) -> joins.isEmpty() || !joins.peekLast().isAfter(cutoff));
    }
}
