package app.boardcraft.whiteboard;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

/**
 * The votes of polls (#386). Each person has one vote per poll, found by a
 * key derived like the key of a slider on a mood meter (see
 * {@link MoodVotes}): only the person's own browsers can tell it, and the
 * server computes it itself for every change.
 */
final class PollVotes {

    private PollVotes() {
    }

    /** The ids of the answers of a poll. */
    static Set<String> optionIds(JsonNode data) {
        Set<String> ids = new HashSet<>();
        for (JsonNode option : data.path("options")) {
            ids.add(option.path("id").asString(""));
        }
        return ids;
    }

    /**
     * A poll's data after one change: {@code set} makes the vote with this key
     * the chosen answers (with the name on a named poll), {@code unset} takes
     * it away, {@code clear} takes all away. Null when nothing changes.
     * @throws Refused {@code invalid_poll} for an op that is not one of these or
     * names answers that are not there, {@code closed} for a vote on a closed poll
     */
    static ObjectNode apply(ObjectNode data, JsonNode op, String key, String name) {
        if (op == null || !op.isObject()) {
            throw new Refused("invalid_poll");
        }
        String kind = op.path("op").asString("");
        boolean closed = data.path("closed").asBoolean(false);
        ObjectNode after = data.deepCopy();
        ArrayNode votes = after.putArray("votes");
        JsonNode before = data.path("votes");
        switch (kind) {
            case "set" -> {
                if (closed) {
                    throw new Refused("closed");
                }
                List<String> choices;
                try {
                    choices = ElementCheck.pollChoices(op.get("choices"), optionIds(data),
                            data.path("multi").asBoolean(false), false);
                }
                catch (Refused ex) {
                    throw new Refused("invalid_poll");
                }
                boolean named = data.path("named").asBoolean(false);
                boolean found = false;
                for (JsonNode vote : before) {
                    if (vote.path("key").asString("").equals(key)) {
                        found = true;
                        if (!choices.isEmpty()) {
                            votes.add(vote(key, choices, named ? name : null));
                        }
                    }
                    else {
                        votes.add(vote.deepCopy());
                    }
                }
                if (!found && !choices.isEmpty()) {
                    if (before.size() >= ElementCheck.MAX_MOOD_VOTES) {
                        throw new Refused("too_many_votes");
                    }
                    votes.add(vote(key, choices, named ? name : null));
                }
                return after.equals(data) ? null : after;
            }
            case "unset" -> {
                if (closed) {
                    throw new Refused("closed");
                }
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
            default -> throw new Refused("invalid_poll");
        }
    }

    /**
     * The stored votes of a poll, as they fit the poll as it is sent now: choices
     * of answers that are gone are dropped, a vote left without any too, and a
     * poll for one answer keeps the first choice.
     */
    static ArrayNode fitting(JsonNode data, JsonNode stored) {
        Set<String> ids = optionIds(data);
        boolean multi = data.path("multi").asBoolean(false);
        ArrayNode votes = JsonNodeFactory.instance.arrayNode();
        for (JsonNode vote : stored) {
            List<String> choices = ElementCheck.pollChoices(vote.path("choices"), ids, multi, true);
            if (choices.isEmpty()) {
                continue;
            }
            ObjectNode copy = (ObjectNode) vote.deepCopy();
            ArrayNode chosen = copy.putArray("choices");
            choices.forEach(chosen::add);
            votes.add(copy);
        }
        return votes;
    }

    private static ObjectNode vote(String key, List<String> choices, String name) {
        ObjectNode vote = JsonNodeFactory.instance.objectNode().put("key", key);
        ArrayNode chosen = vote.putArray("choices");
        choices.forEach(chosen::add);
        if (name != null && !name.isBlank()) {
            String line = name.replaceAll("[\\r\\n]+", " ").strip();
            vote.put("name", line.length() > ElementCheck.MAX_DOT_NAME ? line.substring(0, ElementCheck.MAX_DOT_NAME)
                    : line);
        }
        return vote;
    }
}
