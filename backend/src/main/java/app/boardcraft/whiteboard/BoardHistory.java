package app.boardcraft.whiteboard;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.accounts.InstanceSettings;

/**
 * The history of the elements of boards (#8). Every change that {@link BoardElements} stores is written
 * as a step holding the elements it touched; a frame holds the whole board every {@link #FRAME_EVERY}
 * steps, so that any step can be shown from the frame before it. Steps older than {@link #RETENTION} are
 * folded into a frame.
 */
@Repository
public class BoardHistory {

    private static final Logger log = LoggerFactory.getLogger(BoardHistory.class);

    /** How long steps are kept. */
    static final Duration RETENTION = Duration.ofDays(90);

    /** The most steps one answer holds. */
    public static final int PAGE = 1000;

    /** A step that holds the elements one change touched. */
    public static final String CHANGE = "change";

    /** A step that holds the whole board after history was off for a while. */
    public static final String GAP = "gap";

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** A frame is written after every step whose number is a multiple of this. Tests lower it. */
    static int FRAME_EVERY = 200;

    private final JdbcClient jdbc;

    private final Clock clock;

    private final InstanceSettings settings;

    BoardHistory(JdbcClient jdbc, Clock clock, InstanceSettings settings) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.settings = settings;
    }

    /** One step of a board's history. {@code accountId} is null for a guest's note or a removed account. */
    public record Step(long seq, String kind, UUID accountId, String guestName, Instant at, ArrayNode elements) {
    }

    /** The whole board after the step {@code seq}. */
    public record Frame(long seq, Instant at, ArrayNode elements) {
    }

    /** The frame at or before a step and the steps after it. */
    public record Page(Frame frame, List<Step> steps) {
    }

    /** What a board's history covers, and the names of the people in it. */
    public record Range(Long first, Instant firstAt, Long last, Instant lastAt, Map<UUID, String> people) {
    }

    /** What {@link #before} found, for {@link #record}. Null when nothing is to be recorded. */
    record Pending(UUID boardId, long last) {
    }

    /** Whether board history is on for the instance. */
    public boolean onForInstance() {
        return this.settings.boardHistory();
    }

    /** Whether the board keeps its history; the instance switch is not looked at. */
    public boolean onForBoard(UUID boardId) {
        return this.jdbc.sql("SELECT history FROM boards WHERE id = ?")
            .param(boardId)
            .query(Boolean.class)
            .optional()
            .orElse(false);
    }

    /** Switches history for the whole instance; switched on again, every board marks the pause. */
    @Transactional
    public void setOnForInstance(boolean on) {
        if (on && !this.settings.boardHistory()) {
            this.jdbc.sql("UPDATE boards SET history_gap = true WHERE history").update();
        }
        this.settings.setBoardHistory(on);
    }

    /** Switches history for one board; switched on again, the board marks the pause. */
    public void setOnForBoard(UUID boardId, boolean on) {
        this.jdbc.sql("""
                UPDATE boards SET history_gap = history_gap OR (? AND NOT history), history = ? WHERE id = ?
                """).params(on, on, boardId).update();
    }

    /**
     * To be called in the transaction of a change, before it is written. Waits for other changes of the
     * board to be recorded, and writes the first frame of a board that has no history yet.
     * @return what {@link #record} needs, or null if the board keeps no history
     */
    Pending before(UUID boardId) {
        if (!this.settings.boardHistory()) {
            return null;
        }
        this.jdbc.sql("SELECT pg_advisory_xact_lock(?)").param(lockKey(boardId)).query((rs, row) -> 1).list();
        record State(boolean on, boolean gap, Long last) {
        }
        State state = this.jdbc.sql("""
                SELECT b.history, b.history_gap, greatest(
                    (SELECT max(seq) FROM board_history_steps s WHERE s.board_id = b.id),
                    (SELECT max(seq) FROM board_history_frames f WHERE f.board_id = b.id)) AS last
                FROM boards b WHERE b.id = ?
                """)
            .param(boardId)
            .query((rs, row) -> new State(rs.getBoolean("history"), rs.getBoolean("history_gap"),
                    rs.getObject("last", Long.class)))
            .optional()
            .orElse(null);
        if (state == null || !state.on()) {
            return null;
        }
        if (state.last() == null) {
            if (state.gap()) {
                this.jdbc.sql("UPDATE boards SET history_gap = false WHERE id = ?").param(boardId).update();
            }
            writeFrame(boardId, 0);
            return new Pending(boardId, 0);
        }
        if (state.gap()) {
            // The board as history did not see it come about while it was off.
            insertStep(boardId, state.last() + 1, GAP, null, null, live(boardId));
            this.jdbc.sql("UPDATE boards SET history_gap = false WHERE id = ?").param(boardId).update();
            return new Pending(boardId, state.last() + 1);
        }
        return new Pending(boardId, state.last());
    }

    /**
     * Writes the step of a change, in its transaction. Nothing is written for a change that stored
     * nothing.
     */
    void record(Pending pending, UUID accountId, String guestName, List<Element> stored) {
        if (pending == null || stored.isEmpty()) {
            return;
        }
        long seq = pending.last() + 1;
        ArrayNode elements = JSON.createArrayNode();
        stored.forEach((element) -> elements.add(node(element)));
        insertStep(pending.boardId(), seq, CHANGE, accountId, guestName, elements);
        if (seq % FRAME_EVERY == 0) {
            writeFrame(pending.boardId(), seq);
        }
    }

    /** What a board's history covers. */
    public Range range(UUID boardId) {
        record Bound(Long seq, Instant at) {
        }
        Bound first = this.jdbc.sql("""
                SELECT seq, at FROM board_history_frames WHERE board_id = ? ORDER BY seq LIMIT 1
                """)
            .param(boardId)
            .query((rs, row) -> new Bound(rs.getLong("seq"), rs.getTimestamp("at").toInstant()))
            .optional()
            .orElse(new Bound(null, null));
        Bound last = this.jdbc.sql("""
                SELECT seq, at FROM board_history_steps WHERE board_id = ? ORDER BY seq DESC LIMIT 1
                """)
            .param(boardId)
            .query((rs, row) -> new Bound(rs.getLong("seq"), rs.getTimestamp("at").toInstant()))
            .optional()
            .orElse(first);
        Map<UUID, String> people = new LinkedHashMap<>();
        this.jdbc.sql("""
                SELECT DISTINCT a.id, a.display_name FROM board_history_steps s JOIN accounts a ON a.id = s.account_id
                WHERE s.board_id = ? ORDER BY a.display_name
                """)
            .param(boardId)
            .query((rs, row) -> Map.entry(rs.getObject("id", UUID.class), rs.getString("display_name")))
            .list()
            .forEach((entry) -> people.put(entry.getKey(), entry.getValue()));
        return new Range(first.seq(), first.at(), last.seq(), last.at(), people);
    }

    /**
     * The newest frame at or before {@code from} and the steps after it up to {@code to}, at most
     * {@link #PAGE} of them. Null if the history has no frame that early.
     */
    public Page page(UUID boardId, long from, long to) {
        Frame frame = this.jdbc.sql("""
                SELECT seq, at, elements FROM board_history_frames WHERE board_id = ? AND seq <= ?
                ORDER BY seq DESC LIMIT 1
                """)
            .params(boardId, from)
            .query((rs, row) -> new Frame(rs.getLong("seq"), rs.getTimestamp("at").toInstant(),
                    (ArrayNode) JSON.readTree(rs.getString("elements"))))
            .optional()
            .orElse(null);
        if (frame == null) {
            return null;
        }
        List<Step> steps = steps(boardId, frame.seq(), Math.min(Math.max(to, from), frame.seq() + PAGE));
        return new Page(frame, steps);
    }

    private List<Step> steps(UUID boardId, long after, long upTo) {
        return this.jdbc.sql("""
                SELECT seq, kind, account_id, guest_name, at, elements FROM board_history_steps
                WHERE board_id = ? AND seq > ? AND seq <= ? ORDER BY seq
                """)
            .params(boardId, after, upTo)
            .query((rs, row) -> new Step(rs.getLong("seq"), rs.getString("kind"),
                    rs.getObject("account_id", UUID.class), rs.getString("guest_name"),
                    rs.getTimestamp("at").toInstant(),
                    (ArrayNode) JSON.readTree(rs.getString("elements"))))
            .list();
    }

    /**
     * Folds the steps of every board that are older than {@link #RETENTION} into a frame: the board as
     * it was after the newest of them becomes the history's start.
     * @return how many boards were folded
     */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.HOURS)
    @Transactional
    public int fold() {
        Timestamp cutoff = Timestamp.from(this.clock.instant().minus(RETENTION));
        record Cut(UUID boardId, long seq) {
        }
        List<Cut> cuts = this.jdbc.sql("""
                SELECT board_id, max(seq) AS seq FROM board_history_steps WHERE at < ? GROUP BY board_id
                """)
            .param(cutoff)
            .query((rs, row) -> new Cut(rs.getObject("board_id", UUID.class), rs.getLong("seq")))
            .list();
        for (Cut cut : cuts) {
            this.jdbc.sql("SELECT pg_advisory_xact_lock(?)").param(lockKey(cut.boardId())).query((rs, row) -> 1).list();
            Page page = page(cut.boardId(), cut.seq(), cut.seq());
            if (page == null) {
                continue;
            }
            Map<String, JsonNode> state = replay(page, cut.seq());
            ArrayNode elements = JSON.createArrayNode();
            state.values().forEach(elements::add);
            Instant at = page.steps().isEmpty() ? page.frame().at() : page.steps().getLast().at();
            this.jdbc.sql("""
                    INSERT INTO board_history_frames (board_id, seq, at, elements) VALUES (?, ?, ?, CAST(? AS jsonb))
                    ON CONFLICT (board_id, seq) DO NOTHING
                    """)
                .params(cut.boardId(), cut.seq(), Timestamp.from(at), JSON.writeValueAsString(elements))
                .update();
            this.jdbc.sql("DELETE FROM board_history_steps WHERE board_id = ? AND seq <= ?")
                .params(cut.boardId(), cut.seq())
                .update();
            this.jdbc.sql("DELETE FROM board_history_frames WHERE board_id = ? AND seq < ?")
                .params(cut.boardId(), cut.seq())
                .update();
        }
        if (!cuts.isEmpty()) {
            log.info("Folded the history of {} board(s) older than {} days.", cuts.size(), RETENTION.toDays());
        }
        return cuts.size();
    }

    /** The board after step {@code seq}, by element id, from a page that reaches it. */
    static Map<String, JsonNode> replay(Page page, long seq) {
        Map<String, JsonNode> state = new LinkedHashMap<>();
        page.frame().elements().forEach((element) -> state.put(element.get("id").asString(), element));
        for (Step step : page.steps()) {
            if (step.seq() > seq) {
                break;
            }
            if (GAP.equals(step.kind())) {
                state.clear();
            }
            step.elements().forEach((element) -> {
                if (element.path("deleted").asBoolean(false)) {
                    state.remove(element.get("id").asString());
                }
                else {
                    state.put(element.get("id").asString(), element);
                }
            });
        }
        return state;
    }

    private void writeFrame(UUID boardId, long seq) {
        this.jdbc.sql("""
                INSERT INTO board_history_frames (board_id, seq, at, elements) VALUES (?, ?, ?, CAST(? AS jsonb))
                ON CONFLICT (board_id, seq) DO NOTHING
                """)
            .params(boardId, seq, Timestamp.from(this.clock.instant()), JSON.writeValueAsString(live(boardId)))
            .update();
    }

    private void insertStep(UUID boardId, long seq, String kind, UUID accountId, String guestName,
            ArrayNode elements) {
        this.jdbc.sql("""
                INSERT INTO board_history_steps (board_id, seq, kind, account_id, guest_name, at, elements)
                VALUES (?, ?, ?, ?, ?, ?, CAST(? AS jsonb))
                """)
            .params(boardId, seq, kind, accountId, guestName, Timestamp.from(this.clock.instant()),
                    JSON.writeValueAsString(elements))
            .update();
    }

    /** The live elements of the board as stored now, the lowest first. */
    private ArrayNode live(UUID boardId) {
        ArrayNode elements = JSON.createArrayNode();
        this.jdbc.sql("""
                SELECT id, type, z, data FROM board_elements WHERE board_id = ? AND NOT deleted ORDER BY z, id
                """)
            .param(boardId)
            .query((rs, row) -> {
                ObjectNode element = JSON.createObjectNode();
                element.put("id", rs.getString("id"));
                element.put("type", rs.getString("type"));
                element.put("z", rs.getDouble("z"));
                element.set("data", JSON.readTree(rs.getString("data")));
                return element;
            })
            .list()
            .forEach(elements::add);
        return elements;
    }

    private static ObjectNode node(Element element) {
        ObjectNode node = JSON.createObjectNode();
        node.put("id", element.id().toString());
        node.put("type", element.type());
        node.put("z", element.z());
        node.set("data", element.data());
        if (element.deleted()) {
            node.put("deleted", true);
        }
        return node;
    }

    private static long lockKey(UUID boardId) {
        return boardId.getMostSignificantBits() ^ boardId.getLeastSignificantBits();
    }
}
