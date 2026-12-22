package app.boardcraft.mcp;

import java.time.Clock;
import java.time.Duration;

import org.springframework.stereotype.Component;

/**
 * How many calls a token makes in a minute, counted together for the MCP
 * server and the public API, so that one token cannot double its share by
 * using both.
 */
@Component
public class TokenCalls {

    public static final int PER_MINUTE = 120;

    private final RateWindows windows;

    TokenCalls(Clock clock) {
        this.windows = new RateWindows(clock, Duration.ofMinutes(1), PER_MINUTE);
    }

    /** @return 0 when the call may go ahead, else the seconds to wait */
    public long take(Bearer bearer) {
        return this.windows.take(bearer.tokenId().toString(), 1);
    }
}
