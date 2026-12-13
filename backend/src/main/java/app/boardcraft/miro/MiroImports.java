package app.boardcraft.miro;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.images.BoardImages;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardFiles;
import app.boardcraft.whiteboard.BoardRooms;

/**
 * Imports of Miro boards, each running in the background: it reads the board
 * from Miro, turns it into elements, fetches the pictures and creates the new
 * board in one go at the end, so that a failure leaves nothing behind. Each
 * person runs one import at a time; an import and its outcome are kept in
 * memory for ten minutes. A token given for an import lives only as long as it.
 */
@Service
public class MiroImports implements DisposableBean {

    /** How long a finished import can still be asked about. */
    private static final Duration KEPT = Duration.ofMinutes(10);

    /** The most picture bytes one import fetches, as much as a Boardcraft file may hold. */
    private static final long MAX_PICTURE_BYTES = BoardFiles.MAX_SIZE;

    private static final Logger log = LoggerFactory.getLogger(MiroImports.class);

    private static final JsonNodeFactory NODES = JsonNodeFactory.instance;

    /** The items whose style matters, by type, with the endpoint that returns it. */
    private static final Map<String, String> STYLED = Map.of("sticky_note", "sticky_notes", "shape", "shapes",
            "text", "texts");

    public enum State {
        RUNNING, DONE, FAILED
    }

    /** What an import is doing: reading the board, fetching its pictures, or creating the board. */
    public enum Phase {
        READING, PICTURES, SAVING
    }

    /** An import as the web app sees it. */
    public record View(String id, State state, Phase phase, int done, int total, String board, String name,
            int imported, Map<String, Integer> skipped, String error) {
    }

    private static final class Job {

        final UUID id = UUID.randomUUID();

        final UUID account;

        volatile State state = State.RUNNING;

        volatile Phase phase = Phase.READING;

        volatile int done;

        volatile int total;

        volatile UUID board;

        volatile String name;

        volatile int imported;

        volatile Map<String, Integer> skipped = Map.of();

        volatile String error;

        volatile Instant ended;

        Job(UUID account) {
            this.account = account;
        }

        View view() {
            return new View(this.id.toString(), this.state, this.phase, this.done, this.total,
                    this.board == null ? null : this.board.toString(), this.name, this.imported, this.skipped,
                    this.error);
        }
    }

    private final MiroApi api;

    private final MiroAuthorization authorization;

    private final BoardFiles files;

    private final BoardImages images;

    private final InstanceSettings settings;

    private final Clock clock;

    private final Map<UUID, Job> jobs = new ConcurrentHashMap<>();

    private final ExecutorService runner = Executors.newFixedThreadPool(2, (task) -> {
        Thread thread = new Thread(task, "miro-import");
        thread.setDaemon(true);
        return thread;
    });

    MiroImports(MiroApi api, MiroAuthorization authorization, BoardFiles files, BoardImages images,
            InstanceSettings settings, Clock clock) {
        this.api = api;
        this.authorization = authorization;
        this.files = files;
        this.images = images;
        this.settings = settings;
        this.clock = clock;
    }

    @Override
    public void destroy() {
        this.runner.shutdownNow();
    }

    /**
     * Starts importing the board a link points at, with the token if one is given, otherwise with the access
     * the person gave by connecting Miro.
     */
    public View start(UUID account, String link, String token) {
        requireOn();
        sweep();
        String board = MiroApi.boardId(link);
        if (board == null) {
            throw ApiException.badRequest("miro_link_invalid", "This is not the link of a Miro board.");
        }
        boolean given = token != null && !token.isBlank();
        String access = given ? token.strip() : this.authorization.token(account).orElse(null);
        if (access == null) {
            throw ApiException.badRequest("miro_not_connected", "Connect Miro or paste a Miro token first.");
        }
        if (access.length() > 4096 || access.chars().anyMatch((c) -> c <= ' ' || c > '~')) {
            throw ApiException.badRequest("miro_access_denied", "Miro did not accept the access.");
        }
        for (Job job : this.jobs.values()) {
            if (job.account.equals(account) && job.state == State.RUNNING) {
                throw ApiException.conflict("miro_import_running", "An import from Miro is already running.");
            }
        }
        Job job = new Job(account);
        this.jobs.put(job.id, job);
        this.runner.execute(() -> run(job, board, access, !given));
        return job.view();
    }

    /** An import of the person; empty for an unknown one or one of someone else. */
    public Optional<View> get(UUID account, UUID id) {
        Job job = this.jobs.get(id);
        return job == null || !job.account.equals(account) ? Optional.empty() : Optional.of(job.view());
    }

    void requireOn() {
        if (!this.settings.miroImport()) {
            throw ApiException.forbidden("miro_import_disabled",
                    "The import from Miro is switched off on this instance.");
        }
    }

    private void run(Job job, String board, String token, boolean connected) {
        try {
            importBoard(job, board, token);
            job.state = State.DONE;
        }
        catch (MiroFailure ex) {
            job.error = ex.code();
            job.state = State.FAILED;
        }
        catch (ApiException ex) {
            job.error = ex.code();
            job.state = State.FAILED;
        }
        catch (RuntimeException ex) {
            log.warn("An import from Miro failed", ex);
            job.error = "miro_import_failed";
            job.state = State.FAILED;
        }
        finally {
            job.ended = this.clock.instant();
            if (connected) {
                this.authorization.forget(job.account);
            }
        }
    }

    private void importBoard(Job job, String board, String token) {
        String name = this.api.boardName(token, board).strip();
        job.name = name;
        job.total = Math.max(0, this.api.itemTotal(token, board));
        List<JsonNode> items = this.api.list(token, board, "/items", (count) -> {
            job.done = count;
            job.total = Math.max(job.total, count);
        });
        if (items.size() > BoardRooms.MAX_ELEMENTS * 2) {
            throw tooLarge();
        }
        styles(job, token, board, items);
        List<JsonNode> connectors = this.api.list(token, board, "/connectors", (count) -> {
        });
        List<JsonNode> groups;
        try {
            groups = this.api.list(token, board, "/groups", (count) -> {
            });
        }
        catch (MiroFailure ex) {
            if (ex.code().equals("miro_access_denied")) {
                throw ex;
            }
            // A board without groups, or groups Miro does not hand out: everything comes ungrouped.
            groups = List.of();
        }
        MiroMapper.Result mapped = MiroMapper.map(items, connectors, groups, this.settings.videosEnabled());
        if (mapped.count() > BoardRooms.MAX_ELEMENTS) {
            throw tooLarge();
        }
        Map<String, Integer> skipped = new TreeMap<>(mapped.skipped());

        job.phase = Phase.PICTURES;
        job.done = 0;
        job.total = mapped.pictures().size();
        Map<String, byte[]> entries = new HashMap<>();
        ArrayNode imageList = NODES.arrayNode();
        long bytes = 0;
        java.util.Set<String> missing = new java.util.HashSet<>();
        for (MiroMapper.Picture picture : mapped.pictures()) {
            byte[] file = null;
            if (this.images.available() && bytes < MAX_PICTURE_BYTES) {
                file = this.api.picture(token, picture.url());
            }
            if (file == null || bytes + file.length > MAX_PICTURE_BYTES) {
                missing.add(picture.element().toString());
            }
            else {
                bytes += file.length;
                entries.put("images/" + picture.image(), file);
                imageList.addObject().put("id", picture.image().toString()).put("contentType",
                        BoardImages.raster(file).map(BoardImages.Raster::contentType).orElse("image/svg+xml"));
            }
            job.done++;
        }
        ArrayNode elements = mapped.elements();
        for (Iterator<JsonNode> it = elements.iterator(); it.hasNext();) {
            if (missing.contains(it.next().path("id").asString(""))) {
                it.remove();
                skipped.merge("image", 1, Integer::sum);
            }
        }

        job.phase = Phase.SAVING;
        ObjectNode json = NODES.objectNode();
        json.put("format", "boardcraft-board");
        json.put("version", 1);
        json.put("name", name.isEmpty() ? "Miro board" : name);
        json.set("elements", elements);
        json.set("images", imageList);
        BoardFiles.Imported imported = this.files.importBoard(job.account, json, entries, true);
        if (imported.skipped() > 0) {
            skipped.merge("invalid", imported.skipped(), Integer::sum);
        }
        job.board = imported.board().id();
        job.name = imported.board().name();
        job.imported = elements.size() - imported.skipped();
        job.skipped = Map.copyOf(skipped);
    }

    /**
     * Miro's list of items leaves out their style: the colours of notes and shapes and the size and colour of
     * text come from each item's own endpoint, asked only where the list did not have them.
     */
    private void styles(Job job, String token, String board, List<JsonNode> items) {
        List<ObjectNode> plain = new java.util.ArrayList<>();
        for (JsonNode item : items) {
            String kind = STYLED.get(item.path("type").asString(""));
            if (kind != null && item instanceof ObjectNode node && !item.path("style").isObject()
                    && !item.path("id").asString("").isEmpty()) {
                plain.add(node);
            }
        }
        job.done = 0;
        job.total = plain.size();
        for (ObjectNode item : plain) {
            JsonNode full = this.api.item(token, board, STYLED.get(item.path("type").asString("")),
                    item.path("id").asString(""));
            if (full != null && full.path("style").isObject()) {
                item.set("style", full.get("style"));
            }
            job.done++;
        }
    }

    private static MiroFailure tooLarge() {
        return new MiroFailure("miro_board_too_large",
                "The Miro board holds more than " + BoardRooms.MAX_ELEMENTS + " elements.");
    }

    private void sweep() {
        Instant before = this.clock.instant().minus(KEPT);
        this.jobs.values().removeIf((job) -> job.ended != null && job.ended.isBefore(before));
    }
}
