package app.boardcraft.boards;

import java.time.Instant;
import java.util.UUID;

/**
 * A board as one of its members sees it. {@code templateId} names the template the
 * person published from it, and is null for everybody else. {@code viaFolder} is the
 * shared folder the person is a member through, null for a membership of their own.
 */
public record Board(UUID id, String name, Role role, Person owner, UUID folderId, int memberCount, Instant createdAt,
        Instant lastEditedAt, Person lastEditedBy, Instant lastOpenedAt, Person lastOpenedBy,
        Instant lastOpenedByMeAt, Instant deletedAt, String background, Instant previewUpdatedAt,
        UUID templateId, UUID viaFolder) {

    /** The drafting-board grid, which new boards have. */
    public static final String GRID = "grid";

    /** A plain white surface. */
    public static final String PLAIN = "plain";

    /** Somebody named in connection with a board. */
    public record Person(UUID id, String name) {
    }
}
