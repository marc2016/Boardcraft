package app.boardcraft.assistant;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.function.Predicate;
import java.util.function.UnaryOperator;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.accounts.InstanceSettings;

/**
 * What a person and the assistant said on a board, kept for that person so
 * that it is there again in another tab and on another device. Each turn is
 * stored encrypted, as the panel shows it; nobody else can ask for it. At most
 * {@link #KEPT} turns are kept, and a conversation goes {@link #KEPT_FOR}
 * after its last turn.
 */
@Component
public class AssistantConversations {

    static final int KEPT = 40;

    static final Duration KEPT_FOR = Duration.ofDays(30);

    private static final Logger log = LoggerFactory.getLogger(AssistantConversations.class);

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final JdbcClient jdbc;

    private final SecretBox box;

    private final InstanceSettings instance;

    private final Clock clock;

    AssistantConversations(JdbcClient jdbc, SecretBox box, InstanceSettings instance, Clock clock) {
        this.jdbc = jdbc;
        this.box = box;
        this.instance = instance;
        this.clock = clock;
    }

    /** Whether conversations are kept on this server: the administrator's switch, and a key to encrypt them with. */
    public boolean keeping() {
        return this.box.available() && this.instance.assistantKeepsConversations();
    }

    /** The person's turns on the board, oldest first. What cannot be read any more is dropped. */
    @Transactional
    public List<ObjectNode> turns(UUID boardId, UUID accountId) {
        Optional<UUID> conversation = conversation(boardId, accountId);
        if (conversation.isEmpty()) {
            return List.of();
        }
        try {
            return read(conversation.get()).stream().map(Stored::turn).toList();
        }
        catch (IllegalStateException | JacksonException ex) {
            // Encrypted under a key this server no longer has: the conversation starts anew.
            log.warn("Dropping an assistant conversation that cannot be read: {}", ex.getMessage());
            clear(boardId, accountId);
            return List.of();
        }
    }

    /** Adds a turn at the end; turns beyond the newest {@link #KEPT} go. */
    @Transactional
    public void append(UUID boardId, UUID accountId, ObjectNode turn) {
        Instant now = this.clock.instant();
        // When it was said, for the panel to show (#358).
        turn.put("at", now.toString());
        UUID conversation = this.jdbc.sql("""
                INSERT INTO assistant_conversations (id, board_id, account_id, updated_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (board_id, account_id) DO UPDATE SET updated_at = EXCLUDED.updated_at
                RETURNING id
                """).params(UUID.randomUUID(), boardId, accountId, Timestamp.from(now)).query(UUID.class).single();
        long position = this.jdbc
            .sql("SELECT coalesce(max(position), 0) + 1 FROM assistant_turns WHERE conversation_id = ?")
            .param(conversation)
            .query(Long.class)
            .single();
        this.jdbc.sql("INSERT INTO assistant_turns (conversation_id, position, created_at, body) VALUES (?, ?, ?, ?)")
            .params(conversation, position, Timestamp.from(now), seal(conversation, position, turn))
            .update();
        this.jdbc.sql("DELETE FROM assistant_turns WHERE conversation_id = ? AND position <= ?")
            .params(conversation, position - KEPT)
            .update();
    }

    /** Changes the newest turn that fits, such as the one whose delete was confirmed. */
    @Transactional
    public void change(UUID boardId, UUID accountId, Predicate<ObjectNode> which, UnaryOperator<ObjectNode> change) {
        Optional<UUID> conversation = conversation(boardId, accountId);
        if (conversation.isEmpty()) {
            return;
        }
        List<Stored> turns;
        try {
            turns = read(conversation.get());
        }
        catch (IllegalStateException | JacksonException ex) {
            return;
        }
        for (Stored stored : turns.reversed()) {
            if (which.test(stored.turn())) {
                this.jdbc.sql("UPDATE assistant_turns SET body = ? WHERE conversation_id = ? AND position = ?")
                    .params(seal(conversation.get(), stored.position(), change.apply(stored.turn())),
                            conversation.get(), stored.position())
                    .update();
                return;
            }
        }
    }

    public void clear(UUID boardId, UUID accountId) {
        this.jdbc.sql("DELETE FROM assistant_conversations WHERE board_id = ? AND account_id = ?")
            .params(boardId, accountId)
            .update();
    }

    /** Deletes every conversation, when the administrator switches keeping off. */
    public int clearAll() {
        return this.jdbc.sql("DELETE FROM assistant_conversations").update();
    }

    /** Conversations nobody went on with for {@link #KEPT_FOR} go. */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.HOURS)
    public int purge() {
        int gone = this.jdbc.sql("DELETE FROM assistant_conversations WHERE updated_at < ?")
            .param(Timestamp.from(this.clock.instant().minus(KEPT_FOR)))
            .update();
        if (gone > 0) {
            log.info("Deleted {} assistant conversations older than {} days", gone, KEPT_FOR.toDays());
        }
        return gone;
    }

    private record Stored(long position, ObjectNode turn) {
    }

    private Optional<UUID> conversation(UUID boardId, UUID accountId) {
        return this.jdbc.sql("SELECT id FROM assistant_conversations WHERE board_id = ? AND account_id = ?")
            .params(boardId, accountId)
            .query(UUID.class)
            .optional();
    }

    private List<Stored> read(UUID conversation) {
        List<Stored> turns = new ArrayList<>();
        this.jdbc.sql("SELECT position, body FROM assistant_turns WHERE conversation_id = ? ORDER BY position")
            .param(conversation)
            .query((row) -> {
                long position = row.getLong("position");
                String json = this.box.decrypt(scope(conversation, position), row.getBytes("body"));
                turns.add(new Stored(position, (ObjectNode) JSON.readTree(json)));
            });
        return turns;
    }

    private byte[] seal(UUID conversation, long position, ObjectNode turn) {
        return this.box.encrypt(scope(conversation, position), JSON.writeValueAsString(turn));
    }

    /** A turn only decrypts where it was written, so a row moved to another conversation is worthless. */
    private static String scope(UUID conversation, long position) {
        return "assistant-turn:" + conversation + ":" + position;
    }
}
