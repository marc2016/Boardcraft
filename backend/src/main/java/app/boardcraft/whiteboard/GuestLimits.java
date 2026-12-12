package app.boardcraft.whiteboard;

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
 * How many notes guests sent in the last minute, by device and by network
 * address. Kept in the memory of this process: with several server instances
 * each counts on its own.
 */
@Component
public class GuestLimits {

    static final Duration WINDOW = Duration.ofMinutes(1);

    /** The most notes from one device in a minute. */
    static final int PER_DEVICE = 10;

    /** The most notes from one network address in a minute. */
    static final int PER_ADDRESS = 30;

    private final Map<String, Deque<Instant>> devices = new ConcurrentHashMap<>();

    private final Map<String, Deque<Instant>> addresses = new ConcurrentHashMap<>();

    private final Clock clock;

    GuestLimits(Clock clock) {
        this.clock = clock;
    }

    /**
     * Counts a note from this device and address, if neither has reached its limit.
     * @return the seconds to wait before the next note, or 0 if this one was counted
     */
    public long take(String device, String address) {
        Instant now = this.clock.instant();
        Deque<Instant> byDevice = this.devices.computeIfAbsent(device, (key) -> new ArrayDeque<>());
        Deque<Instant> byAddress = this.addresses.computeIfAbsent(address, (key) -> new ArrayDeque<>());
        synchronized (this) {
            long wait = Math.max(wait(byDevice, PER_DEVICE, now), wait(byAddress, PER_ADDRESS, now));
            if (wait > 0) {
                return wait;
            }
            byDevice.addLast(now);
            byAddress.addLast(now);
            return 0;
        }
    }

    private static long wait(Deque<Instant> sent, int most, Instant now) {
        Instant since = now.minus(WINDOW);
        while (!sent.isEmpty() && !sent.peekFirst().isAfter(since)) {
            sent.pollFirst();
        }
        if (sent.size() < most) {
            return 0;
        }
        return Math.max(1, Duration.between(now, sent.peekFirst().plus(WINDOW)).toSeconds() + 1);
    }

    /** Forgets everything counted so far. */
    public synchronized void clear() {
        this.devices.clear();
        this.addresses.clear();
    }

    /** Forgets devices and addresses that sent nothing for a minute. */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.MINUTES)
    public void sweep() {
        Instant since = this.clock.instant().minus(WINDOW);
        synchronized (this) {
            this.devices.values().removeIf((sent) -> sent.isEmpty() || !sent.peekLast().isAfter(since));
            this.addresses.values().removeIf((sent) -> sent.isEmpty() || !sent.peekLast().isAfter(since));
        }
    }
}
