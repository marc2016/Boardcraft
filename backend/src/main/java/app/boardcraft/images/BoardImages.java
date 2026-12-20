package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.sql.ResultSet;
import java.sql.SQLException;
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

import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.web.ApiException;

/**
 * Images uploaded for boards: checked, kept in the file store, delivered to the
 * members of their board, and removed once no element shows them any more.
 */
@Service
public class BoardImages {

    /** The largest image that is accepted, in bytes. */
    public static final int MAX_SIZE = 10 * 1024 * 1024;

    /** How many images one paste may copy from other boards. */
    public static final int MAX_COPIES = 100;

    /** How long an image that no element shows is kept after its upload: time enough to place it. */
    static final Duration UNUSED_RETENTION = Duration.ofDays(1);

    /** How many images one cleanup run removes at most. */
    private static final int PURGE_BATCH = 500;

    private static final Logger log = LoggerFactory.getLogger(BoardImages.class);

    /** An uploaded image as the web app learns of it. */
    public record Uploaded(UUID id, String contentType, int width, int height) {
    }

    /** An image to deliver: its bytes and its format. */
    /** A PNG, JPEG, GIF or WebP image: its type and its size in pixels. */
    public record Raster(String contentType, int width, int height) {
    }

    /** The type and size of a raster image, recognised by its bytes, or empty for anything else. */
    public static Optional<Raster> raster(byte[] bytes) {
        return ImageFormat.recognise(bytes)
            .map((image) -> new Raster(image.format().contentType(), image.width(), image.height()));
    }

    /** What is stored of an upload: SVG images are cleaned first. */
    private record Stored(byte[] bytes, String contentType, int width, int height) {
    }

    public record Delivery(InputStream content, String contentType, long size) {
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final FileStorage storage;

    private final Clock clock;

    BoardImages(JdbcClient jdbc, BoardAccess access, FileStorage storage, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.storage = storage;
        this.clock = clock;
    }

    /** Whether this instance can take images. */
    public boolean available() {
        return this.storage.available();
    }

    public Uploaded upload(UUID boardId, UUID accountId, byte[] bytes) {
        this.access.require(boardId, accountId, Role.EDITOR);
        FileStore store = this.storage.store()
            .orElseThrow(() -> ApiException.conflict("images_unavailable", "This instance has no storage for images."));
        if (bytes.length > MAX_SIZE) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "image_too_large",
                    "The image is larger than 10 MB.");
        }
        Stored image = ImageFormat.recognise(bytes)
            .map((raster) -> new Stored(bytes, raster.format().contentType(), raster.width(), raster.height()))
            .or(() -> SvgImages.clean(bytes)
                .map((svg) -> new Stored(svg.bytes(), SvgImages.CONTENT_TYPE, svg.width(), svg.height())))
            .orElseThrow(() -> ApiException.badRequest("unsupported_image",
                    "The file is not a PNG, JPEG, GIF, WebP or SVG image."));
        UUID id = UUID.randomUUID();
        String contentType = image.contentType();
        try {
            store.put(key(boardId, id), image.bytes(), contentType);
        }
        catch (IOException | RuntimeException ex) {
            log.warn("An image for board {} could not be stored: {}", boardId, ex.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "image_not_stored",
                    "The image could not be stored. Try again later.");
        }
        this.jdbc.sql("""
                INSERT INTO board_images (id, board_id, content_type, size, width, height, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """)
            .params(id, boardId, contentType, image.bytes().length, image.width(), image.height(), accountId,
                    Timestamp.from(this.clock.instant()))
            .update();
        return new Uploaded(id, contentType, image.width(), image.height());
    }

    /** The image, if the person is a member of its board. @throws ApiException "not found" otherwise */
    public Delivery open(UUID imageId, UUID accountId) {
        return open(imageId, (boardId) -> this.access.require(boardId, accountId, Role.VIEWER));
    }

    /** An image of this board, for a guest on it; any other image is not there. */
    public Delivery openOf(UUID imageId, UUID boardId) {
        return open(imageId, (owner) -> {
            if (!owner.equals(boardId)) {
                throw ApiException.notFound();
            }
        });
    }

    private Delivery open(UUID imageId, Consumer<UUID> allowed) {
        record Row(UUID boardId, String contentType, long size) {
        }
        Row row = this.jdbc.sql("SELECT board_id, content_type, size FROM board_images WHERE id = ?")
            .param(imageId)
            .query((rs, n) -> new Row(rs.getObject("board_id", UUID.class), rs.getString("content_type"),
                    rs.getLong("size")))
            .optional()
            .orElseThrow(ApiException::notFound);
        allowed.accept(row.boardId());
        FileStore store = this.storage.store().orElseThrow(ApiException::notFound);
        Optional<InputStream> content;
        try {
            content = store.open(key(row.boardId(), imageId));
        }
        catch (IOException | RuntimeException ex) {
            log.warn("Image {} could not be read: {}", imageId, ex.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "image_unavailable",
                    "The image cannot be loaded right now.");
        }
        return new Delivery(content.orElseThrow(ApiException::notFound), row.contentType(), row.size());
    }

    /** Of these ids, those that are not images of the board. */
    public Set<UUID> foreign(UUID boardId, Collection<UUID> imageIds) {
        if (imageIds.isEmpty()) {
            return Set.of();
        }
        Set<UUID> missing = new HashSet<>(imageIds);
        missing.removeAll(this.jdbc.sql("SELECT id FROM board_images WHERE board_id = ? AND id = ANY (?)")
            .params(boardId, imageIds.toArray(UUID[]::new))
            .query(UUID.class)
            .list());
        return missing;
    }

    /**
     * Copies the images that the elements of one board show (deleted elements left
     * out) to another board, under new ids, so that each board owns its images and
     * the cleanup can work per board. An image whose file is missing still gets its
     * new record: the copy shows its placeholder, as the original does. Files
     * written for a transaction that rolls back are removed again.
     * @return the new id of each copied image, by its old id
     * @throws ApiException "image_not_stored" if a file cannot be copied
     */
    public Map<UUID, UUID> copy(UUID fromBoardId, UUID toBoardId, UUID accountId) {
        List<Source> images = this.jdbc.sql("""
                SELECT i.id, i.board_id, i.content_type, i.size, i.width, i.height FROM board_images i
                WHERE i.board_id = ? AND EXISTS (
                    SELECT 1 FROM board_elements e
                    WHERE e.board_id = i.board_id AND e.type IN ('image', 'video', 'link') AND NOT e.deleted
                      AND e.data ->> 'image' = i.id::text)
                ORDER BY i.created_at
                """)
            .param(fromBoardId)
            .query(BoardImages::source)
            .list();
        return copyAll(images, toBoardId, accountId);
    }

    /**
     * Copies single images to a board, for elements pasted from other boards. Each
     * image must belong to a board the person may see; images already on the target
     * board are kept as they are.
     * @return the id on the target board of each image, by its id
     * @throws ApiException "not found" for an image that is unknown or not visible
     */
    @Transactional
    public Map<UUID, UUID> copyImages(Collection<UUID> imageIds, UUID toBoardId, UUID accountId) {
        this.access.require(toBoardId, accountId, Role.EDITOR);
        if (imageIds.isEmpty()) {
            return Map.of();
        }
        if (imageIds.size() > MAX_COPIES) {
            throw ApiException.badRequest("too_many_images", "At most " + MAX_COPIES + " images are copied at once.");
        }
        List<Source> found = this.jdbc
            .sql("SELECT id, board_id, content_type, size, width, height FROM board_images WHERE id = ANY (?)")
            .param(imageIds.toArray(UUID[]::new))
            .query(BoardImages::source)
            .list();
        if (found.size() != new HashSet<>(imageIds).size()) {
            throw ApiException.notFound();
        }
        Map<UUID, UUID> ids = new LinkedHashMap<>();
        List<Source> foreign = new ArrayList<>();
        for (Source image : found) {
            if (image.boardId().equals(toBoardId)) {
                ids.put(image.id(), image.id());
            }
            else {
                this.access.require(image.boardId(), accountId, Role.VIEWER);
                foreign.add(image);
            }
        }
        ids.putAll(copyAll(foreign, toBoardId, accountId));
        return ids;
    }

    private record Source(UUID id, UUID boardId, String contentType, long size, int width, int height) {
    }

    private static Source source(ResultSet rs, int row) throws SQLException {
        return new Source(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class),
                rs.getString("content_type"), rs.getLong("size"), rs.getInt("width"), rs.getInt("height"));
    }

    /**
     * Copies the files and records of images to a board under new ids. An image whose
     * file is missing still gets its new record. Files written for a transaction that
     * rolls back are removed again.
     */
    private Map<UUID, UUID> copyAll(List<Source> images, UUID toBoardId, UUID accountId) {
        Optional<FileStore> store = this.storage.store();
        if (images.isEmpty() || store.isEmpty()) {
            return Map.of();
        }
        Map<UUID, UUID> copies = new LinkedHashMap<>();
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
                            log.warn("Copied images of a failed copy could not be removed: {}", ex.getMessage());
                        }
                    }
                }
            });
        }
        Timestamp now = Timestamp.from(this.clock.instant());
        for (Source image : images) {
            UUID id = UUID.randomUUID();
            try {
                Optional<InputStream> content = store.get().open(key(image.boardId(), image.id()));
                if (content.isPresent()) {
                    byte[] bytes;
                    try (InputStream in = content.get()) {
                        bytes = in.readAllBytes();
                    }
                    String target = key(toBoardId, id);
                    store.get().put(target, bytes, image.contentType());
                    written.add(target);
                }
            }
            catch (IOException | RuntimeException ex) {
                log.warn("Image {} could not be copied to board {}: {}", image.id(), toBoardId, ex.getMessage());
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "image_not_stored",
                        "The images could not be copied. Try again later.");
            }
            this.jdbc.sql("""
                    INSERT INTO board_images (id, board_id, content_type, size, width, height, created_by, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """)
                .params(id, toBoardId, image.contentType(), image.size(), image.width(), image.height(), accountId,
                        now)
                .update();
            copies.put(image.id(), id);
        }
        return copies;
    }

    /**
     * Removes images that no element of their board, deleted ones included, nor its
     * kept history has shown for a day after their upload, and the images of boards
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
                SELECT i.id, i.board_id FROM board_images i
                WHERE NOT EXISTS (SELECT 1 FROM boards b WHERE b.id = i.board_id)
                   OR (i.created_at < ? AND NOT EXISTS (
                        SELECT 1 FROM board_elements e
                        WHERE e.type IN ('image', 'video', 'link') AND e.data ->> 'image' = i.id::text AND e.board_id = i.board_id)
                    AND NOT EXISTS (
                        SELECT 1 FROM board_history_steps s, jsonb_array_elements(s.elements) h
                        WHERE s.board_id = i.board_id AND h -> 'data' ->> 'image' = i.id::text)
                    AND NOT EXISTS (
                        SELECT 1 FROM board_history_frames f, jsonb_array_elements(f.elements) h
                        WHERE f.board_id = i.board_id AND h -> 'data' ->> 'image' = i.id::text))
                ORDER BY i.created_at
                LIMIT ?
                """)
            .params(Timestamp.from(this.clock.instant().minus(UNUSED_RETENTION)), PURGE_BATCH)
            .query((rs, n) -> new Unused(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class)))
            .list();
        if (unused.isEmpty()) {
            return 0;
        }
        try {
            store.get().delete(unused.stream().map((image) -> key(image.boardId(), image.id())).toList());
        }
        catch (IOException | RuntimeException ex) {
            log.warn("Unused images could not be removed, trying again later: {}", ex.getMessage());
            return 0;
        }
        return this.jdbc.sql("DELETE FROM board_images WHERE id = ANY (?)")
            .param(unused.stream().map(Unused::id).toArray(UUID[]::new))
            .update();
    }

    static String key(UUID boardId, UUID imageId) {
        return "boards/" + boardId + "/images/" + imageId;
    }
}
