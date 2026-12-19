package app.boardcraft.assistant;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.assistant.AssistantKeys.Key;
import app.boardcraft.assistant.AssistantKeys.Stored;
import app.boardcraft.assistant.AssistantRuns.Ask;
import app.boardcraft.assistant.AssistantRuns.Outcome;
import app.boardcraft.assistant.AssistantRuns.Turn;
import app.boardcraft.boards.Board;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.mcp.Bearer;
import app.boardcraft.mcp.BoardToolCatalog;
import app.boardcraft.mcp.BoardToolCatalog.BoardTool;
import app.boardcraft.mcp.BoardTools;
import app.boardcraft.mcp.RateWindows;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/**
 * The assistant of a board: whether it is there for the person, a request
 * answered as a stream of events, and the confirmation of a large delete. For
 * people with an account only; guests who joined by link have none and are
 * refused before they get here.
 */
@RestController
@RequestMapping("/api/boards/{id}/assistant")
class BoardAssistantController {

    static final int MAX_TEXT = 4_000;

    static final int MAX_TURNS = 10;

    static final int MAX_IDS = 200;

    /** A sign of life this often keeps proxies from cutting a stream that is silent while the model thinks. */
    private static final long BEAT_MILLIS = 15_000;

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(BoardAssistantController.class);

    /**
     * What the board screen needs to show the button and the panel.
     * @param available whether a request can be sent
     * @param write whether the assistant may change the board for this person
     * @param setUp whether this person can make it available by storing a key in the board settings
     * @param provider the provider that gets the board's content; null for an own server
     * @param address the address of an own server
     * @param images whether pictures can go with a request
     * @param kept whether the server keeps the person's conversation; otherwise it lives in the tab
     */
    record Availability(boolean available, boolean write, boolean setUp, String provider, String address,
            boolean images, boolean kept, boolean voice) {
    }

    /** The person's own conversation on the board, as the panel shows it. */
    record Conversation(boolean kept, List<ObjectNode> turns) {
    }

    record View(double x, double y, double w, double h) {
    }

    record HistoryTurn(String role, String text) {
    }

    record Request(String request, String text, List<String> selection, View view, List<String> lastChanged,
            List<HistoryTurn> history, String connection, List<String> images, String kind, List<String> grants,
            Boolean continues, String answering) {
    }

    record Confirmation(String request, String token, List<String> ids) {
    }

    record Deleted(int deleted) {
    }

    record Transcription(String text) {
    }

    /** The languages of the interface, which a recording is probably spoken in. */
    private static final Set<String> LANGUAGES = Set.of("en", "de", "fr", "es", "it", "nl", "pl", "pt");

    /** Transcriptions a person gets in ten minutes. */
    static final int TRANSCRIPTIONS = 30;

    private final BoardAccess access;

    private final AssistantAccess assistant;

    private final AssistantUsage usage;

    private final AssistantRuns runs;

    private final DeleteTokens tokens;

    private final BoardToolCatalog catalog;

    private final InstanceSettings instance;

    private final AssistantConversations conversations;

    private final GrantTokens grants;

    private final Transcriber transcriber;

    private final RateWindows spoken;

    /** Who has a request running on which board, on this instance. */
    private final Set<String> running = ConcurrentHashMap.newKeySet();

    BoardAssistantController(BoardAccess access, AssistantAccess assistant, AssistantUsage usage, AssistantRuns runs,
            DeleteTokens tokens, BoardToolCatalog catalog, InstanceSettings instance,
            AssistantConversations conversations, GrantTokens grants, Transcriber transcriber, Clock clock) {
        this.transcriber = transcriber;
        this.spoken = new RateWindows(clock, Duration.ofMinutes(10), TRANSCRIPTIONS);
        this.conversations = conversations;
        this.grants = grants;
        this.access = access;
        this.assistant = assistant;
        this.usage = usage;
        this.runs = runs;
        this.tokens = tokens;
        this.catalog = catalog;
        this.instance = instance;
    }

    @GetMapping
    Availability availability(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        Board board = this.access.require(id, principal.id(), Role.VIEWER);
        if (!this.assistant.on(id)) {
            // An owner can switch the board's assistant on again, but only where the server offers it.
            return new Availability(false, false, false, null, null, false, false, false);
        }
        Optional<Stored> key = this.assistant.stored(id);
        boolean owner = board.role() == Role.OWNER;
        return new Availability(key.isPresent(), board.role().atLeast(Role.EDITOR),
                key.isEmpty() && owner && this.assistant.boardKeys(),
                key.map((stored) -> stored.provider().label()).orElse(null),
                key.filter((stored) -> stored.provider() == Provider.CUSTOM).map(Stored::address).orElse(null),
                key.map((stored) -> sees(stored.provider())).orElse(false), this.conversations.keeping(),
                key.isPresent() && this.assistant.hears(id));
    }

    /** Whether the model behind a key is shown pictures: an own server only where the administrator said so. */
    private boolean sees(Provider provider) {
        return provider != Provider.CUSTOM || this.instance.assistantOwnReadsImages();
    }

    @PostMapping
    ResponseEntity<SseEmitter> ask(@PathVariable UUID id, @RequestBody Request body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Board board = this.access.require(id, principal.id(), Role.VIEWER);
        if (!this.assistant.on(id)) {
            throw ApiException.notFound();
        }
        Key key = this.assistant.key(id)
            .orElseThrow(() -> ApiException.conflict("no_key", "No API key is stored for the assistant of this board."));
        boolean sees = sees(key.provider());
        if (!sees && body.images() != null && !body.images().isEmpty()) {
            throw ApiException.conflict("no_images", "The model of this board does not read pictures.");
        }
        boolean keeping = this.conversations.keeping();
        // Where conversations are kept, what was said before is what the server holds, not what the browser says.
        // The other boards the person allowed in this conversation: only what this server signed for them counts.
        Map<UUID, Boolean> allowed = new java.util.HashMap<>();
        if (body.grants() != null) {
            body.grants().stream().limit(50).forEach((token) -> this.grants.read(token, principal.id(), id)
                .ifPresent((grant) -> allowed.merge(grant.board(), grant.write(), Boolean::logicalOr)));
        }
        Ask ask = ask(body, sees, keeping ? this.conversations.turns(id, principal.id()) : null, allowed);
        // After a tap on Allow the same request comes again: it is one turn of the person, not two.
        boolean continues = Boolean.TRUE.equals(body.continues());
        String slot = principal.id() + "|" + id;
        if (!this.running.add(slot)) {
            throw ApiException.conflict("assistant_busy", "A request of yours is still running on this board.");
        }
        SseEmitter emitter;
        try {
            AssistantUsage.BoardSettings settings = this.usage.settings(id);
            AssistantUsage.Refusal refusal = this.usage.take(principal.id(), id, key.ofServer(),
                    key.ofServer() ? this.instance.assistantDailyLimit() : settings.personLimit(),
                    settings.boardLimit());
            if (refusal != null) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                        refusal == AssistantUsage.Refusal.BOARD ? "board_limit_reached" : "limit_reached",
                        "Today's limit of requests to the assistant is reached.");
            }
            emitter = new SseEmitter(AssistantRuns.MAX_TIME.toMillis() + 60_000);
        }
        catch (RuntimeException ex) {
            this.running.remove(slot);
            throw ex;
        }
        Stream stream = new Stream(emitter);
        if (keeping && !continues) {
            ObjectNode said = JSON.createObjectNode().put("id", ask.request() + "-ask").put("role", "user")
                .put("text", ask.text());
            if (body.answering() != null && body.answering().length() <= 64) {
                // The answer to a question the assistant asked back (#359).
                said.put("answers", body.answering());
            }
            if (!ask.pictures().isEmpty()) {
                said.put("pictures", ask.pictures().size());
            }
            this.conversations.append(id, principal.id(), said);
        }
        Thread.ofVirtual().name("assistant-" + ask.request()).start(() -> {
            Thread beat = Thread.ofVirtual().start(() -> stream.beat());
            ObjectNode answer = JSON.createObjectNode().put("id", ask.request()).put("role", "assistant");
            if (ask.kind() != null) {
                // The panel offers what fits an answer of this kind, also after a reload.
                answer.put("kind", ask.kind());
            }
            String state = "failed";
            try {
                Outcome outcome = this.runs.run(board, principal.id(), key, ask, stream);
                outcome.changed().forEach((element) -> answer.withArray("changed").add(element.toString()));
                if (!outcome.confirm().isEmpty()) {
                    answer.putObject("confirm").put("request", ask.request()).put("count", outcome.confirm().size())
                        .put("state", "open");
                }
                for (AssistantRuns.Wanted wanted : outcome.wanted()) {
                    String mode = wanted.write() ? "write" : "read";
                    answer.withArray("grants").addObject().put("board", wanted.board().toString())
                        .put("name", wanted.name()).put("mode", mode).put("state", "open");
                    stream.send("grant", JSON.createObjectNode().put("board", wanted.board().toString())
                        .put("name", wanted.name()).put("mode", mode)
                        .put("token", this.grants.token(principal.id(), id, wanted.board(), wanted.write())));
                }
                for (AssistantRuns.Reached reached : outcome.reached()) {
                    answer.withArray("boards").addObject().put("id", reached.board().toString())
                        .put("name", reached.name()).put("did", reached.did());
                    ObjectNode told = JSON.createObjectNode().put("id", reached.board().toString())
                        .put("name", reached.name()).put("did", reached.did());
                    if (reached.did().equals("created")) {
                        // A board made here is the person's own and empty: later requests may copy to it.
                        told.put("token", this.grants.token(principal.id(), id, reached.board(), true));
                    }
                    stream.send("board", told);
                }
                if (outcome.failure() != null) {
                    answer.put("code", outcome.failure().key());
                }
                else {
                    state = outcome.stopped() ? "stopped" : "done";
                }
                this.usage.tokens(principal.id(), id, key.ofServer(), outcome.inputTokens(), outcome.outputTokens());
                if (!outcome.confirm().isEmpty()) {
                    ObjectNode confirm = JSON.createObjectNode().put("count", outcome.confirm().size())
                        .put("token", this.tokens.token(id, principal.id(), outcome.confirm()));
                    outcome.confirm().forEach((element) -> confirm.withArray("ids").add(element.toString()));
                    stream.send("confirm", confirm);
                }
                if (outcome.question() != null) {
                    answer.set("question", outcome.question().deepCopy());
                    stream.send("question", outcome.question());
                }
                if (outcome.failure() != null) {
                    stream.send("error", JSON.createObjectNode().put("code", outcome.failure().key()));
                }
                else {
                    ObjectNode done = JSON.createObjectNode().put("request", ask.request())
                        .put("stopped", outcome.stopped());
                    done.putObject("usage").put("input", outcome.inputTokens()).put("output", outcome.outputTokens());
                    stream.send("done", done);
                }
            }
            finally {
                if (keeping) {
                    try {
                        if (state.equals("failed") && !answer.has("code")) {
                            answer.put("code", "failed");
                        }
                        answer.put("text", stream.said()).put("state", state).set("steps", stream.steps());
                        this.conversations.append(id, principal.id(), answer);
                    }
                    catch (RuntimeException ex) {
                        // The board is gone, or the person with it: then nothing is left to keep.
                    }
                }
                this.running.remove(slot);
                beat.interrupt();
                stream.close();
            }
        });
        return ResponseEntity.ok()
            // nginx in front of /api would otherwise collect the answer and deliver it at the end.
            .header("X-Accel-Buffering", "no")
            .cacheControl(CacheControl.noStore())
            .body(emitter);
    }

    /** The tap on "Delete": deletes exactly the elements the assistant asked for, without asking the model again. */
    /**
     * What a person said, as text for the request field (#329). The recording is passed to the provider that
     * transcribes and kept nowhere; nothing of it is logged.
     */
    @PostMapping(path = "/transcription", consumes = "audio/wav")
    Transcription transcribe(@PathVariable UUID id, @RequestParam(required = false) String language,
            HttpServletRequest request, @AuthenticationPrincipal AccountPrincipal principal) throws IOException {
        this.access.require(id, principal.id(), Role.VIEWER);
        if (!this.assistant.on(id) || this.assistant.key(id).isEmpty()) {
            throw ApiException.notFound();
        }
        Key key = this.assistant.speech(id)
            .orElseThrow(() -> ApiException.conflict("no_voice", "Spoken requests are not set up for this board."));
        byte[] audio = request.getInputStream().readNBytes(Speech.MAX_BYTES + 1);
        Speech.seconds(audio);
        long wait = this.spoken.take(principal.id().toString(), 1);
        if (wait > 0) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "voice_limit_reached",
                    "Too many recordings in a short time. Try again in a few minutes.", wait);
        }
        try {
            String text = this.transcriber.transcribe(key, audio,
                    language != null && LANGUAGES.contains(language) ? language : null);
            return new Transcription(text.length() > MAX_TEXT ? text.substring(0, MAX_TEXT) : text);
        }
        catch (AssistantFailure ex) {
            // Which kind of failure, never what was said.
            log.warn("Transcribing failed on board {}: {}", id, ex.code().key());
            throw switch (ex.code()) {
                case KEY_REFUSED, MODEL_REFUSED -> new ApiException(HttpStatus.BAD_GATEWAY, "voice_refused",
                        "The speech provider refused the key or the model.");
                default -> new ApiException(HttpStatus.BAD_GATEWAY, "voice_failed",
                        "The recording could not be transcribed. Try again in a moment.");
            };
        }
    }

    @PostMapping("/confirm")
    Deleted confirm(@PathVariable UUID id, @RequestBody Confirmation body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        this.access.require(id, principal.id(), Role.EDITOR);
        if (!this.assistant.on(id)) {
            throw ApiException.notFound();
        }
        List<UUID> ids = ids(body.ids(), 5_000);
        if (ids.isEmpty() || !this.tokens.valid(body.token(), id, principal.id(), ids)) {
            throw ApiException.badRequest("invalid_confirmation", "This confirmation is not valid any more. Ask again.");
        }
        BoardTool delete = this.catalog.forBoard(id)
            .stream()
            .filter((tool) -> tool.name().equals("delete_elements"))
            .findFirst()
            .orElseThrow();
        Bearer bearer = Bearer.inApp(principal.id(), true, request(body.request()), "");
        int deleted = 0;
        try {
            for (int from = 0; from < ids.size(); from += MAX_IDS) {
                ObjectNode args = JSON.createObjectNode();
                ids.subList(from, Math.min(ids.size(), from + MAX_IDS))
                    .forEach((element) -> args.withArray("ids").add(element.toString()));
                deleted += delete.call(bearer, args).path("deleted").size();
            }
        }
        catch (BoardTools.ToolError ex) {
            throw ApiException.conflict("delete_refused", ex.getMessage());
        }
        if (this.conversations.keeping()) {
            int count = deleted;
            String request = bearer.request();
            this.conversations.change(id, principal.id(),
                    (turn) -> request.equals(turn.path("confirm").path("request").asString("")), (turn) -> {
                        ((ObjectNode) turn.get("confirm")).put("state", "deleted").put("deleted", count);
                        return turn;
                    });
        }
        return new Deleted(deleted);
    }

    /** What the person and the assistant said on this board. Only ever the conversation of the person who asks. */
    @GetMapping("/conversation")
    Conversation conversation(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        this.access.require(id, principal.id(), Role.VIEWER);
        if (!this.conversations.keeping()) {
            return new Conversation(false, List.of());
        }
        List<ObjectNode> turns = this.conversations.turns(id, principal.id());
        settleQuestions(turns);
        for (ObjectNode turn : turns) {
            // What the next request needs of a turn, not what the panel shows.
            turn.remove("changed");
            if ("open".equals(turn.path("confirm").path("state").asString(""))) {
                // The confirmation was for the tab that asked; elsewhere the person asks again.
                ((ObjectNode) turn.get("confirm")).put("state", "expired");
            }
            // The same holds for the question about another board.
            turn.path("grants").forEach((grant) -> ((ObjectNode) grant).put("state", "expired"));
        }
        return new Conversation(true, turns);
    }

    @DeleteMapping("/conversation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void clear(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        this.access.require(id, principal.id(), Role.VIEWER);
        this.conversations.clear(id, principal.id());
    }

    private static Ask ask(Request body, boolean sees, List<ObjectNode> kept, Map<UUID, Boolean> grants) {
        String text = body.text() != null ? body.text().strip() : "";
        if (text.isEmpty() || text.length() > MAX_TEXT) {
            throw ApiException.badRequest("invalid_text",
                    "A request to the assistant has 1 to %d characters.".formatted(MAX_TEXT));
        }
        List<Turn> history = new ArrayList<>();
        List<String> lastChanged = body.lastChanged();
        if (kept != null) {
            lastChanged = new ArrayList<>();
            List<ObjectNode> said = kept.stream()
                .filter((turn) -> !turn.path("text").asString("").isBlank() || turn.has("question"))
                .toList();
            for (ObjectNode turn : said.subList(Math.max(0, said.size() - MAX_TURNS), said.size())) {
                boolean person = !"assistant".equals(turn.path("role").asString(""));
                int pictures = turn.path("pictures").asInt(0);
                // Pictures are not kept: the model is told that there were some.
                history.add(new Turn(person, (turn.path("text").asString("")
                        + (person && pictures > 0 ? "\n[%d %s]".formatted(pictures, pictures == 1 ? "picture" : "pictures")
                                : "")
                        + asked(turn)).strip()));
            }
            for (ObjectNode turn : kept.reversed()) {
                if ("assistant".equals(turn.path("role").asString("")) && turn.path("changed").size() > 0) {
                    for (JsonNode element : turn.path("changed")) {
                        lastChanged.add(element.asString(""));
                    }
                    break;
                }
            }
        }
        else if (body.history() != null) {
            List<HistoryTurn> turns = body.history();
            for (HistoryTurn turn : turns.subList(Math.max(0, turns.size() - MAX_TURNS), turns.size())) {
                if (turn != null && turn.text() != null && !turn.text().isBlank()) {
                    String said = turn.text().strip();
                    history.add(new Turn(!"assistant".equals(turn.role()),
                            said.length() > MAX_TEXT ? said.substring(0, MAX_TEXT) : said));
                }
            }
        }
        View view = body.view();
        double[] visible = view != null && view.w() > 0 && view.h() > 0 && Double.isFinite(view.x() + view.y() + view.w() + view.h())
                ? new double[] { view.x(), view.y(), view.w(), view.h() } : null;
        return new Ask(request(body.request()), text, ids(body.selection(), MAX_IDS), visible,
                ids(lastChanged, MAX_IDS), history, connection(body.connection()),
                Pictures.attached(body.images()), sees, kind(body.kind()), Map.copyOf(grants));
    }

    /** Which of the requests to tap this is, if any: it decides the paragraph of instructions that goes along. */
    private static String kind(String kind) {
        if (kind != null && !AssistantRuns.KINDS.containsKey(kind)) {
            throw ApiException.badRequest("invalid_kind", "The assistant does not know this kind of request.");
        }
        return kind;
    }

    /** A question the assistant asked back, as the model reads it again among the earlier turns. */
    static String asked(JsonNode turn) {
        JsonNode question = turn.path("question");
        if (!question.isObject()) {
            return "";
        }
        List<String> labels = new ArrayList<>();
        question.path("options").forEach((option) -> labels.add(option.path("label").asString("")));
        return "\n[You asked: %s Options: %s]".formatted(question.path("question").asString(""),
                String.join(" | ", labels));
    }

    /**
     * Marks each kept question as answered, by the next request that says it
     * answers it, or as skipped, by any later request; open otherwise.
     */
    static void settleQuestions(List<ObjectNode> turns) {
        for (int i = 0; i < turns.size(); i++) {
            JsonNode question = turns.get(i).get("question");
            if (!(question instanceof ObjectNode asked)) {
                continue;
            }
            asked.put("state", "open");
            for (int j = i + 1; j < turns.size(); j++) {
                ObjectNode later = turns.get(j);
                if (!"user".equals(later.path("role").asString(""))) {
                    continue;
                }
                if (turns.get(i).path("id").asString("").equals(later.path("answers").asString(null))) {
                    asked.put("state", "answered").put("answer", later.path("text").asString(""));
                }
                else {
                    asked.put("state", "skipped");
                }
                break;
            }
        }
    }

    /** The id of the tab on the board's socket, as the browser names it; the tools check whose it is. */
    private static String connection(String connection) {
        return connection != null && connection.length() <= 64 ? connection : null;
    }

    /** The id the browser gave its request, by which it finds the request's changes again. */
    private static String request(String request) {
        try {
            return UUID.fromString(request != null ? request : "").toString();
        }
        catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("invalid_request", "A request needs an id.");
        }
    }

    private static List<UUID> ids(List<String> given, int most) {
        Set<UUID> ids = new LinkedHashSet<>();
        if (given != null) {
            for (String id : given) {
                if (ids.size() >= most) {
                    break;
                }
                try {
                    ids.add(UUID.fromString(id));
                }
                catch (IllegalArgumentException | NullPointerException ex) {
                    // What is no id names no element.
                }
            }
        }
        return List.copyOf(ids);
    }

    /** The events of one request on their way to the browser. */
    private static final class Stream implements AssistantRuns.Sink {

        private final SseEmitter emitter;

        private volatile boolean open = true;

        /** What was said and done, for the kept conversation: also what the browser no longer waited for. */
        private final StringBuilder said = new StringBuilder();

        private final ArrayNode steps = JSON.createArrayNode();

        synchronized String said() {
            return this.said.toString();
        }

        synchronized ArrayNode steps() {
            return this.steps;
        }

        Stream(SseEmitter emitter) {
            this.emitter = emitter;
            emitter.onCompletion(() -> this.open = false);
            emitter.onTimeout(() -> this.open = false);
            emitter.onError((ex) -> this.open = false);
        }

        @Override
        public boolean text(String delta) {
            synchronized (this) {
                this.said.append(delta);
            }
            return send("text", JSON.createObjectNode().put("delta", delta));
        }

        @Override
        public boolean step(String tool, int count, Map<String, Integer> kinds, boolean failed) {
            ObjectNode step = JSON.createObjectNode().put("tool", tool).put("count", count).put("failed", failed);
            ObjectNode byKind = step.putObject("kinds");
            kinds.forEach(byKind::put);
            synchronized (this) {
                this.steps.addObject().put("tool", tool).put("count", count).put("failed", failed);
            }
            return send("step", step);
        }

        boolean send(String event, ObjectNode data) {
            if (!this.open) {
                return false;
            }
            try {
                this.emitter.send(SseEmitter.event().name(event).data(JSON.writeValueAsString(data)));
                return true;
            }
            catch (IOException | IllegalStateException ex) {
                this.open = false;
                return false;
            }
        }

        void beat() {
            try {
                while (this.open) {
                    Thread.sleep(BEAT_MILLIS);
                    this.emitter.send(SseEmitter.event().comment(""));
                }
            }
            catch (InterruptedException | IOException | IllegalStateException ex) {
                // The request ended or the browser went away.
            }
        }

        void close() {
            if (this.open) {
                this.open = false;
                try {
                    this.emitter.complete();
                }
                catch (IllegalStateException ex) {
                    // Gone already.
                }
            }
        }
    }
}
