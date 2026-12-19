package app.boardcraft.assistant;

import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.Collection;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

/**
 * The server's word that the assistant wanted to delete exactly these elements
 * of this board for this person. Only with it does a tap on "Delete" delete
 * them, so that nobody can use the confirmation to delete something else. The
 * server keeps nothing: the token carries its end and a signature.
 */
@Component
class DeleteTokens {

    static final Duration VALID = Duration.ofMinutes(10);

    private final SecretBox box;

    private final Clock clock;

    DeleteTokens(SecretBox box, Clock clock) {
        this.box = box;
        this.clock = clock;
    }

    String token(UUID boardId, UUID accountId, Collection<UUID> ids) {
        long end = this.clock.instant().plus(VALID).getEpochSecond();
        return end + "." + signature(boardId, accountId, ids, end);
    }

    boolean valid(String token, UUID boardId, UUID accountId, Collection<UUID> ids) {
        if (token == null) {
            return false;
        }
        int dot = token.indexOf('.');
        if (dot <= 0) {
            return false;
        }
        long end;
        try {
            end = Long.parseLong(token.substring(0, dot));
        }
        catch (NumberFormatException ex) {
            return false;
        }
        if (end < this.clock.instant().getEpochSecond()) {
            return false;
        }
        return MessageDigest.isEqual(token.substring(dot + 1).getBytes(),
                signature(boardId, accountId, ids, end).getBytes());
    }

    private String signature(UUID boardId, UUID accountId, Collection<UUID> ids, long end) {
        String text = "delete|" + boardId + "|" + accountId + "|" + end + "|"
                + ids.stream().map(UUID::toString).distinct().sorted().collect(Collectors.joining(","));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(this.box.sign(text));
    }
}
