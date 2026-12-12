package app.boardcraft.whiteboard;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * The comments of people on elements, as they are stored. A comment is a
 * short text of one person on one element; the comments of an element are
 * shown in the order they were written.
 */
@Repository
public class ElementComments {

    /** The longest comment, in characters. */
    public static final int MAX_LENGTH = 2000;

    /** No element holds more comments. */
    public static final int MAX_PER_ELEMENT = 200;

    /** One comment. */
    public record Comment(UUID id, UUID elementId, UUID accountId, String name, String text, Instant createdAt) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    ElementComments(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** The comments on the elements of a board that are not deleted, by element and in order. */
    public List<Comment> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT c.id, c.element_id, c.account_id, a.display_name, c.text, c.created_at
                FROM element_comments c
                JOIN board_elements e ON e.board_id = c.board_id AND e.id = c.element_id
                JOIN accounts a ON a.id = c.account_id
                WHERE c.board_id = ? AND NOT e.deleted
                ORDER BY c.element_id, c.created_at, c.id
                """).param(boardId).query(ElementComments::row).list();
    }

    /** The comments on these elements, deleted or not, by element and in order. */
    public List<Comment> of(UUID boardId, Collection<UUID> elementIds) {
        if (elementIds.isEmpty()) {
            return List.of();
        }
        return this.jdbc.sql("""
                SELECT c.id, c.element_id, c.account_id, a.display_name, c.text, c.created_at
                FROM element_comments c
                JOIN accounts a ON a.id = c.account_id
                WHERE c.board_id = ? AND c.element_id = ANY (?)
                ORDER BY c.element_id, c.created_at, c.id
                """).params(boardId, elementIds.toArray(UUID[]::new)).query(ElementComments::row).list();
    }

    /** The comments on one element, in order. */
    public List<Comment> on(UUID boardId, UUID elementId) {
        return of(boardId, List.of(elementId));
    }

    /** One comment of a board. */
    public Optional<Comment> find(UUID boardId, UUID id) {
        return this.jdbc.sql("""
                SELECT c.id, c.element_id, c.account_id, a.display_name, c.text, c.created_at
                FROM element_comments c
                JOIN accounts a ON a.id = c.account_id
                WHERE c.board_id = ? AND c.id = ?
                """).params(boardId, id).query(ElementComments::row).optional();
    }

    /** How many comments an element holds. */
    public int count(UUID boardId, UUID elementId) {
        return this.jdbc.sql("SELECT count(*) FROM element_comments WHERE board_id = ? AND element_id = ?")
            .params(boardId, elementId)
            .query(Integer.class)
            .single();
    }

    /** Stores a comment. Adding one with an id that is stored already changes nothing. @return whether it was added */
    public boolean add(UUID boardId, UUID elementId, UUID id, UUID accountId, String text) {
        return this.jdbc.sql("""
                INSERT INTO element_comments (id, board_id, element_id, account_id, text, created_at)
                VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                """)
            .params(id, boardId, elementId, accountId, text, Timestamp.from(this.clock.instant()))
            .update() > 0;
    }

    /** Deletes a comment. @return whether there was one */
    public boolean delete(UUID boardId, UUID id) {
        return this.jdbc.sql("DELETE FROM element_comments WHERE board_id = ? AND id = ?")
            .params(boardId, id)
            .update() > 0;
    }

    private static Comment row(ResultSet rs, int row) throws SQLException {
        return new Comment(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class), rs.getObject(3, UUID.class),
                rs.getString(4), rs.getString(5), rs.getTimestamp(6).toInstant());
    }
}
