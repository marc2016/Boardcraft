package app.boardcraft.assistant;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Component;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.AssistantKeys.Stored;

/** Which key a board's assistant runs on: the board's own first, else the server's if it is for all boards. */
@Component
public class AssistantAccess {

    private final InstanceSettings instance;

    private final AssistantKeys keys;

    private final AssistantUsage usage;

    private final SecretBox box;

    AssistantAccess(InstanceSettings instance, AssistantKeys keys, AssistantUsage usage, SecretBox box) {
        this.instance = instance;
        this.keys = keys;
        this.usage = usage;
        this.box = box;
    }

    /** Whether the assistant is switched on for the server and for this board. */
    public boolean on(UUID boardId) {
        return this.instance.assistantEnabled() && this.usage.settings(boardId).enabled();
    }

    /** Whether owners can store a key for a board on this server. */
    public boolean boardKeys() {
        return this.instance.assistantBoardKeys() && this.box.available();
    }

    /** The key a request on this board would use, as the settings show it. */
    public Optional<Stored> stored(UUID boardId) {
        if (!this.box.available()) {
            return Optional.empty();
        }
        Optional<Stored> own = this.instance.assistantBoardKeys() ? this.keys.stored(AssistantKeys.scope(boardId))
                : Optional.empty();
        if (own.isPresent() || !this.instance.assistantForAllBoards()) {
            return own;
        }
        return this.keys.stored(AssistantKeys.SERVER);
    }

    /** The key a request on this board uses. */
    public Optional<Key> key(UUID boardId) {
        return stored(boardId).flatMap((stored) -> this.keys.key(stored.scope()));
    }
}
