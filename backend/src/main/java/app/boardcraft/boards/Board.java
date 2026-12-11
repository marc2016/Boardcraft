package app.boardcraft.boards;

import java.time.Instant;
import java.util.UUID;

/** A board as one of its members sees it. */
public record Board(UUID id, String name, Role role, Person owner, UUID folderId, int memberCount, Instant createdAt,
        Instant lastEditedAt, Person lastEditedBy, Instant lastOpenedAt, Person lastOpenedBy,
        Instant lastOpenedByMeAt, Instant deletedAt, String background, Instant previewUpdatedAt) {

    /** The drafting-board grid, which new boards have. */
    public static final String GRID = "grid";

    /** A plain white surface. */
    public static final String PLAIN = "plain";

    /** Somebody named in connection with a board. */
    public record Person(UUID id, String name) {
    }
}
