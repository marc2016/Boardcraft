package app.boardcraft.assistant;

import java.sql.Date;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * What a board's owners set for its assistant, and how much it was used: requests
 * and tokens per person, board and day. Days are days of UTC. In the database,
 * so that every server instance counts the same.
 */
@Repository
public class AssistantUsage {

    /** Requests per person and day on a board's own key, until its owners change it. */
    public static final int DEFAULT_PERSON_LIMIT = 200;

    /** Requests of everybody per day on a board's own key, until its owners change it. */
    public static final int DEFAULT_BOARD_LIMIT = 1_000;

    static final String SERVER = "server";

    static final String BOARD = "board";

    /** What the owners of a board set. */
    public record BoardSettings(boolean enabled, int personLimit, int boardLimit) {
    }

    public record Month(long requests, long inputTokens, long outputTokens) {
    }

    /** Why a request is not counted. */
    public enum Refusal {
        PERSON, BOARD
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    AssistantUsage(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public BoardSettings settings(UUID boardId) {
        return this.jdbc.sql("SELECT enabled, person_limit, board_limit FROM assistant_boards WHERE board_id = ?")
            .param(boardId)
            .query((rs, row) -> new BoardSettings(rs.getBoolean("enabled"), rs.getInt("person_limit"),
                    rs.getInt("board_limit")))
            .optional()
            .orElse(new BoardSettings(true, DEFAULT_PERSON_LIMIT, DEFAULT_BOARD_LIMIT));
    }

    public void set(UUID boardId, BoardSettings settings) {
        this.jdbc.sql("""
                INSERT INTO assistant_boards (board_id, enabled, person_limit, board_limit) VALUES (?, ?, ?, ?)
                ON CONFLICT (board_id) DO UPDATE SET enabled = EXCLUDED.enabled,
                    person_limit = EXCLUDED.person_limit, board_limit = EXCLUDED.board_limit
                """).params(boardId, settings.enabled(), settings.personLimit(), settings.boardLimit()).update();
    }

    /**
     * Counts one request, if the limits allow it.
     * @param serverKey whether the request runs on the server's key
     * @param personLimit requests the person may make today on this kind of key, on all boards for the server's key
     * and on this board for its own
     * @param boardLimit requests everybody together may make today on the board's own key; ignored for the server's
     * @return null when counted, else the limit that is reached
     */
    @Transactional
    public Refusal take(UUID accountId, UUID boardId, boolean serverKey, int personLimit, int boardLimit) {
        Date today = Date.valueOf(today());
        if (serverKey) {
            int made = this.jdbc
                .sql("SELECT COALESCE(SUM(requests), 0) FROM assistant_usage WHERE account_id = ? AND day = ? AND scope = ?")
                .params(accountId, today, SERVER)
                .query(Integer.class)
                .single();
            if (made >= personLimit) {
                return Refusal.PERSON;
            }
        }
        else {
            int made = this.jdbc.sql("""
                    SELECT COALESCE(SUM(requests), 0) FROM assistant_usage
                    WHERE account_id = ? AND board_id = ? AND day = ? AND scope = ?
                    """).params(accountId, boardId, today, BOARD).query(Integer.class).single();
            if (made >= personLimit) {
                return Refusal.PERSON;
            }
            if (onBoardToday(boardId) >= boardLimit) {
                return Refusal.BOARD;
            }
        }
        this.jdbc.sql("""
                INSERT INTO assistant_usage (account_id, board_id, day, scope, requests) VALUES (?, ?, ?, ?, 1)
                ON CONFLICT (account_id, board_id, day, scope) DO UPDATE SET requests = assistant_usage.requests + 1
                """).params(accountId, boardId, today, serverKey ? SERVER : BOARD).update();
        return null;
    }

    /** Adds the tokens a counted request used. */
    public void tokens(UUID accountId, UUID boardId, boolean serverKey, long input, long output) {
        this.jdbc.sql("""
                UPDATE assistant_usage SET input_tokens = input_tokens + ?, output_tokens = output_tokens + ?
                WHERE account_id = ? AND board_id = ? AND day = ? AND scope = ?
                """).params(input, output, accountId, boardId, Date.valueOf(today()), serverKey ? SERVER : BOARD).update();
    }

    /** Requests of everybody today on the board's own key. */
    public int onBoardToday(UUID boardId) {
        return this.jdbc
            .sql("SELECT COALESCE(SUM(requests), 0) FROM assistant_usage WHERE board_id = ? AND day = ? AND scope = ?")
            .params(boardId, Date.valueOf(today()), BOARD)
            .query(Integer.class)
            .single();
    }

    /** What ran on the server's key in the current month. */
    public Month serverMonth() {
        LocalDate first = today().withDayOfMonth(1);
        return this.jdbc.sql("""
                SELECT COALESCE(SUM(requests), 0) AS requests, COALESCE(SUM(input_tokens), 0) AS input,
                       COALESCE(SUM(output_tokens), 0) AS output
                FROM assistant_usage WHERE scope = ? AND day >= ?
                """)
            .params(SERVER, Date.valueOf(first))
            .query((rs, row) -> new Month(rs.getLong("requests"), rs.getLong("input"), rs.getLong("output")))
            .single();
    }

    private LocalDate today() {
        return LocalDate.ofInstant(this.clock.instant(), ZoneOffset.UTC);
    }
}
