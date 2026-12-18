package app.boardcraft.whiteboard;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * The sliders of mood meters (#323). Each person has one slider per meter,
 * found by a key: the first 32 hex digits of SHA-256 of the person's voter
 * value, a colon and the meter's id. The voter value is HMAC-SHA-256 of the
 * server's secret and the person; only the person's own browsers get it, so a
 * key tells nobody else whose slider it is, and keys on two meters cannot be
 * linked. The server computes the key itself for every change.
 */
final class MoodVotes {

    private MoodVotes() {
    }

    /** The voter value of a person (an account or a guest), as hex. */
    static String voter(byte[] secret, UUID person) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(("voter:" + person).getBytes(StandardCharsets.UTF_8)));
        }
        catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException(ex);
        }
    }

    /** The key of the slider of the person with this voter value on a meter. */
    static String key(String voter, UUID meter) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest((voter + ":" + meter).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 32);
        }
        catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    /**
     * A meter's data after one change: {@code set} puts the slider with this key
     * at a value (with the name on a named meter), {@code unset} takes it away,
     * {@code clear} takes all away. Null when nothing changes.
     * @throws Refused {@code invalid_mood} for an op that is not one of these
     */
    static ObjectNode apply(ObjectNode data, JsonNode op, String key, String name) {
        if (op == null || !op.isObject()) {
            throw new Refused("invalid_mood");
        }
        String kind = op.path("op").asString("");
        ObjectNode after = data.deepCopy();
        ArrayNode votes = after.putArray("votes");
        JsonNode before = data.path("votes");
        switch (kind) {
            case "set" -> {
                int value;
                try {
                    value = ElementCheck.moodValue(op.get("value"));
                }
                catch (Refused ex) {
                    throw new Refused("invalid_mood");
                }
                boolean named = data.path("named").asBoolean(false);
                boolean found = false;
                for (JsonNode vote : before) {
                    if (vote.path("key").asString("").equals(key)) {
                        found = true;
                        votes.add(vote(key, value, named ? name : null));
                    }
                    else {
                        votes.add(vote.deepCopy());
                    }
                }
                if (!found) {
                    if (before.size() >= ElementCheck.MAX_MOOD_VOTES) {
                        throw new Refused("too_many_votes");
                    }
                    votes.add(vote(key, value, named ? name : null));
                }
                return after.equals(data) ? null : after;
            }
            case "unset" -> {
                for (JsonNode vote : before) {
                    if (!vote.path("key").asString("").equals(key)) {
                        votes.add(vote.deepCopy());
                    }
                }
                return votes.size() == before.size() ? null : after;
            }
            case "clear" -> {
                return before.isEmpty() ? null : after;
            }
            default -> throw new Refused("invalid_mood");
        }
    }

    private static ObjectNode vote(String key, int value, String name) {
        ObjectNode vote = tools.jackson.databind.node.JsonNodeFactory.instance.objectNode()
            .put("key", key)
            .put("value", value);
        if (name != null && !name.isBlank()) {
            String line = name.replaceAll("[\\r\\n]+", " ").strip();
            vote.put("name", line.length() > ElementCheck.MAX_DOT_NAME ? line.substring(0, ElementCheck.MAX_DOT_NAME)
                    : line);
        }
        return vote;
    }
}
