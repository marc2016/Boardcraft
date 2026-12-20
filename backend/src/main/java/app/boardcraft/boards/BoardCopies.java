package app.boardcraft.boards;

import java.time.Clock;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.images.BoardImages;
import app.boardcraft.images.BoardVideos;

import static app.boardcraft.boards.Sql.timestamp;

/**
 * Copies the content of one board into another: its background, the elements
 * that are not deleted and its picture. Members, invite links, reactions and the
 * tombstones of deleted elements stay behind. Used for duplicating a board and
 * for templates. Element ids stay the same, so that arrows keep their ends.
 * Images are copied under new ids, so that every board owns the images it shows.
 */
@Service
public class BoardCopies {

    private final JdbcClient jdbc;

    private final Clock clock;

    private final BoardImages images;

    private final BoardVideos videos;

    BoardCopies(JdbcClient jdbc, Clock clock, BoardImages images, BoardVideos videos) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.images = images;
        this.videos = videos;
    }

    /** Replaces whatever the target board holds with the content of the source board. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void copy(UUID fromBoardId, UUID toBoardId, UUID accountId) {
        this.jdbc.sql("DELETE FROM board_elements WHERE board_id = ?").param(toBoardId).update();
        this.jdbc.sql("DELETE FROM board_previews WHERE board_id = ?").param(toBoardId).update();
        this.jdbc.sql("UPDATE boards SET background = (SELECT background FROM boards WHERE id = ?) WHERE id = ?")
            .params(fromBoardId, toBoardId)
            .update();
        this.jdbc.sql("""
                INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_by, updated_at)
                SELECT ?, id, type, z, data, 1, false, ?, ?
                FROM board_elements WHERE board_id = ? AND NOT deleted
                """).params(toBoardId, accountId, timestamp(this.clock.instant()), fromBoardId).update();
        this.jdbc.sql("""
                INSERT INTO board_previews (board_id, image, updated_at)
                SELECT ?, image, ? FROM board_previews WHERE board_id = ?
                """).params(toBoardId, timestamp(this.clock.instant()), fromBoardId).update();
        Map<UUID, UUID> copiedImages = this.images.copy(fromBoardId, toBoardId, accountId);
        copiedImages.forEach((from, to) -> this.jdbc.sql("""
                UPDATE board_elements SET data = jsonb_set(data, '{image}', to_jsonb(?::text))
                WHERE board_id = ? AND type IN ('image', 'video', 'link') AND data ->> 'image' = ?
                """).params(to.toString(), toBoardId, from.toString()).update());
        Map<UUID, UUID> copiedVideos = this.videos.copy(fromBoardId, toBoardId, accountId);
        copiedVideos.forEach((from, to) -> this.jdbc.sql("""
                UPDATE board_elements SET data = jsonb_set(data, '{video}', to_jsonb(?::text))
                WHERE board_id = ? AND type = 'video' AND data ->> 'provider' = 'file' AND data ->> 'video' = ?
                """).params(to.toString(), toBoardId, from.toString()).update());
    }
}
