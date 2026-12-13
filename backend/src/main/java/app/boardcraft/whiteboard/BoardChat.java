package app.boardcraft.whiteboard;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * The chat of a board (#241), as it is stored: short messages of the people on
 * the board, members and guests, oldest first. A board keeps its newest
 * {@link #MAX_PER_BOARD} messages.
 */
@Repository
public class BoardChat {

    /** The longest message, in characters. */
    public static final int MAX_LENGTH = 1000;

    /** A board keeps no more messages; older ones are dropped. */
    public static final int MAX_PER_BOARD = 2000;

    /** Messages given at once. */
    public static final int PAGE = 50;

    /**
     * One message. Exactly one of account and guest name is set; a guest's
     * message keeps the name, and its guest id is null once the guest is gone.
     */
    public record Message(UUID id, UUID accountId, UUID guestId, String name, boolean guest, String text,
            Instant createdAt) {

        /** Whether the person behind this account or guest wrote it. */
        boolean by(UUID person) {
            return person != null && (person.equals(this.accountId) || person.equals(this.guestId));
        }
    }

    /** Messages of a page, oldest first, and whether there are older ones. */
    public record Page(List<Message> messages, boolean more) {
    }

    private static final String SELECT = """
            SELECT m.id, m.account_id, m.guest_id, coalesce(a.display_name, m.guest_name), m.account_id IS NULL,
                   m.text, m.created_at
            FROM board_chat_messages m
            LEFT JOIN accounts a ON a.id = m.account_id
            """;

    private final JdbcClient jdbc;

    private final Clock clock;

    BoardChat(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** The newest messages before the given one, or the newest of all; oldest first. */
    public Page before(UUID boardId, UUID before) {
        List<Message> newestFirst;
        if (before == null) {
            newestFirst = this.jdbc.sql(SELECT + """
                    WHERE m.board_id = ?
                    ORDER BY m.created_at DESC, m.id DESC LIMIT ?
                    """).params(boardId, PAGE + 1).query(BoardChat::row).list();
        }
        else {
            newestFirst = this.jdbc.sql(SELECT + """
                    JOIN board_chat_messages b ON b.board_id = m.board_id AND b.id = ?
                    WHERE m.board_id = ? AND (m.created_at, m.id) < (b.created_at, b.id)
                    ORDER BY m.created_at DESC, m.id DESC LIMIT ?
                    """).params(before, boardId, PAGE + 1).query(BoardChat::row).list();
        }
        boolean more = newestFirst.size() > PAGE;
        List<Message> page = new ArrayList<>(newestFirst.subList(0, Math.min(PAGE, newestFirst.size())));
        Collections.reverse(page);
        return new Page(page, more);
    }

    /** One message of a board. */
    public Optional<Message> find(UUID boardId, UUID id) {
        return this.jdbc.sql(SELECT + "WHERE m.board_id = ? AND m.id = ?")
            .params(boardId, id)
            .query(BoardChat::row)
            .optional();
    }

    /** How many messages others than this person wrote after the given time. */
    public int unread(UUID boardId, UUID person, Instant after) {
        return this.jdbc.sql("""
                SELECT count(*) FROM board_chat_messages
                WHERE board_id = ? AND created_at > ?
                  AND account_id IS DISTINCT FROM ? AND guest_id IS DISTINCT FROM ?
                """)
            .params(boardId, Timestamp.from(after), person, person)
            .query(Integer.class)
            .single();
    }

    /**
     * Stores a message of a member or a guest, and drops what is beyond the newest
     * {@link #MAX_PER_BOARD}. Adding one with an id that is stored already changes nothing.
     * @return whether it was added
     */
    public boolean add(UUID boardId, UUID id, UUID accountId, UUID guestId, String guestName, String text) {
        boolean added = this.jdbc.sql("""
                INSERT INTO board_chat_messages (id, board_id, account_id, guest_id, guest_name, text, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                """)
            .params(id, boardId, accountId, guestId, guestName, text, Timestamp.from(this.clock.instant()))
            .update() > 0;
        if (added) {
            this.jdbc.sql("""
                    DELETE FROM board_chat_messages WHERE id IN (
                        SELECT id FROM board_chat_messages WHERE board_id = ?
                        ORDER BY created_at DESC, id DESC OFFSET ?)
                    """).params(boardId, MAX_PER_BOARD).update();
        }
        return added;
    }

    /** Deletes a message. @return whether there was one */
    public boolean delete(UUID boardId, UUID id) {
        return this.jdbc.sql("DELETE FROM board_chat_messages WHERE board_id = ? AND id = ?")
            .params(boardId, id)
            .update() > 0;
    }

    private static Message row(ResultSet rs, int row) throws SQLException {
        return new Message(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class), rs.getObject(3, UUID.class),
                rs.getString(4), rs.getBoolean(5), rs.getString(6), rs.getTimestamp(7).toInstant());
    }
}
