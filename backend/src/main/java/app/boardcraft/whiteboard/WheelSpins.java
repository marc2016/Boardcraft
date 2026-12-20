package app.boardcraft.whiteboard;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Spins of wheels of fortune (#388). Only the server picks: a spin takes an
 * entry that is not taken out at random and writes when it was, how many
 * whole turns the wheel makes and where in the winner's slice it stops, so
 * that every browser shows the same spin. With {@code once}, the winner is
 * taken out. As {@code wheelSpin.ts} in the frontend.
 */
final class WheelSpins {

    /** How long a spin turns, in milliseconds: no new spin before. */
    static final long SPIN_MILLIS = 5000;

    static final int FEWEST_TURNS = 4;

    static final int MOST_TURNS = 6;

    static final double LOWEST_OFFSET = 0.15;

    static final double HIGHEST_OFFSET = 0.85;

    private WheelSpins() {
    }

    /**
     * The checked data of a wheel after {@code op} ({@code {"op":"spin"}} or
     * {@code {"op":"reset"}}), or null when nothing changes: a spin while the
     * last one turns, or without entries left, or a start over of a wheel that
     * was never spun.
     */
    static ObjectNode apply(JsonNode stored, JsonNode op, long now, Random random) {
        String kind = op == null ? null : op.path("op").asString(null);
        if ("reset".equals(kind)) {
            if (!stored.has("spin") && !stored.has("out")) {
                return null;
            }
            ObjectNode data = (ObjectNode) stored.deepCopy();
            data.remove("spin");
            data.remove("out");
            return data;
        }
        if (!"spin".equals(kind)) {
            throw new Refused("invalid_wheel");
        }
        JsonNode last = stored.get("spin");
        if (last != null && now - last.path("at").asLong(0) < SPIN_MILLIS) {
            return null;
        }
        boolean once = stored.path("once").asBoolean(false);
        Set<String> out = new HashSet<>();
        if (once) {
            stored.path("out").forEach((id) -> out.add(id.asString()));
        }
        List<String> candidates = new ArrayList<>();
        stored.path("entries").forEach((entry) -> {
            String id = entry.path("id").asString();
            if (!out.contains(id)) {
                candidates.add(id);
            }
        });
        if (candidates.isEmpty()) {
            return null;
        }
        String winner = candidates.get(random.nextInt(candidates.size()));
        ObjectNode data = (ObjectNode) stored.deepCopy();
        data.putObject("spin")
            .put("winner", winner)
            .put("at", now)
            .put("turns", FEWEST_TURNS + random.nextInt(MOST_TURNS - FEWEST_TURNS + 1))
            .put("offset", Math.round((LOWEST_OFFSET + random.nextDouble() * (HIGHEST_OFFSET - LOWEST_OFFSET)) * 1000)
                    / 1000.0);
        if (once) {
            ArrayNode ids = data.putArray("out");
            out.forEach(ids::add);
            ids.add(winner);
        }
        return data;
    }
}
