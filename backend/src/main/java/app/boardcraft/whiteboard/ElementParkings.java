package app.boardcraft.whiteboard;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Who parked their cursor in which parking lot, as it is stored. A person is
 * parked in at most one lot of a board.
 */
@Repository
public class ElementParkings {

    /** A person parked in a lot. */
    public record Parked(UUID accountId, String name) {
    }

    /** Everybody parked in one lot, the first first. */
    public record Lot(UUID elementId, List<Parked> people) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    ElementParkings(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** The lots of a board that are not deleted and have somebody in them. */
    public List<Lot> of(UUID boardId) {
        return group(this.jdbc.sql("""
                SELECT p.element_id, p.account_id, a.display_name
                FROM element_parkings p
                JOIN board_elements e ON e.board_id = p.board_id AND e.id = p.element_id
                JOIN accounts a ON a.id = p.account_id
                WHERE p.board_id = ? AND NOT e.deleted
                ORDER BY p.element_id, p.parked_at, p.account_id
                """).param(boardId).query(ElementParkings::row).list(), List.of());
    }

    /** These lots, deleted or not, each with its people; a lot without anybody has an empty list. */
    public List<Lot> of(UUID boardId, Collection<UUID> elementIds) {
        if (elementIds.isEmpty()) {
            return List.of();
        }
        return group(this.jdbc.sql("""
                SELECT p.element_id, p.account_id, a.display_name
                FROM element_parkings p
                JOIN accounts a ON a.id = p.account_id
                WHERE p.board_id = ? AND p.element_id = ANY (?)
                ORDER BY p.element_id, p.parked_at, p.account_id
                """).params(boardId, elementIds.toArray(UUID[]::new)).query(ElementParkings::row).list(), elementIds);
    }

    /** The lot a person is parked in on a board, or null. */
    public UUID lotOf(UUID boardId, UUID accountId) {
        return this.jdbc.sql("SELECT element_id FROM element_parkings WHERE board_id = ? AND account_id = ?")
            .params(boardId, accountId)
            .query(UUID.class)
            .optional()
            .orElse(null);
    }

    /** Parks a person in a lot, taking them out of any other lot of the board. */
    public void park(UUID boardId, UUID elementId, UUID accountId) {
        this.jdbc.sql("""
                INSERT INTO element_parkings (board_id, account_id, element_id, parked_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (board_id, account_id) DO UPDATE SET element_id = EXCLUDED.element_id,
                    parked_at = EXCLUDED.parked_at
                WHERE element_parkings.element_id <> EXCLUDED.element_id
                """).params(boardId, accountId, elementId, Timestamp.from(this.clock.instant())).update();
    }

    /** Takes a person out of a lot. @return whether they were parked there */
    public boolean unpark(UUID boardId, UUID elementId, UUID accountId) {
        return this.jdbc.sql("DELETE FROM element_parkings WHERE board_id = ? AND account_id = ? AND element_id = ?")
            .params(boardId, accountId, elementId)
            .update() > 0;
    }

    /** Takes everybody out of a lot. @return whether anybody was parked there */
    public boolean empty(UUID boardId, UUID elementId) {
        return this.jdbc.sql("DELETE FROM element_parkings WHERE board_id = ? AND element_id = ?")
            .params(boardId, elementId)
            .update() > 0;
    }

    private record Row(UUID elementId, Parked parked) {
    }

    private static Row row(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new Row(rs.getObject(1, UUID.class), new Parked(rs.getObject(2, UUID.class), rs.getString(3)));
    }

    private static List<Lot> group(List<Row> rows, Collection<UUID> always) {
        Map<UUID, Lot> grouped = new LinkedHashMap<>();
        always.forEach((id) -> grouped.put(id, new Lot(id, new ArrayList<>())));
        for (Row row : rows) {
            grouped.computeIfAbsent(row.elementId(), (id) -> new Lot(id, new ArrayList<>())).people().add(row.parked());
        }
        return List.copyOf(grouped.values());
    }
}
