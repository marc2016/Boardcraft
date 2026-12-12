package app.boardcraft.whiteboard;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.whiteboard.ElementCheck.Incoming;

/**
 * The elements of boards as they are stored. Every change raises the version of
 * the element; a deleted element keeps its row as a tombstone.
 */
@Repository
public class BoardElements {

    /** How long a tombstone is kept. Nobody's change is under way for that long. */
    static final Duration TOMBSTONE_RETENTION = Duration.ofDays(30);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final JdbcClient jdbc;

    private final Clock clock;

    BoardElements(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** What is on the board, the lowest first. */
    public List<Element> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT id, type, z, data, version, deleted FROM board_elements
                WHERE board_id = ? AND NOT deleted ORDER BY z, id
                """).param(boardId).query(BoardElements::map).list();
    }

    Set<UUID> idsOf(UUID boardId) {
        return new HashSet<>(this.jdbc.sql("SELECT id FROM board_elements WHERE board_id = ? AND NOT deleted")
            .param(boardId)
            .query(UUID.class)
            .list());
    }

    /** Those of the elements that are on the board, not deleted. */
    List<Element> liveOf(UUID boardId, Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return this.jdbc.sql("""
                SELECT id, type, z, data, version, deleted FROM board_elements
                WHERE board_id = ? AND id = ANY (?) AND NOT deleted
                """).params(boardId, ids.toArray(UUID[]::new)).query(BoardElements::map).list();
    }

    /** An element that is on the board, or null if it is not there or deleted. */
    Element find(UUID boardId, UUID id) {
        return this.jdbc.sql("""
                SELECT id, type, z, data, version, deleted FROM board_elements
                WHERE board_id = ? AND id = ? AND NOT deleted
                """).params(boardId, id).query(BoardElements::map).optional().orElse(null);
    }

    /** The type of an element that is on the board, or null if it is not there or deleted. */
    String typeOf(UUID boardId, UUID id) {
        return this.jdbc.sql("SELECT type FROM board_elements WHERE board_id = ? AND id = ? AND NOT deleted")
            .params(boardId, id)
            .query(String.class)
            .optional()
            .orElse(null);
    }

    /**
     * Creates the elements or replaces them as a whole. A deleted element stays
     * deleted unless the change asks to restore it.
     * @return the elements as they are stored now, without those that stayed deleted
     */
    @Transactional
    public List<Element> put(UUID boardId, UUID accountId, Collection<Incoming> elements) {
        Timestamp now = Timestamp.from(this.clock.instant());
        List<Element> stored = new ArrayList<>();
        for (Incoming element : elements) {
            this.jdbc.sql("""
                    INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_by, updated_at)
                    VALUES (?, ?, ?, ?, CAST(? AS jsonb), 1, false, ?, ?)
                    ON CONFLICT (board_id, id) DO UPDATE
                    SET type = EXCLUDED.type, z = EXCLUDED.z, data = EXCLUDED.data, deleted = false,
                        version = board_elements.version + 1,
                        updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
                    WHERE NOT board_elements.deleted OR ?
                    RETURNING version
                    """)
                .params(boardId, element.id(), element.type(), element.z(), JSON.writeValueAsString(element.data()),
                        accountId, now, element.restore())
                .query(Long.class)
                .optional()
                .ifPresent((version) -> stored
                    .add(new Element(element.id(), element.type(), element.z(), element.data(), version, false)));
        }
        return stored;
    }

    /** Deletes the elements that are there. @return their tombstones */
    @Transactional
    public List<Element> delete(UUID boardId, UUID accountId, Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return this.jdbc.sql("""
                UPDATE board_elements SET deleted = true, version = version + 1, updated_by = ?, updated_at = ?
                WHERE board_id = ? AND id = ANY (?) AND NOT deleted
                RETURNING id, type, z, data, version, deleted
                """)
            .params(accountId, Timestamp.from(this.clock.instant()), boardId, ids.toArray(UUID[]::new))
            .query(BoardElements::map)
            .list();
    }

    /** Removes the tombstones that have been kept long enough. */
    int purgeTombstones() {
        return this.jdbc.sql("DELETE FROM board_elements WHERE deleted AND updated_at < ?")
            .param(Timestamp.from(this.clock.instant().minus(TOMBSTONE_RETENTION)))
            .update();
    }

    private static Element map(ResultSet rs, int row) throws SQLException {
        return new Element(rs.getObject("id", UUID.class), rs.getString("type"), rs.getDouble("z"),
                (ObjectNode) JSON.readTree(rs.getString("data")), rs.getLong("version"), rs.getBoolean("deleted"));
    }
}
