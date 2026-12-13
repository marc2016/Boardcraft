package app.boardcraft.whiteboard;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.UUID;

/**
 * The breakout of a board (#270): the rooms people are split into and who is in
 * which. A value: every change makes a new one.
 * @param running whether people were sent to their rooms; before, the facilitator assigns them
 * @param rooms the room elements of the breakout, in order
 * @param members who is in which room, by person (account or guest), in the order they were placed
 * @param timerRun the run of the board timer started with it, or null
 * @param startedBy the account that started it, or null
 * @param createdAt when the first person was assigned
 * @param startedAt when it was started, or null before
 */
public record Breakout(boolean running, List<UUID> rooms, Map<UUID, Member> members, UUID timerRun, UUID startedBy,
        Instant createdAt, Instant startedAt) {

    /** The most rooms a breakout has. */
    public static final int MOST_ROOMS = 12;

    /** The most people a breakout holds. */
    public static final int MOST_MEMBERS = 200;

    /** How long a breakout lasts at most; one that was never ended is forgotten then. */
    public static final Duration LASTS_AT_MOST = Duration.ofHours(12);

    /** The durations a breakout can be started with, in seconds; 0 starts no timer. */
    public static final Set<Integer> SECONDS = Set.of(0, 300, 600, 900, 1200);

    /** A person in a room, with the name they had when they were placed. */
    public record Member(UUID room, String name) {
    }

    public Breakout {
        rooms = List.copyOf(rooms);
        members = Collections.unmodifiableMap(new LinkedHashMap<>(members));
    }

    /** A breakout in which nobody is placed yet. */
    static Breakout empty(Instant now) {
        return new Breakout(false, List.of(), Map.of(), null, null, now, null);
    }

    /** Whether it is so old that it is to be forgotten. */
    boolean forgotten(Instant now) {
        return !this.createdAt.plus(LASTS_AT_MOST).isAfter(now);
    }

    Breakout withRooms(List<UUID> rooms) {
        return new Breakout(this.running, rooms, this.members, this.timerRun, this.startedBy, this.createdAt,
                this.startedAt);
    }

    /** The person placed in a room, or taken out of every room with null. The room joins the rooms if new. */
    Breakout placed(UUID person, String name, UUID room) {
        Map<UUID, Member> members = new LinkedHashMap<>(this.members);
        List<UUID> rooms = new ArrayList<>(this.rooms);
        if (room == null) {
            members.remove(person);
        }
        else {
            members.remove(person);
            members.put(person, new Member(room, name));
            if (!rooms.contains(room)) {
                rooms.add(room);
            }
        }
        return new Breakout(this.running, rooms, members, this.timerRun, this.startedBy, this.createdAt,
                this.startedAt);
    }

    /**
     * Everybody of {@code people} spread over {@code rooms} evenly and at random:
     * the numbers of people in two rooms differ by one at most. Nobody else stays placed.
     * @param people each person with their name, in any order
     */
    Breakout shuffled(List<UUID> rooms, Map<UUID, String> people, Random random) {
        List<UUID> order = new ArrayList<>(people.keySet());
        order.sort(Comparator.naturalOrder());
        Collections.shuffle(order, random);
        // Which rooms get one more is random too, not always the first.
        List<UUID> roomOrder = new ArrayList<>(rooms);
        Collections.shuffle(roomOrder, random);
        Map<UUID, Member> members = new LinkedHashMap<>();
        for (int i = 0; i < order.size(); i++) {
            UUID person = order.get(i);
            members.put(person, new Member(roomOrder.get(i % roomOrder.size()), people.get(person)));
        }
        return new Breakout(this.running, rooms, members, this.timerRun, this.startedBy, this.createdAt,
                this.startedAt);
    }

    Breakout started(UUID by, UUID timerRun, Instant now) {
        return new Breakout(true, this.rooms, this.members, timerRun, by, this.createdAt, now);
    }

    /** Without the rooms that are gone: their people are no longer placed. */
    Breakout without(Collection<UUID> gone) {
        if (gone.stream().noneMatch(this.rooms::contains)) {
            return this;
        }
        Map<UUID, Member> members = new LinkedHashMap<>(this.members);
        members.values().removeIf((member) -> gone.contains(member.room()));
        List<UUID> rooms = new ArrayList<>(this.rooms);
        rooms.removeAll(gone);
        return new Breakout(this.running, rooms, members, this.timerRun, this.startedBy, this.createdAt,
                this.startedAt);
    }

    /**
     * The room with the fewest of {@code present} in it, the first of them on a tie,
     * or null without rooms.
     */
    UUID emptiest(Collection<UUID> present) {
        UUID best = null;
        long fewest = Long.MAX_VALUE;
        for (UUID room : this.rooms) {
            long count = present.stream()
                .distinct()
                .filter((person) -> this.members.containsKey(person) && this.members.get(person).room().equals(room))
                .count();
            if (count < fewest) {
                fewest = count;
                best = room;
            }
        }
        return best;
    }
}
