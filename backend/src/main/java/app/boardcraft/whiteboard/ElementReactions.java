package app.boardcraft.whiteboard;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * The reactions of people to elements, as they are stored. A reaction is one
 * emoji of one person on one element; each exists once or not at all.
 */
@Repository
public class ElementReactions {

    /**
     * The six quick reactions, stored by these names, in the order they are
     * shown. Any other reaction is stored as the emoji itself.
     */
    public static final List<String> EMOJI = List.of("thumbs-up", "thumbs-down", "heart", "party", "laugh",
            "thinking");

    /** No note holds reactions with more different emoji. */
    public static final int MAX_DIFFERENT = 20;

    private static final Set<String> KNOWN = Set.copyOf(EMOJI);

    /** A person who gave a reaction: a member by their account, or a guest of a guest link (#308). */
    public record Reactor(UUID accountId, UUID guestId, String name) {

        /** Whether this is a guest, who has no account. */
        public boolean guest() {
            return this.accountId == null;
        }
    }

    /** Everybody who gave one emoji to one element, the first first. */
    public record Reaction(UUID elementId, String emoji, List<Reactor> people) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    ElementReactions(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Whether a person can react with this: one of the six names, or an emoji of the shipped set. */
    static boolean known(String emoji) {
        return KNOWN.contains(emoji) || EmojiSet.contains(emoji);
    }

    /** Whether giving this emoji would take the element past the most different emoji a note holds. */
    public boolean full(UUID boardId, UUID elementId, String emoji) {
        Integer others = this.jdbc.sql("""
                SELECT count(DISTINCT emoji) FROM element_reactions
                WHERE board_id = ? AND element_id = ? AND emoji <> ?
                """).params(boardId, elementId, emoji).query(Integer.class).single();
        Boolean given = this.jdbc.sql("""
                SELECT EXISTS (SELECT 1 FROM element_reactions WHERE board_id = ? AND element_id = ? AND emoji = ?)
                """).params(boardId, elementId, emoji).query(Boolean.class).single();
        return !given && others >= MAX_DIFFERENT;
    }

    /** The reactions to the elements of a board that are not deleted. */
    public List<Reaction> of(UUID boardId) {
        return group(this.jdbc.sql("""
                SELECT r.element_id, r.emoji, r.account_id, r.guest_id, coalesce(a.display_name, r.guest_name)
                FROM element_reactions r
                JOIN board_elements e ON e.board_id = r.board_id AND e.id = r.element_id
                LEFT JOIN accounts a ON a.id = r.account_id
                WHERE r.board_id = ? AND NOT e.deleted
                ORDER BY r.element_id, min(r.created_at) OVER (PARTITION BY r.element_id, r.emoji), r.emoji,
                    r.created_at, coalesce(r.account_id, r.guest_id)
                """).param(boardId).query(ElementReactions::row).list());
    }

    /** The reactions to these elements, deleted or not. */
    public List<Reaction> of(UUID boardId, Collection<UUID> elementIds) {
        if (elementIds.isEmpty()) {
            return List.of();
        }
        return group(this.jdbc.sql("""
                SELECT r.element_id, r.emoji, r.account_id, r.guest_id, coalesce(a.display_name, r.guest_name)
                FROM element_reactions r
                LEFT JOIN accounts a ON a.id = r.account_id
                WHERE r.board_id = ? AND r.element_id = ANY (?)
                ORDER BY r.element_id, min(r.created_at) OVER (PARTITION BY r.element_id, r.emoji), r.emoji,
                    r.created_at, coalesce(r.account_id, r.guest_id)
                """).params(boardId, elementIds.toArray(UUID[]::new)).query(ElementReactions::row).list());
    }

    /** The people behind one emoji on one element, the first first. */
    public Reaction of(UUID boardId, UUID elementId, String emoji) {
        List<Reactor> people = this.jdbc.sql("""
                SELECT r.account_id, r.guest_id, coalesce(a.display_name, r.guest_name) FROM element_reactions r
                LEFT JOIN accounts a ON a.id = r.account_id
                WHERE r.board_id = ? AND r.element_id = ? AND r.emoji = ?
                ORDER BY r.created_at, coalesce(r.account_id, r.guest_id)
                """)
            .params(boardId, elementId, emoji)
            .query((rs, row) -> new Reactor(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                    rs.getString(3)))
            .list();
        return new Reaction(elementId, emoji, people);
    }

    /**
     * Gives a member's reaction or takes it back. Giving what is given, or taking
     * back what is not, changes nothing. @return whether anything changed
     */
    public boolean set(UUID boardId, UUID elementId, String emoji, UUID accountId, boolean on) {
        return set(boardId, elementId, emoji, accountId, null, null, on);
    }

    /**
     * Gives a guest's reaction, under the guest's name, or takes it back (#308).
     * @return whether anything changed
     */
    public boolean setForGuest(UUID boardId, UUID elementId, String emoji, UUID guestId, String guestName,
            boolean on) {
        return set(boardId, elementId, emoji, null, guestId, guestName, on);
    }

    private boolean set(UUID boardId, UUID elementId, String emoji, UUID accountId, UUID guestId,
            String guestName, boolean on) {
        if (on) {
            return this.jdbc.sql("""
                    INSERT INTO element_reactions (board_id, element_id, emoji, account_id, guest_id, guest_name,
                        created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                    """)
                .params(boardId, elementId, emoji, accountId, guestId, guestName,
                        Timestamp.from(this.clock.instant()))
                .update() > 0;
        }
        return this.jdbc.sql("""
                DELETE FROM element_reactions WHERE board_id = ? AND element_id = ? AND emoji = ?
                AND coalesce(account_id, guest_id) = ?
                """).params(boardId, elementId, emoji, accountId != null ? accountId : guestId).update() > 0;
    }

    /** Gives the copy of an element the reactions of the original, by the same people. */
    @Transactional
    public void copy(UUID boardId, UUID from, UUID to) {
        this.jdbc.sql("""
                INSERT INTO element_reactions (board_id, element_id, emoji, account_id, guest_id, guest_name,
                    created_at)
                SELECT board_id, ?, emoji, account_id, guest_id, guest_name, created_at FROM element_reactions
                WHERE board_id = ? AND element_id = ?
                ON CONFLICT DO NOTHING
                """).params(to, boardId, from).update();
    }

    private record Row(UUID elementId, String emoji, Reactor reactor) {
    }

    private static Row row(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new Row(rs.getObject(1, UUID.class), rs.getString(2),
                new Reactor(rs.getObject(3, UUID.class), rs.getObject(4, UUID.class), rs.getString(5)));
    }

    private static List<Reaction> group(List<Row> rows) {
        Map<String, Reaction> grouped = new LinkedHashMap<>();
        for (Row row : rows) {
            grouped
                .computeIfAbsent(row.elementId() + " " + row.emoji(),
                        (key) -> new Reaction(row.elementId(), row.emoji(), new ArrayList<>()))
                .people()
                .add(row.reactor());
        }
        return List.copyOf(grouped.values());
    }
}
