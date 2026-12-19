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

    /** The transcription models of the providers whose chat key also transcribes. */
    static final String OPENAI_SPEECH = "gpt-4o-mini-transcribe";

    static final String MISTRAL_SPEECH = "voxtral-mini-latest";

    /** Whether spoken requests can be transcribed for this board (#329). */
    public boolean hears(UUID boardId) {
        return stored(boardId).map((stored) -> own(stored.provider())).orElse(false)
                || (this.box.available() && this.keys.stored(AssistantKeys.SPEECH).isPresent());
    }

    /**
     * The key that transcribes for this board: the assistant's own where its provider takes speech, else the
     * server's speech service. Its model is the one that transcribes.
     */
    public Optional<Key> speech(UUID boardId) {
        Optional<Key> own = key(boardId).filter((key) -> own(key.provider()))
            .map((key) -> new Key(key.scope(), key.provider(), key.address(), switch (key.provider()) {
                case OPENAI -> OPENAI_SPEECH;
                case MISTRAL -> MISTRAL_SPEECH;
                default -> key.model();
            }, key.secret()));
        return own.isPresent() ? own : this.keys.key(AssistantKeys.SPEECH);
    }

    private static boolean own(Provider provider) {
        return provider == Provider.GEMINI || provider == Provider.OPENAI || provider == Provider.MISTRAL;
    }

    /** The key a request on this board uses. */
    public Optional<Key> key(UUID boardId) {
        return stored(boardId).flatMap((stored) -> this.keys.key(stored.scope()));
    }
}
