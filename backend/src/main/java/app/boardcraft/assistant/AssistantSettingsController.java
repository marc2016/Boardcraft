package app.boardcraft.assistant;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.AdminLog;
import app.boardcraft.accounts.AdminLog.Action;
import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.assistant.AssistantFailure.Code;
import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.AssistantKeys.Stored;
import app.boardcraft.assistant.AssistantUsage.BoardSettings;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/**
 * The settings of the assistant: a board's own key and limits for its owners
 * under {@code /api/boards/{id}/assistant}, and the server's key, switches and
 * limit for administrators under {@code /api/admin/assistant}, which the
 * security configuration keeps for administrators. No answer holds a key.
 */
@RestController
class AssistantSettingsController {

    static final int MAX_KEY = 500;

    static final int MAX_MODEL = 200;

    /** A stored key as the settings show it: never the key itself. */
    record KeyView(String provider, String address, String model, String lastFour) {

        static KeyView of(Stored stored) {
            return new KeyView(stored.provider().key(), stored.address(), stored.model(), stored.lastFour());
        }
    }

    /**
     * @param canChange whether the person is an owner
     * @param boardKeys whether boards may store keys of their own on this server
     * @param encryption whether the server can store keys at all
     * @param serverKey whether the board uses the server's key while it has none of its own
     */
    record BoardView(boolean enabled, int personLimit, int boardLimit, int usedToday, KeyView key, boolean canChange,
            boolean boardKeys, boolean encryption, boolean serverKey) {
    }

    record BoardChange(Boolean enabled, Integer personLimit, Integer boardLimit) {
    }

    record AdminView(boolean enabled, boolean boardKeys, boolean forAllBoards, int dailyLimit, boolean encryption,
            KeyView key, AssistantUsage.Month month, boolean readsImages, boolean keepConversations, KeyView speech) {
    }

    record AdminChange(Boolean enabled, Boolean boardKeys, Boolean forAllBoards, Integer dailyLimit,
            Boolean readsImages, Boolean keepConversations) {
    }

    record NewKey(String provider, String key, String address, String model) {
    }

    record ModelChoice(String model) {
    }

    record Models(List<String> models, String suggested) {
    }

    private final BoardAccess access;

    private final AssistantKeys keys;

    private final AssistantUsage usage;

    private final AssistantModels models;

    private final InstanceSettings instance;

    private final SecretBox box;

    private final AssistantConversations conversations;

    private final AdminLog log;

    private final Transcriber transcriber;

    AssistantSettingsController(BoardAccess access, AssistantKeys keys, AssistantUsage usage, AssistantModels models,
            InstanceSettings instance, SecretBox box, AdminLog log, AssistantConversations conversations,
            Transcriber transcriber) {
        this.transcriber = transcriber;
        this.conversations = conversations;
        this.access = access;
        this.keys = keys;
        this.usage = usage;
        this.models = models;
        this.instance = instance;
        this.box = box;
        this.log = log;
    }

    // ---- A board ---------------------------------------------------------------------

    @GetMapping("/api/boards/{id}/assistant/settings")
    BoardView board(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        Role role = this.access.require(id, principal.id(), Role.EDITOR).role();
        requireOn();
        return boardView(id, role == Role.OWNER);
    }

    @PutMapping("/api/boards/{id}/assistant/settings")
    BoardView changeBoard(@PathVariable UUID id, @RequestBody BoardChange change,
            @AuthenticationPrincipal AccountPrincipal principal) {
        // Switching the assistant off and its limits do not depend on boards storing keys.
        this.access.require(id, principal.id(), Role.OWNER);
        requireOn();
        BoardSettings now = this.usage.settings(id);
        this.usage.set(id, new BoardSettings(change.enabled() != null ? change.enabled() : now.enabled(),
                change.personLimit() != null ? limit(change.personLimit()) : now.personLimit(),
                change.boardLimit() != null ? limit(change.boardLimit()) : now.boardLimit()));
        return boardView(id, true);
    }

    /** Asks the provider with a key that is not stored yet: proves the key and gives the models to choose from. */
    @PostMapping("/api/boards/{id}/assistant/key/check")
    Models checkBoardKey(@PathVariable UUID id, @RequestBody NewKey body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        owner(id, principal);
        return models(key(AssistantKeys.scope(id), body, false, false));
    }

    @PutMapping("/api/boards/{id}/assistant/key")
    BoardView storeBoardKey(@PathVariable UUID id, @RequestBody NewKey body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        owner(id, principal);
        Key key = key(AssistantKeys.scope(id), body, false, true);
        models(key);
        this.keys.store(key, principal.id());
        return boardView(id, true);
    }

    @GetMapping("/api/boards/{id}/assistant/models")
    Models boardModels(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        owner(id, principal);
        return models(this.keys.key(AssistantKeys.scope(id)).orElseThrow(ApiException::notFound));
    }

    @PutMapping("/api/boards/{id}/assistant/model")
    BoardView boardModel(@PathVariable UUID id, @RequestBody ModelChoice body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        owner(id, principal);
        if (!this.keys.setModel(AssistantKeys.scope(id), model(body.model()))) {
            throw ApiException.notFound();
        }
        return boardView(id, true);
    }

    @DeleteMapping("/api/boards/{id}/assistant/key")
    BoardView removeBoardKey(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        this.access.require(id, principal.id(), Role.OWNER);
        requireOn();
        this.keys.remove(AssistantKeys.scope(id));
        return boardView(id, true);
    }

    private void owner(UUID id, AccountPrincipal principal) {
        this.access.require(id, principal.id(), Role.OWNER);
        requireOn();
        if (!this.instance.assistantBoardKeys()) {
            throw ApiException.forbidden("board_keys_off", "Boards cannot store keys of their own on this server.");
        }
    }

    private void requireOn() {
        if (!this.instance.assistantEnabled()) {
            throw ApiException.notFound();
        }
    }

    private BoardView boardView(UUID id, boolean owner) {
        BoardSettings settings = this.usage.settings(id);
        Optional<Stored> own = this.keys.stored(AssistantKeys.scope(id));
        boolean serverKey = this.box.available() && this.instance.assistantForAllBoards()
                && this.keys.stored(AssistantKeys.SERVER).isPresent();
        return new BoardView(settings.enabled(), settings.personLimit(), settings.boardLimit(),
                this.usage.onBoardToday(id), own.map(KeyView::of).orElse(null), owner,
                this.instance.assistantBoardKeys(), this.box.available(), serverKey);
    }

    // ---- The server ------------------------------------------------------------------

    @GetMapping("/api/admin/assistant")
    AdminView admin() {
        return new AdminView(this.instance.assistantEnabled(), this.instance.assistantBoardKeys(),
                this.instance.assistantForAllBoards(), this.instance.assistantDailyLimit(), this.box.available(),
                this.keys.stored(AssistantKeys.SERVER).map(KeyView::of).orElse(null), this.usage.serverMonth(),
                this.instance.assistantOwnReadsImages(), this.instance.assistantKeepsConversations(),
                this.keys.stored(AssistantKeys.SPEECH).map(KeyView::of).orElse(null));
    }

    @PutMapping("/api/admin/assistant")
    AdminView changeAdmin(@RequestBody AdminChange change, @AuthenticationPrincipal AccountPrincipal principal) {
        Map<String, Object> changed = new LinkedHashMap<>();
        if (change.enabled() != null && change.enabled() != this.instance.assistantEnabled()) {
            this.instance.setAssistantEnabled(change.enabled());
            changed.put("assistantEnabled", change.enabled());
        }
        if (change.boardKeys() != null && change.boardKeys() != this.instance.assistantBoardKeys()) {
            this.instance.setAssistantBoardKeys(change.boardKeys());
            changed.put("assistantBoardKeys", change.boardKeys());
        }
        if (change.forAllBoards() != null && change.forAllBoards() != this.instance.assistantForAllBoards()) {
            this.instance.setAssistantForAllBoards(change.forAllBoards());
            changed.put("assistantForAllBoards", change.forAllBoards());
        }
        if (change.dailyLimit() != null && change.dailyLimit() != this.instance.assistantDailyLimit()) {
            this.instance.setAssistantDailyLimit(limit(change.dailyLimit()));
            changed.put("assistantDailyLimit", change.dailyLimit());
        }
        if (change.readsImages() != null && change.readsImages() != this.instance.assistantOwnReadsImages()) {
            this.instance.setAssistantOwnReadsImages(change.readsImages());
            changed.put("assistantOwnReadsImages", change.readsImages());
        }
        if (change.keepConversations() != null
                && change.keepConversations() != this.instance.assistantKeepsConversations()) {
            this.instance.setAssistantKeepsConversations(change.keepConversations());
            changed.put("assistantKeepConversations", change.keepConversations());
            if (!change.keepConversations()) {
                // Switched off means nothing is kept, also not what was kept until now.
                changed.put("assistantConversationsDeleted", this.conversations.clearAll());
            }
        }
        if (!changed.isEmpty()) {
            this.log.record(principal.id(), Action.SETTINGS, null, changed);
        }
        return admin();
    }

    @PostMapping("/api/admin/assistant/key/check")
    Models checkServerKey(@RequestBody NewKey body) {
        return models(key(AssistantKeys.SERVER, body, true, false));
    }

    @PutMapping("/api/admin/assistant/key")
    AdminView storeServerKey(@RequestBody NewKey body, @AuthenticationPrincipal AccountPrincipal principal) {
        Key key = key(AssistantKeys.SERVER, body, true, true);
        models(key);
        this.keys.store(key, principal.id());
        // Who stored a key of which provider, never the key.
        this.log.record(principal.id(), Action.SETTINGS, null, Map.of("assistantKey", key.provider().key()));
        return admin();
    }

    @GetMapping("/api/admin/assistant/models")
    Models serverModels() {
        return models(this.keys.key(AssistantKeys.SERVER).orElseThrow(ApiException::notFound));
    }

    @PutMapping("/api/admin/assistant/model")
    AdminView serverModel(@RequestBody ModelChoice body, @AuthenticationPrincipal AccountPrincipal principal) {
        String model = model(body.model());
        if (!this.keys.setModel(AssistantKeys.SERVER, model)) {
            throw ApiException.notFound();
        }
        this.log.record(principal.id(), Action.SETTINGS, null, Map.of("assistantModel", model));
        return admin();
    }

    @DeleteMapping("/api/admin/assistant/key")
    ResponseEntity<AdminView> removeServerKey(@AuthenticationPrincipal AccountPrincipal principal) {
        if (this.keys.remove(AssistantKeys.SERVER)) {
            this.log.record(principal.id(), Action.SETTINGS, null, Map.of("assistantKey", "removed"));
        }
        return ResponseEntity.ok(admin());
    }

    // ---- The speech service (#329) ----------------------------------------------------

    /** Half a second of silence, to try a speech service with. */
    private static final byte[] SILENCE = silence();

    @PutMapping("/api/admin/assistant/speech")
    AdminView storeSpeech(@RequestBody NewKey body, @AuthenticationPrincipal AccountPrincipal principal) {
        Key key = key(AssistantKeys.SPEECH, body, true, true);
        if (key.provider() == Provider.ANTHROPIC || key.provider() == Provider.OPENROUTER) {
            throw ApiException.badRequest("invalid_provider", "This provider does not transcribe speech.");
        }
        try {
            this.transcriber.transcribe(key, SILENCE, null);
        }
        catch (AssistantFailure ex) {
            throw switch (ex.code()) {
                case KEY_REFUSED -> ApiException.badRequest("key_refused", "The provider refused this key.");
                case MODEL_REFUSED -> ApiException.badRequest("model_refused",
                        "The provider does not transcribe with this model.");
                default -> new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY, "provider_unreachable",
                        "The provider could not be asked. Try again in a moment.");
            };
        }
        this.keys.store(key, principal.id());
        this.log.record(principal.id(), Action.SETTINGS, null, Map.of("assistantSpeech", key.provider().key()));
        return admin();
    }

    @DeleteMapping("/api/admin/assistant/speech")
    AdminView removeSpeech(@AuthenticationPrincipal AccountPrincipal principal) {
        if (this.keys.remove(AssistantKeys.SPEECH)) {
            this.log.record(principal.id(), Action.SETTINGS, null, Map.of("assistantSpeech", "removed"));
        }
        return admin();
    }

    private static byte[] silence() {
        int samples = 8_000;
        java.nio.ByteBuffer wav = java.nio.ByteBuffer.allocate(44 + samples * 2).order(java.nio.ByteOrder.LITTLE_ENDIAN);
        wav.put("RIFF".getBytes(java.nio.charset.StandardCharsets.US_ASCII)).putInt(36 + samples * 2);
        wav.put("WAVEfmt ".getBytes(java.nio.charset.StandardCharsets.US_ASCII)).putInt(16);
        wav.putShort((short) 1).putShort((short) 1).putInt(16_000).putInt(32_000).putShort((short) 2).putShort((short) 16);
        wav.put("data".getBytes(java.nio.charset.StandardCharsets.US_ASCII)).putInt(samples * 2);
        return wav.array();
    }

    // ---- Shared ----------------------------------------------------------------------

    /**
     * A key as somebody typed it, checked for its form.
     * @param ownAddress whether an address of an own server may be given; only administrators may, because the
     * server sends requests to it
     * @param withModel whether a model has to be named
     */
    private Key key(String scope, NewKey body, boolean ownAddress, boolean withModel) {
        if (!this.box.available()) {
            throw ApiException.conflict("no_encryption_key",
                    "The server cannot store keys: BOARDCRAFT_ENCRYPTION_KEY is not set.");
        }
        Provider provider = Provider.of(body.provider() != null ? body.provider() : "")
            .filter((given) -> ownAddress || given != Provider.CUSTOM)
            .orElseThrow(() -> ApiException.badRequest("invalid_provider", "Choose a provider."));
        String secret = body.key() != null ? body.key().strip() : "";
        if (secret.length() > MAX_KEY || (secret.isEmpty() && provider != Provider.CUSTOM)) {
            throw ApiException.badRequest("invalid_key", "Enter the API key.");
        }
        String address = provider == Provider.CUSTOM ? address(body.address()) : null;
        return new Key(scope, provider, address, withModel ? model(body.model()) : "", secret);
    }

    private static String address(String given) {
        String address = given != null ? given.strip() : "";
        while (address.endsWith("/")) {
            address = address.substring(0, address.length() - 1);
        }
        try {
            URI uri = new URI(address);
            boolean web = "http".equals(uri.getScheme()) || "https".equals(uri.getScheme());
            if (web && uri.getHost() != null && uri.getUserInfo() == null && uri.getQuery() == null
                    && uri.getFragment() == null && address.length() <= 500) {
                return address;
            }
        }
        catch (URISyntaxException ex) {
            // Refused below.
        }
        throw ApiException.badRequest("invalid_address",
                "Enter the address of the server's OpenAI API, such as http://ollama:11434/v1.");
    }

    private static String model(String given) {
        String model = given != null ? given.strip() : "";
        if (model.isEmpty() || model.length() > MAX_MODEL || !model.matches("[\\w.:/@-]+")) {
            throw ApiException.badRequest("invalid_model", "Choose a model.");
        }
        return model;
    }

    private static int limit(int limit) {
        if (limit < 0 || limit > InstanceSettings.MAX_ASSISTANT_LIMIT) {
            throw ApiException.badRequest("invalid_limit",
                    "A limit is a number from 0 to %d.".formatted(InstanceSettings.MAX_ASSISTANT_LIMIT));
        }
        return limit;
    }

    private Models models(Key key) {
        try {
            List<String> list = this.models.models(key);
            return new Models(list, this.models.suggested(key.provider(), list));
        }
        catch (AssistantFailure ex) {
            if (ex.code() == Code.KEY_REFUSED) {
                throw ApiException.badRequest("key_refused", "The provider refused this key.");
            }
            throw new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY, "provider_unreachable",
                    "The provider could not be asked. Try again in a moment.");
        }
    }
}
