package app.boardcraft.accounts;

import java.sql.Timestamp;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.images.BoardImages;
import app.boardcraft.web.ApiException;

/**
 * Profile pictures. The web app crops them to a small square before it sends
 * them, so the server only checks that they are such a picture and keeps them.
 */
@Service
public class AccountPictures {

    /** The largest picture that is kept; a cropped square of 512 pixels stays far below it. */
    public static final int MAX_SIZE = 512 * 1024;

    /** The longest side a picture may have. */
    static final int MAX_SIDE = 1024;

    /** A stored picture. */
    public record Picture(byte[] image, String contentType) {
    }

    private final JdbcClient jdbc;

    private final AccountRepository accounts;

    private final Clock clock;

    AccountPictures(JdbcClient jdbc, AccountRepository accounts, Clock clock) {
        this.jdbc = jdbc;
        this.accounts = accounts;
        this.clock = clock;
    }

    /** Sets the person's picture. @return the account with the new picture's address */
    @Transactional
    public Account save(UUID accountId, byte[] bytes) {
        if (bytes.length > MAX_SIZE) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "picture_too_large",
                    "The picture is larger than 512 KB.");
        }
        BoardImages.Raster raster = BoardImages.raster(bytes)
            .filter((image) -> image.width() <= MAX_SIDE && image.height() <= MAX_SIDE)
            .orElseThrow(() -> ApiException.badRequest("unsupported_picture",
                    "The picture is not a PNG, JPEG, GIF or WebP image of at most 1024 pixels."));
        this.jdbc.sql("""
                INSERT INTO account_pictures (account_id, image, content_type) VALUES (?, ?, ?)
                ON CONFLICT (account_id) DO UPDATE SET image = excluded.image, content_type = excluded.content_type
                """).params(accountId, bytes, raster.contentType()).update();
        this.jdbc.sql("UPDATE accounts SET picture_updated_at = ? WHERE id = ?")
            .params(Timestamp.from(this.clock.instant()), accountId)
            .update();
        return this.accounts.findById(accountId).orElseThrow();
    }

    @Transactional
    public Account remove(UUID accountId) {
        this.jdbc.sql("DELETE FROM account_pictures WHERE account_id = ?").param(accountId).update();
        this.jdbc.sql("UPDATE accounts SET picture_updated_at = NULL WHERE id = ?").param(accountId).update();
        return this.accounts.findById(accountId).orElseThrow();
    }

    public Optional<Picture> of(UUID accountId) {
        return this.jdbc.sql("SELECT image, content_type FROM account_pictures WHERE account_id = ?")
            .param(accountId)
            .query((rs, row) -> new Picture(rs.getBytes("image"), rs.getString("content_type")))
            .optional();
    }
}
