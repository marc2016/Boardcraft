package app.boardcraft.whiteboard;

import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Which note inboxes are open for guests, as it is stored. An inbox without a
 * row, or whose closing time has passed, is closed.
 */
@Repository
public class NoteInboxes {

    /** An open inbox: its link carries the token. */
    public record Open(UUID boardId, UUID elementId, String token, Instant closesAt, int received) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    private final SecureRandom random = new SecureRandom();

    NoteInboxes(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Opens the inbox for this long with a new token, in place of any earlier opening. */
    Open open(UUID boardId, UUID elementId, UUID accountId, Duration duration) {
        byte[] secret = new byte[32];
        this.random.nextBytes(secret);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
        Instant now = this.clock.instant();
        Instant closesAt = now.plus(duration);
        this.jdbc.sql("""
                INSERT INTO note_inboxes (board_id, element_id, token, opened_by, opened_at, closes_at, received)
                VALUES (?, ?, ?, ?, ?, ?, 0)
                ON CONFLICT (board_id, element_id) DO UPDATE SET token = EXCLUDED.token,
                    opened_by = EXCLUDED.opened_by, opened_at = EXCLUDED.opened_at,
                    closes_at = EXCLUDED.closes_at, received = 0
                """)
            .params(boardId, elementId, token, accountId, Timestamp.from(now), Timestamp.from(closesAt))
            .update();
        return new Open(boardId, elementId, token, closesAt, 0);
    }

    /** Closes these inboxes. */
    void close(UUID boardId, Collection<UUID> elementIds) {
        if (elementIds.isEmpty()) {
            return;
        }
        this.jdbc.sql("DELETE FROM note_inboxes WHERE board_id = ? AND element_id = ANY (?)")
            .params(boardId, elementIds.toArray(UUID[]::new))
            .update();
    }

    /** The open inboxes of a board. */
    List<Open> of(UUID boardId) {
        return this.jdbc.sql("""
                SELECT board_id, element_id, token, closes_at, received FROM note_inboxes
                WHERE board_id = ? AND closes_at > ?
                """).params(boardId, Timestamp.from(this.clock.instant())).query(NoteInboxes::map).list();
    }

    /** The open inbox with this token, if there is one and its element is on the board. */
    public Optional<Open> byToken(String token) {
        return this.jdbc.sql("""
                SELECT i.board_id, i.element_id, i.token, i.closes_at, i.received FROM note_inboxes i
                JOIN board_elements e ON e.board_id = i.board_id AND e.id = i.element_id
                JOIN boards b ON b.id = i.board_id
                WHERE i.token = ? AND i.closes_at > ? AND NOT e.deleted AND b.deleted_at IS NULL
                """).params(token, Timestamp.from(this.clock.instant())).query(NoteInboxes::map).optional();
    }

    /**
     * Counts one more note for the opening with this token.
     * @return false if the inbox is closed or has received as many as it takes
     */
    boolean receive(String token, int most) {
        return this.jdbc.sql("""
                UPDATE note_inboxes SET received = received + 1
                WHERE token = ? AND closes_at > ? AND received < ?
                """).params(token, Timestamp.from(this.clock.instant()), most).update() > 0;
    }

    /** Forgets the openings that have ended. */
    void purge() {
        this.jdbc.sql("DELETE FROM note_inboxes WHERE closes_at <= ?")
            .param(Timestamp.from(this.clock.instant()))
            .update();
    }

    private static Open map(ResultSet rs, int row) throws SQLException {
        return new Open(rs.getObject("board_id", UUID.class), rs.getObject("element_id", UUID.class),
                rs.getString("token"), rs.getTimestamp("closes_at").toInstant(), rs.getInt("received"));
    }
}
