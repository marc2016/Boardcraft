package app.boardcraft.whiteboard;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.web.ApiException;

/**
 * The picture of a board that its tile in the overview shows. A browser of
 * somebody who works on the board makes it; the server keeps the latest one.
 */
@Service
public class BoardPreviews {

    /** The largest picture that is accepted, in bytes. */
    public static final int MAX_SIZE = 512 * 1024;

    private static final byte[] PNG_SIGNATURE = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n' };

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final Clock clock;

    BoardPreviews(JdbcClient jdbc, BoardAccess access, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.clock = clock;
    }

    @Transactional
    public void store(UUID boardId, UUID accountId, byte[] image) {
        this.access.require(boardId, accountId, Role.EDITOR);
        if (image.length > MAX_SIZE) {
            throw ApiException.badRequest("preview_too_large", "The preview image is too large.");
        }
        if (!isPng(image)) {
            throw ApiException.badRequest("invalid_preview", "The preview has to be a PNG image.");
        }
        this.jdbc.sql("""
                INSERT INTO board_previews (board_id, image, updated_at) VALUES (?, ?, ?)
                ON CONFLICT (board_id) DO UPDATE SET image = EXCLUDED.image, updated_at = EXCLUDED.updated_at
                """).params(boardId, image, Timestamp.from(this.clock.instant())).update();
    }

    public Optional<byte[]> of(UUID boardId, UUID accountId) {
        this.access.require(boardId, accountId, Role.VIEWER);
        return this.jdbc.sql("SELECT image FROM board_previews WHERE board_id = ?")
            .param(boardId)
            .query(byte[].class)
            .optional();
    }

    private static boolean isPng(byte[] image) {
        if (image.length < PNG_SIGNATURE.length) {
            return false;
        }
        for (int i = 0; i < PNG_SIGNATURE.length; i++) {
            if (image[i] != PNG_SIGNATURE[i]) {
                return false;
            }
        }
        return true;
    }
}
