package app.boardcraft.whiteboard;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.whiteboard.Breakout.Member;

/** The breakout of each board, as it is stored: at most one per board (#270). */
@Repository
public class BoardBreakouts {

    private final JdbcClient jdbc;

    BoardBreakouts(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Breakout> of(UUID boardId) {
        Map<UUID, Member> members = new LinkedHashMap<>();
        this.jdbc.sql("SELECT person_id, name, room_id FROM board_breakout_members WHERE board_id = ? ORDER BY position")
            .param(boardId)
            .query((rs) -> {
                members.put(rs.getObject("person_id", UUID.class),
                        new Member(rs.getObject("room_id", UUID.class), rs.getString("name")));
            });
        return this.jdbc.sql("""
                SELECT state, rooms, timer_run, started_by, created_at, started_at
                FROM board_breakouts WHERE board_id = ?
                """).param(boardId).query((rs, row) -> {
            Timestamp startedAt = rs.getTimestamp("started_at");
            return new Breakout("running".equals(rs.getString("state")), rooms(rs.getString("rooms")), members,
                    rs.getObject("timer_run", UUID.class), rs.getObject("started_by", UUID.class),
                    rs.getTimestamp("created_at").toInstant(), startedAt != null ? startedAt.toInstant() : null);
        }).optional();
    }

    /** Stores the board's breakout in place of the one it had. */
    @Transactional
    public void save(UUID boardId, Breakout breakout) {
        this.jdbc.sql("""
                INSERT INTO board_breakouts (board_id, state, rooms, timer_run, started_by, created_at, started_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (board_id) DO UPDATE SET state = excluded.state, rooms = excluded.rooms,
                    timer_run = excluded.timer_run, started_by = excluded.started_by,
                    created_at = excluded.created_at, started_at = excluded.started_at
                """)
            .params(boardId, breakout.running() ? "running" : "assigning",
                    breakout.rooms().stream().map(UUID::toString).collect(Collectors.joining(",")),
                    breakout.timerRun(), breakout.startedBy(), Timestamp.from(breakout.createdAt()),
                    breakout.startedAt() != null ? Timestamp.from(breakout.startedAt()) : null)
            .update();
        this.jdbc.sql("DELETE FROM board_breakout_members WHERE board_id = ?").param(boardId).update();
        int position = 0;
        for (Map.Entry<UUID, Member> entry : breakout.members().entrySet()) {
            this.jdbc.sql("""
                    INSERT INTO board_breakout_members (board_id, person_id, name, room_id, position)
                    VALUES (?, ?, ?, ?, ?)
                    """)
                .params(boardId, entry.getKey(), entry.getValue().name(), entry.getValue().room(), position++)
                .update();
        }
    }

    public void delete(UUID boardId) {
        this.jdbc.sql("DELETE FROM board_breakouts WHERE board_id = ?").param(boardId).update();
    }

    /** Deletes the breakouts started or begun before {@code before}. @return how many */
    public int purge(Instant before) {
        return this.jdbc.sql("DELETE FROM board_breakouts WHERE created_at <= ?")
            .param(Timestamp.from(before))
            .update();
    }

    private static List<UUID> rooms(String text) {
        List<UUID> rooms = new ArrayList<>();
        if (text != null && !text.isEmpty()) {
            Arrays.stream(text.split(",")).map(UUID::fromString).forEach(rooms::add);
        }
        return rooms;
    }
}
