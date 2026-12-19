package app.boardcraft.assistant;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.json.JsonMapper;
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

    /**
     * What the board screen needs to show the button and the panel.
     * @param available whether a request can be sent
     * @param write whether the assistant may change the board for this person
     * @param setUp whether this person can make it available by storing a key in the board settings
     * @param provider the provider that gets the board's content; null for an own server
     * @param address the address of an own server
     */
    record Availability(boolean available, boolean write, boolean setUp, String provider, String address,
            boolean images) {
    }

    record View(double x, double y, double w, double h) {
    }

    record HistoryTurn(String role, String text) {
    }

    record Request(String request, String text, List<String> selection, View view, List<String> lastChanged,
            List<HistoryTurn> history, String connection, List<String> images) {
    }

    record Confirmation(String request, String token, List<String> ids) {
    }

    record Deleted(int deleted) {
    }

    private final BoardAccess access;

    private final AssistantAccess assistant;

    private final AssistantUsage usage;

    private final AssistantRuns runs;

    private final DeleteTokens tokens;

    private final BoardToolCatalog catalog;

    private final InstanceSettings instance;

    /** Who has a request running on which board, on this instance. */
    private final Set<String> running = ConcurrentHashMap.newKeySet();

    BoardAssistantController(BoardAccess access, AssistantAccess assistant, AssistantUsage usage, AssistantRuns runs,
            DeleteTokens tokens, BoardToolCatalog catalog, InstanceSettings instance) {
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
            return new Availability(false, false, false, null, null, false);
        }
        Optional<Stored> key = this.assistant.stored(id);
        boolean owner = board.role() == Role.OWNER;
        return new Availability(key.isPresent(), board.role().atLeast(Role.EDITOR),
                key.isEmpty() && owner && this.assistant.boardKeys(),
                key.map((stored) -> stored.provider().label()).orElse(null),
                key.filter((stored) -> stored.provider() == Provider.CUSTOM).map(Stored::address).orElse(null),
                key.map((stored) -> sees(stored.provider())).orElse(false));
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
        Ask ask = ask(body, sees);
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
        Thread.ofVirtual().name("assistant-" + ask.request()).start(() -> {
            Thread beat = Thread.ofVirtual().start(() -> stream.beat());
            try {
                Outcome outcome = this.runs.run(board, principal.id(), key, ask, stream);
                this.usage.tokens(principal.id(), id, key.ofServer(), outcome.inputTokens(), outcome.outputTokens());
                if (!outcome.confirm().isEmpty()) {
                    ObjectNode confirm = JSON.createObjectNode().put("count", outcome.confirm().size())
                        .put("token", this.tokens.token(id, principal.id(), outcome.confirm()));
                    outcome.confirm().forEach((element) -> confirm.withArray("ids").add(element.toString()));
                    stream.send("confirm", confirm);
                }
                if (outcome.question() != null) {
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
        return new Deleted(deleted);
    }

    private static Ask ask(Request body, boolean sees) {
        String text = body.text() != null ? body.text().strip() : "";
        if (text.isEmpty() || text.length() > MAX_TEXT) {
            throw ApiException.badRequest("invalid_text",
                    "A request to the assistant has 1 to %d characters.".formatted(MAX_TEXT));
        }
        List<Turn> history = new ArrayList<>();
        if (body.history() != null) {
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
                ids(body.lastChanged(), MAX_IDS), history, connection(body.connection()),
                Pictures.attached(body.images()), sees);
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

        Stream(SseEmitter emitter) {
            this.emitter = emitter;
            emitter.onCompletion(() -> this.open = false);
            emitter.onTimeout(() -> this.open = false);
            emitter.onError((ex) -> this.open = false);
        }

        @Override
        public boolean text(String delta) {
            return send("text", JSON.createObjectNode().put("delta", delta));
        }

        @Override
        public boolean step(String tool, int count, Map<String, Integer> kinds, boolean failed) {
            ObjectNode step = JSON.createObjectNode().put("tool", tool).put("count", count).put("failed", failed);
            ObjectNode byKind = step.putObject("kinds");
            kinds.forEach(byKind::put);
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
