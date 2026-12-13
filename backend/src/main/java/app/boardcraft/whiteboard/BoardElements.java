package app.boardcraft.whiteboard;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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

    private final BoardHistory history;

    BoardElements(JdbcClient jdbc, Clock clock, BoardHistory history) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.history = history;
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

    /** The boxes of the notes on the board that overlap the area. */
    List<InboxGrid.Box> notesIn(UUID boardId, InboxGrid.Box area) {
        return this.jdbc.sql("""
                SELECT (data->>'x')::float8 AS x, (data->>'y')::float8 AS y,
                       (data->>'w')::float8 AS w, (data->>'h')::float8 AS h
                FROM board_elements
                WHERE board_id = ? AND type = 'note' AND NOT deleted
                    AND (data->>'x')::float8 < ? AND (data->>'x')::float8 + (data->>'w')::float8 > ?
                    AND (data->>'y')::float8 < ? AND (data->>'y')::float8 + (data->>'h')::float8 > ?
                """)
            .params(boardId, area.x() + area.w(), area.x(), area.y() + area.h(), area.y())
            .query((rs, row) -> new InboxGrid.Box(rs.getDouble("x"), rs.getDouble("y"), rs.getDouble("w"),
                    rs.getDouble("h")))
            .list();
    }

    /** The highest place in the order of the board, or 0 for an empty board. */
    double topZ(UUID boardId) {
        return this.jdbc.sql("SELECT coalesce(max(z), 0) FROM board_elements WHERE board_id = ? AND NOT deleted")
            .param(boardId)
            .query(Double.class)
            .single();
    }

    /** Those of the elements that are notes on the board. */
    Set<UUID> notesOf(UUID boardId, Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(this.jdbc.sql("""
                SELECT id FROM board_elements WHERE board_id = ? AND id = ANY (?) AND type = 'note' AND NOT deleted
                """).params(boardId, ids.toArray(UUID[]::new)).query(UUID.class).list());
    }

    /**
     * Creates the elements or replaces them as a whole, all with one statement.
     * A deleted element stays deleted unless the change asks to restore it. Of
     * an element that comes more than once, the last counts.
     * @return the elements as they are stored now, in the order given, without
     * those that stayed deleted
     */
    @Transactional
    public List<Element> put(UUID boardId, UUID accountId, Collection<Incoming> elements) {
        return put(boardId, accountId, null, elements);
    }

    /** As {@link #put(UUID, UUID, Collection)}, for a guest: no account, the guest's name in the history. */
    @Transactional
    public List<Element> put(UUID boardId, UUID accountId, String guestName, Collection<Incoming> elements) {
        Map<UUID, Incoming> byId = new LinkedHashMap<>();
        elements.forEach((element) -> {
            byId.remove(element.id());
            byId.put(element.id(), element);
        });
        if (byId.isEmpty()) {
            return List.of();
        }
        BoardHistory.Pending pending = this.history.before(boardId);
        int size = byId.size();
        UUID[] ids = new UUID[size];
        String[] types = new String[size];
        Double[] zs = new Double[size];
        String[] data = new String[size];
        Boolean[] restores = new Boolean[size];
        int i = 0;
        for (Incoming element : byId.values()) {
            ids[i] = element.id();
            types[i] = element.type();
            zs[i] = element.z();
            data[i] = JSON.writeValueAsString(element.data());
            restores[i] = element.restore();
            i++;
        }
        Map<UUID, Long> versions = new HashMap<>();
        this.jdbc.sql("""
                WITH incoming AS (
                    SELECT * FROM unnest(CAST(? AS uuid[]), CAST(? AS text[]), CAST(? AS float8[]),
                                         CAST(? AS text[]), CAST(? AS boolean[]))
                        AS t (id, type, z, data, restore)
                )
                INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_by, updated_at)
                SELECT ?, id, type, z, CAST(data AS jsonb), 1, false, ?, ? FROM incoming
                ON CONFLICT (board_id, id) DO UPDATE
                SET type = EXCLUDED.type, z = EXCLUDED.z, data = EXCLUDED.data, deleted = false,
                    version = board_elements.version + 1,
                    updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
                WHERE NOT board_elements.deleted
                    OR (SELECT incoming.restore FROM incoming WHERE incoming.id = EXCLUDED.id)
                RETURNING id, version
                """)
            .params(ids, types, zs, data, restores, boardId, accountId, Timestamp.from(this.clock.instant()))
            .query((rs, row) -> Map.entry(rs.getObject("id", UUID.class), rs.getLong("version")))
            .list()
            .forEach((entry) -> versions.put(entry.getKey(), entry.getValue()));
        List<Element> stored = new ArrayList<>(versions.size());
        for (Incoming element : byId.values()) {
            Long version = versions.get(element.id());
            if (version != null) {
                stored.add(new Element(element.id(), element.type(), element.z(), element.data(), version, false));
            }
        }
        this.history.record(pending, accountId, guestName, stored);
        return stored;
    }

    /** Deletes the elements that are there. @return their tombstones */
    @Transactional
    public List<Element> delete(UUID boardId, UUID accountId, Collection<UUID> ids) {
        return delete(boardId, accountId, null, ids);
    }

    /** As {@link #delete(UUID, UUID, Collection)}, for a guest. */
    @Transactional
    public List<Element> delete(UUID boardId, UUID accountId, String guestName, Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        BoardHistory.Pending pending = this.history.before(boardId);
        List<Element> tombstones = this.jdbc.sql("""
                UPDATE board_elements SET deleted = true, version = version + 1, updated_by = ?, updated_at = ?
                WHERE board_id = ? AND id = ANY (?) AND NOT deleted
                RETURNING id, type, z, data, version, deleted
                """)
            .params(accountId, Timestamp.from(this.clock.instant()), boardId, ids.toArray(UUID[]::new))
            .query(BoardElements::map)
            .list();
        this.history.record(pending, accountId, guestName, tombstones);
        return tombstones;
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
