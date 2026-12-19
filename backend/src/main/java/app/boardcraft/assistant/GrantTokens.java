package app.boardcraft.assistant;

import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Component;

/**
 * The person's yes to another board. From the panel of one board the
 * assistant reads or adds to another board only with a grant: a token the
 * server hands to the person's browser with the question, and that the browser
 * sends back with the next requests once the person tapped Allow. The model
 * never sees it, so text on a board cannot allow anything. The server keeps
 * nothing: the token carries the board, what is allowed, its end and a
 * signature for this person and the board the panel is on.
 */
@Component
class GrantTokens {

    static final Duration VALID = Duration.ofMinutes(60);

    /**
     * @param board the other board
     * @param write whether elements may be copied to it; reading is always included
     */
    record Grant(UUID board, boolean write) {
    }

    private final SecretBox box;

    private final Clock clock;

    GrantTokens(SecretBox box, Clock clock) {
        this.box = box;
        this.clock = clock;
    }

    String token(UUID accountId, UUID openBoard, UUID granted, boolean write) {
        long end = this.clock.instant().plus(VALID).getEpochSecond();
        return end + "." + granted + "." + (write ? "w" : "r") + "." + signature(accountId, openBoard, granted, write, end);
    }

    /** What a token allows this person from this board, if it is theirs, unchanged and not over. */
    Optional<Grant> read(String token, UUID accountId, UUID openBoard) {
        String[] parts = token != null ? token.split("\\.") : new String[0];
        if (parts.length != 4 || !(parts[2].equals("w") || parts[2].equals("r"))) {
            return Optional.empty();
        }
        long end;
        UUID granted;
        try {
            end = Long.parseLong(parts[0]);
            granted = UUID.fromString(parts[1]);
        }
        catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
        boolean write = parts[2].equals("w");
        if (end < this.clock.instant().getEpochSecond() || !MessageDigest.isEqual(parts[3].getBytes(),
                signature(accountId, openBoard, granted, write, end).getBytes())) {
            return Optional.empty();
        }
        return Optional.of(new Grant(granted, write));
    }

    private String signature(UUID accountId, UUID openBoard, UUID granted, boolean write, long end) {
        String text = "grant|" + accountId + "|" + openBoard + "|" + granted + "|" + (write ? "w" : "r") + "|" + end;
        return Base64.getUrlEncoder().withoutPadding().encodeToString(this.box.sign(text));
    }
}
