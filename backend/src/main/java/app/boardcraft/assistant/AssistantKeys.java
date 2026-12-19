package app.boardcraft.assistant;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * The API keys of AI providers: one for the whole server and at most one per
 * board. A key leaves this class only as {@link Key}, for calling the provider;
 * everything shown to people is {@link Stored}, which does not hold it.
 */
@Repository
public class AssistantKeys {

    /** The scope of the server's key; a board's key has the board's id as scope. */
    public static final String SERVER = "server";

    /** The scope of the server's speech service, which transcribes spoken requests (#329). */
    public static final String SPEECH = "speech";

    /** A key as the settings show it. */
    public record Stored(String scope, Provider provider, String address, String model, String lastFour) {
    }

    /**
     * A key ready for use. Never log it or put it into an answer.
     * @param address where an OpenAI-compatible service is reached; null for the others
     */
    public record Key(String scope, Provider provider, String address, String model, String secret) {

        public boolean ofServer() {
            return SERVER.equals(this.scope);
        }

        @Override
        public String toString() {
            return "Key[" + this.scope + ", " + this.provider + ", " + this.model + "]";
        }
    }

    private final JdbcClient jdbc;

    private final SecretBox box;

    private final Clock clock;

    AssistantKeys(JdbcClient jdbc, SecretBox box, Clock clock) {
        this.jdbc = jdbc;
        this.box = box;
        this.clock = clock;
    }

    public static String scope(UUID boardId) {
        return boardId.toString();
    }

    public Optional<Stored> stored(String scope) {
        return this.jdbc.sql("SELECT scope, provider, address, model, last_four FROM assistant_keys WHERE scope = ?")
            .param(scope)
            .query((rs, row) -> new Stored(rs.getString("scope"), Provider.of(rs.getString("provider")).orElseThrow(),
                    rs.getString("address"), rs.getString("model"), rs.getString("last_four")))
            .optional();
    }

    /** The key itself; empty when none is stored, or when it cannot be read with today's encryption key. */
    public Optional<Key> key(String scope) {
        if (!this.box.available()) {
            return Optional.empty();
        }
        return this.jdbc.sql("SELECT provider, address, model, secret FROM assistant_keys WHERE scope = ?")
            .param(scope)
            .query((rs, row) -> {
                try {
                    return Optional.of(new Key(scope, Provider.of(rs.getString("provider")).orElseThrow(),
                            rs.getString("address"), rs.getString("model"),
                            this.box.decrypt(scope, rs.getBytes("secret"))));
                }
                catch (IllegalStateException ex) {
                    return Optional.<Key>empty();
                }
            })
            .optional()
            .flatMap((key) -> key);
    }

    /** Stores a key in place of the one the scope had. */
    public void store(Key key, UUID by) {
        String secret = key.secret();
        String lastFour = secret.length() > 8 ? secret.substring(secret.length() - 4) : "";
        UUID boardId = key.ofServer() || SPEECH.equals(key.scope()) ? null : UUID.fromString(key.scope());
        this.jdbc.sql("""
                INSERT INTO assistant_keys (scope, board_id, provider, address, model, secret, last_four, set_by, set_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (scope) DO UPDATE SET provider = EXCLUDED.provider, address = EXCLUDED.address,
                    model = EXCLUDED.model, secret = EXCLUDED.secret, last_four = EXCLUDED.last_four,
                    set_by = EXCLUDED.set_by, set_at = EXCLUDED.set_at
                """)
            .params(key.scope(), boardId, key.provider().key(), key.address(), key.model(),
                    this.box.encrypt(key.scope(), secret), lastFour, by, Timestamp.from(this.clock.instant()))
            .update();
    }

    public boolean setModel(String scope, String model) {
        return this.jdbc.sql("UPDATE assistant_keys SET model = ? WHERE scope = ?").params(model, scope).update() > 0;
    }

    public boolean remove(String scope) {
        return this.jdbc.sql("DELETE FROM assistant_keys WHERE scope = ?").param(scope).update() > 0;
    }
}
