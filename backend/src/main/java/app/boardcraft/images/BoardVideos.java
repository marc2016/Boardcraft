package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.web.ApiException;

/**
 * Video files uploaded for boards (#120): taken from a stream without holding
 * them in memory, kept in the file store next to the images, delivered to the
 * members of their board with seeking, copied and removed by the rules of images.
 * A video element names its file with provider {@code file} and the file's id in
 * {@code video}. See design.md of the change own-video-uploads.
 */
@Service
public class BoardVideos {

    /** How long a signed address of the S3 store is valid. */
    static final Duration LINK_VALIDITY = Duration.ofHours(1);

    /** How long a file that no element shows is kept after its upload: time enough to place it. */
    static final Duration UNUSED_RETENTION = Duration.ofDays(1);

    /** How many videos one paste may copy from other boards. */
    public static final int MAX_COPIES = 20;

    private static final int PURGE_BATCH = 200;

    private static final Logger log = LoggerFactory.getLogger(BoardVideos.class);

    /** An uploaded video as the web app learns of it. */
    public record Uploaded(UUID id, String contentType, long size) {
    }

    /** How a video reaches a browser: from an address of the store or from a file of the server. */
    public sealed interface Delivery {
    }

    public record Redirect(URI address) implements Delivery {
    }

    public record LocalFile(Path path, String contentType) implements Delivery {
    }

    private record Source(UUID id, UUID boardId, String contentType, long size) {
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final FileStorage storage;

    private final InstanceSettings settings;

    private final Clock clock;

    BoardVideos(JdbcClient jdbc, BoardAccess access, FileStorage storage, InstanceSettings settings, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.storage = storage;
        this.settings = settings;
        this.clock = clock;
    }

    /** The largest video editors may upload now, in bytes, or 0 if they may not upload any. */
    public long limit() {
        if (!this.storage.available() || !this.settings.videosEnabled()) {
            return 0;
        }
        return this.settings.videoUploadBytes();
    }

    /**
     * Takes a video for a board from a stream: at most the limit is read into a
     * temporary file, its format is recognised by its first bytes, and the file
     * goes to the store.
     */
    public Uploaded upload(UUID boardId, UUID accountId, InputStream body) {
        this.access.require(boardId, accountId, Role.EDITOR);
        long limit = limit();
        if (limit <= 0) {
            throw ApiException.conflict("video_uploads_off", "This instance takes no video files.");
        }
        Path file = temporary();
        try {
            long size = receive(body, file, limit);
            String contentType = recognise(file);
            UUID id = UUID.randomUUID();
            store(boardId, id, file, contentType);
            insert(id, boardId, contentType, size, accountId);
            return new Uploaded(id, contentType, size);
        }
        finally {
            deleteQuietly(file);
        }
    }

    /**
     * Stores a video file of a board file that is imported. The file may be moved
     * into the store, so the caller must not use it afterwards.
     * @return the new id, or empty if the file is no video this instance takes
     */
    public Optional<UUID> adopt(UUID boardId, UUID accountId, Path file) {
        long limit = limit();
        long size;
        try {
            size = Files.size(file);
        }
        catch (IOException ex) {
            return Optional.empty();
        }
        if (limit <= 0 || size == 0 || size > limit) {
            return Optional.empty();
        }
        String contentType;
        try {
            contentType = recognise(file);
        }
        catch (ApiException ex) {
            return Optional.empty();
        }
        UUID id = UUID.randomUUID();
        store(boardId, id, file, contentType);
        insert(id, boardId, contentType, size, accountId);
        return Optional.of(id);
    }

    /**
     * A record without a file, for a video of an imported board whose file did not
     * come along: its element stays movable and says that it cannot be played.
     */
    public UUID missing(UUID boardId, UUID accountId) {
        UUID id = UUID.randomUUID();
        insert(id, boardId, VideoFormat.MP4, 0, accountId);
        return id;
    }

    /** The video, if the person is a member of its board. @throws ApiException "not found" otherwise */
    public Delivery deliver(UUID videoId, UUID accountId) {
        return deliver(videoId, (boardId) -> this.access.require(boardId, accountId, Role.VIEWER));
    }

    /** A video of this board, for a guest on it; any other video is not there. */
    public Delivery deliverOf(UUID videoId, UUID boardId) {
        return deliver(videoId, (owner) -> {
            if (!owner.equals(boardId)) {
                throw ApiException.notFound();
            }
        });
    }

    private Delivery deliver(UUID videoId, Consumer<UUID> allowed) {
        Source video = find(videoId).orElseThrow(ApiException::notFound);
        allowed.accept(video.boardId());
        if (video.size() == 0) {
            throw ApiException.notFound();
        }
        FileStore store = this.storage.store().orElseThrow(ApiException::notFound);
        String key = key(video.boardId(), videoId);
        Optional<Path> local = store.localFile(key);
        if (local.isPresent()) {
            return new LocalFile(local.get(), video.contentType());
        }
        return store.link(key, LINK_VALIDITY)
            .<Delivery>map(Redirect::new)
            .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "video_unavailable",
                    "The video cannot be loaded right now."));
    }

    /**
     * Writes the file of a video of the board, for the board's file.
     * @return its content type, or empty if there is no such video or file
     */
    public Optional<String> write(UUID boardId, UUID videoId, OutputStream out) throws IOException {
        Optional<Source> video = find(videoId).filter((found) -> found.boardId().equals(boardId));
        Optional<FileStore> store = this.storage.store();
        if (video.isEmpty() || store.isEmpty()) {
            return Optional.empty();
        }
        Optional<InputStream> content = store.get().open(key(boardId, videoId));
        if (content.isEmpty()) {
            return Optional.empty();
        }
        try (InputStream in = content.get()) {
            in.transferTo(out);
        }
        return Optional.of(video.get().contentType());
    }

    /** Of these ids, those that are not videos of the board. */
    public Set<UUID> foreign(UUID boardId, Collection<UUID> videoIds) {
        if (videoIds.isEmpty()) {
            return Set.of();
        }
        Set<UUID> missing = new HashSet<>(videoIds);
        missing.removeAll(this.jdbc.sql("SELECT id FROM board_videos WHERE board_id = ? AND id = ANY (?)")
            .params(boardId, videoIds.toArray(UUID[]::new))
            .query(UUID.class)
            .list());
        return missing;
    }

    /**
     * Copies the videos that the elements of one board show (deleted elements left
     * out) to another board under new ids.
     * @return the new id of each copied video, by its old id
     */
    public Map<UUID, UUID> copy(UUID fromBoardId, UUID toBoardId, UUID accountId) {
        List<Source> videos = this.jdbc.sql("""
                SELECT v.id, v.board_id, v.content_type, v.size FROM board_videos v
                WHERE v.board_id = ? AND EXISTS (
                    SELECT 1 FROM board_elements e
                    WHERE e.board_id = v.board_id AND e.type = 'video' AND NOT e.deleted
                      AND e.data ->> 'provider' = 'file' AND e.data ->> 'video' = v.id::text)
                ORDER BY v.created_at
                """)
            .param(fromBoardId)
            .query((rs, n) -> new Source(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class),
                    rs.getString("content_type"), rs.getLong("size")))
            .list();
        return copyAll(videos, toBoardId, accountId);
    }

    /**
     * Copies single videos to a board, for elements pasted from other boards. Each
     * must belong to a board the person may see; videos of the target board stay.
     * @return the id on the target board of each video, by its id
     */
    @Transactional
    public Map<UUID, UUID> copyVideos(Collection<UUID> videoIds, UUID toBoardId, UUID accountId) {
        this.access.require(toBoardId, accountId, Role.EDITOR);
        if (videoIds.isEmpty()) {
            return Map.of();
        }
        if (videoIds.size() > MAX_COPIES) {
            throw ApiException.badRequest("too_many_videos", "At most " + MAX_COPIES + " videos are copied at once.");
        }
        List<Source> found = new ArrayList<>();
        for (UUID id : new HashSet<>(videoIds)) {
            found.add(find(id).orElseThrow(ApiException::notFound));
        }
        Map<UUID, UUID> ids = new LinkedHashMap<>();
        List<Source> foreign = new ArrayList<>();
        for (Source video : found) {
            if (video.boardId().equals(toBoardId)) {
                ids.put(video.id(), video.id());
            }
            else {
                this.access.require(video.boardId(), accountId, Role.VIEWER);
                foreign.add(video);
            }
        }
        ids.putAll(copyAll(foreign, toBoardId, accountId));
        return ids;
    }

    private Map<UUID, UUID> copyAll(List<Source> videos, UUID toBoardId, UUID accountId) {
        Optional<FileStore> store = this.storage.store();
        if (videos.isEmpty() || store.isEmpty()) {
            return Map.of();
        }
        List<String> written = new ArrayList<>();
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED && !written.isEmpty()) {
                        try {
                            store.get().delete(written);
                        }
                        catch (IOException | RuntimeException ex) {
                            log.warn("Copied videos of a failed copy could not be removed: {}", ex.getMessage());
                        }
                    }
                }
            });
        }
        Map<UUID, UUID> copies = new LinkedHashMap<>();
        for (Source video : videos) {
            UUID id = UUID.randomUUID();
            String target = key(toBoardId, id);
            try {
                if (store.get().copy(key(video.boardId(), video.id()), target)) {
                    written.add(target);
                }
            }
            catch (IOException | RuntimeException ex) {
                log.warn("Video {} could not be copied to board {}: {}", video.id(), toBoardId, ex.getMessage());
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "video_not_stored",
                        "The videos could not be copied. Try again later.");
            }
            insert(id, toBoardId, video.contentType(), video.size(), accountId);
            copies.put(video.id(), id);
        }
        return copies;
    }

    /**
     * Removes videos that no element of their board, deleted ones included, nor its
     * kept history has shown for a day after their upload, and the videos of boards
     * that are gone.
     * @return how many were removed
     */
    public int purge() {
        Optional<FileStore> store = this.storage.store();
        if (store.isEmpty()) {
            return 0;
        }
        record Unused(UUID id, UUID boardId) {
        }
        List<Unused> unused = this.jdbc.sql("""
                SELECT v.id, v.board_id FROM board_videos v
                WHERE NOT EXISTS (SELECT 1 FROM boards b WHERE b.id = v.board_id)
                   OR (v.created_at < ? AND NOT EXISTS (
                        SELECT 1 FROM board_elements e
                        WHERE e.type = 'video' AND e.board_id = v.board_id
                          AND e.data ->> 'provider' = 'file' AND e.data ->> 'video' = v.id::text)
                    AND NOT EXISTS (
                        SELECT 1 FROM board_history_steps s, jsonb_array_elements(s.elements) h
                        WHERE s.board_id = v.board_id AND h -> 'data' ->> 'provider' = 'file'
                          AND h -> 'data' ->> 'video' = v.id::text)
                    AND NOT EXISTS (
                        SELECT 1 FROM board_history_frames f, jsonb_array_elements(f.elements) h
                        WHERE f.board_id = v.board_id AND h -> 'data' ->> 'provider' = 'file'
                          AND h -> 'data' ->> 'video' = v.id::text))
                ORDER BY v.created_at
                LIMIT ?
                """)
            .params(Timestamp.from(this.clock.instant().minus(UNUSED_RETENTION)), PURGE_BATCH)
            .query((rs, n) -> new Unused(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class)))
            .list();
        if (unused.isEmpty()) {
            return 0;
        }
        try {
            store.get().delete(unused.stream().map((video) -> key(video.boardId(), video.id())).toList());
        }
        catch (IOException | RuntimeException ex) {
            log.warn("Unused videos could not be removed, trying again later: {}", ex.getMessage());
            return 0;
        }
        return this.jdbc.sql("DELETE FROM board_videos WHERE id = ANY (?)")
            .param(unused.stream().map(Unused::id).toArray(UUID[]::new))
            .update();
    }

    private Optional<Source> find(UUID videoId) {
        return this.jdbc.sql("SELECT id, board_id, content_type, size FROM board_videos WHERE id = ?")
            .param(videoId)
            .query((rs, n) -> new Source(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class),
                    rs.getString("content_type"), rs.getLong("size")))
            .optional();
    }

    private void insert(UUID id, UUID boardId, String contentType, long size, UUID accountId) {
        this.jdbc.sql("""
                INSERT INTO board_videos (id, board_id, content_type, size, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """)
            .params(id, boardId, contentType, size, accountId, Timestamp.from(this.clock.instant()))
            .update();
    }

    private void store(UUID boardId, UUID id, Path file, String contentType) {
        FileStore store = this.storage.store()
            .orElseThrow(() -> ApiException.conflict("video_uploads_off", "This instance takes no video files."));
        try {
            store.putFile(key(boardId, id), file, contentType);
        }
        catch (IOException | RuntimeException ex) {
            log.warn("A video for board {} could not be stored: {}", boardId, ex.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "video_not_stored",
                    "The video could not be stored. Try again later.");
        }
    }

    /** Copies the body into the file, refusing it once it is longer than the limit. */
    private static long receive(InputStream body, Path file, long limit) {
        try (OutputStream out = Files.newOutputStream(file)) {
            byte[] buffer = new byte[64 * 1024];
            long total = 0;
            int read;
            while ((read = body.read(buffer)) != -1) {
                total += read;
                if (total > limit) {
                    throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "video_too_large",
                            "The video is larger than " + (limit / (1024 * 1024)) + " MB.");
                }
                out.write(buffer, 0, read);
            }
            if (total == 0) {
                throw ApiException.badRequest("unsupported_video", "The file is not an MP4 or WebM video.");
            }
            return total;
        }
        catch (IOException ex) {
            throw ApiException.badRequest("video_not_received", "The video did not arrive completely.");
        }
    }

    private static String recognise(Path file) {
        byte[] head;
        try (InputStream in = Files.newInputStream(file)) {
            head = in.readNBytes(VideoFormat.HEAD);
        }
        catch (IOException ex) {
            throw ApiException.badRequest("unsupported_video", "The file is not an MP4 or WebM video.");
        }
        return VideoFormat.recognise(head)
            .orElseThrow(() -> ApiException.badRequest("unsupported_video", "The file is not an MP4 or WebM video."));
    }

    private static Path temporary() {
        try {
            return Files.createTempFile("boardcraft-video-", ".upload");
        }
        catch (IOException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "video_not_stored",
                    "The video could not be stored. Try again later.");
        }
    }

    private static void deleteQuietly(Path file) {
        try {
            Files.deleteIfExists(file);
        }
        catch (IOException ex) {
            log.warn("A temporary video file could not be removed: {}", ex.getMessage());
        }
    }

    static String key(UUID boardId, UUID videoId) {
        return "boards/" + boardId + "/videos/" + videoId;
    }
}
