package app.boardcraft.images;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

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

    /** How long an image that no element shows is kept after its upload: time enough to place it. */
    static final Duration UNUSED_RETENTION = Duration.ofDays(1);

    /** How many images one cleanup run removes at most. */
    private static final int PURGE_BATCH = 500;

    private static final Logger log = LoggerFactory.getLogger(BoardImages.class);

    /** An uploaded image as the web app learns of it. */
    public record Uploaded(UUID id, String contentType, int width, int height) {
    }

    /** An image to deliver: its bytes and its format. */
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
        ImageFormat.Recognised image = ImageFormat.recognise(bytes)
            .orElseThrow(() -> ApiException.badRequest("unsupported_image",
                    "The file is not a PNG, JPEG, GIF or WebP image."));
        UUID id = UUID.randomUUID();
        String contentType = image.format().contentType();
        try {
            store.put(key(boardId, id), bytes, contentType);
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
            .params(id, boardId, contentType, bytes.length, image.width(), image.height(), accountId,
                    Timestamp.from(this.clock.instant()))
            .update();
        return new Uploaded(id, contentType, image.width(), image.height());
    }

    /** The image, if the person is a member of its board. @throws ApiException "not found" otherwise */
    public Delivery open(UUID imageId, UUID accountId) {
        record Row(UUID boardId, String contentType, long size) {
        }
        Row row = this.jdbc.sql("SELECT board_id, content_type, size FROM board_images WHERE id = ?")
            .param(imageId)
            .query((rs, n) -> new Row(rs.getObject("board_id", UUID.class), rs.getString("content_type"),
                    rs.getLong("size")))
            .optional()
            .orElseThrow(ApiException::notFound);
        this.access.require(row.boardId(), accountId, Role.VIEWER);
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
     * Removes images that no element of their board, deleted ones included, has
     * shown for a day after their upload, and the images of boards that are gone.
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
                        WHERE e.type = 'image' AND e.data ->> 'image' = i.id::text AND e.board_id = i.board_id))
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
