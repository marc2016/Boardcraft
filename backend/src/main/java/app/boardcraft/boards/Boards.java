package app.boardcraft.boards;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.timestamp;

/** Creating, duplicating, renaming, filing and deleting boards. */
@Service
public class Boards {

    /** How long a deleted board stays in the trash. */
    public static final Duration TRASH_RETENTION = Duration.ofDays(30);

    /** What the name of a duplicated board starts with. */
    private static final String COPY_PREFIX = "Copy of ";

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final Clock clock;

    private final ApplicationEventPublisher events;

    private final BoardCopies copies;

    private final FolderShares shares;

    Boards(JdbcClient jdbc, BoardAccess access, Clock clock, ApplicationEventPublisher events, BoardCopies copies,
            FolderShares shares) {
        this.jdbc = jdbc;
        this.access = access;
        this.clock = clock;
        this.events = events;
        this.copies = copies;
        this.shares = shares;
    }

    /**
     * Creates a board at the top level or in a folder. In a folder shared with the
     * person as an editor, the board belongs to the owner of the folder, like
     * everything in it, and the person reaches it through the folder.
     */
    @Transactional
    public Board create(UUID accountId, String name, String folderId) {
        String cleanName = Sql.name(name);
        UUID folder = folderId != null ? Sql.id(folderId) : null;
        UUID owner = folder != null ? this.shares.organiser(folder, accountId) : accountId;
        Board board = insert(owner, cleanName, folder);
        if (!owner.equals(accountId)) {
            this.jdbc.sql("UPDATE boards SET last_edited_by = ? WHERE id = ?").params(accountId, board.id()).update();
        }
        if (folder != null) {
            this.shares.sync(owner);
        }
        return this.access.require(board.id(), accountId, Role.VIEWER);
    }

    /**
     * Makes a copy of the board for the person, owned by them alone, in the folder
     * where they filed the original, or at the top level when they reach the original
     * through a folder somebody shared with them.
     */
    @Transactional
    public Board duplicate(UUID boardId, UUID accountId) {
        Board original = this.access.require(boardId, accountId, Role.EDITOR);
        String name = COPY_PREFIX + original.name();
        if (name.length() > 100) {
            name = name.substring(0, 100).strip();
        }
        UUID folder = original.viaFolder() == null ? original.folderId() : null;
        Board copy = insert(accountId, name, folder);
        this.copies.copy(boardId, copy.id(), accountId);
        if (folder != null) {
            this.shares.sync(accountId);
        }
        return this.access.require(copy.id(), accountId, Role.OWNER);
    }

    /** Starts a board of the person's own from the content of another board, such as a template's snapshot. */
    @Transactional
    public Board createFrom(UUID sourceBoardId, UUID accountId, String name) {
        Board board = insert(accountId, Sql.name(name), null);
        this.copies.copy(sourceBoardId, board.id(), accountId);
        return this.access.require(board.id(), accountId, Role.OWNER);
    }

    private Board insert(UUID accountId, String cleanName, UUID folder) {
        UUID id = UUID.randomUUID();
        Instant now = this.clock.instant();
        this.jdbc.sql("""
                INSERT INTO boards (id, name, created_at, last_edited_at, last_edited_by)
                VALUES (?, ?, ?, ?, ?)
                """).params(id, cleanName, timestamp(now), timestamp(now), accountId).update();
        this.jdbc.sql("""
                INSERT INTO board_members (board_id, account_id, role, folder_id, added_at)
                VALUES (?, ?, 'owner', ?, ?)
                """).params(id, accountId, folder, timestamp(now)).update();
        return this.access.require(id, accountId, Role.OWNER);
    }

    /** Changes the name, the background or both; what is null stays as it is. */
    @Transactional
    public Board change(UUID boardId, UUID accountId, String name, String background) {
        Board board = this.access.require(boardId, accountId, Role.EDITOR);
        if (name == null && background == null) {
            throw ApiException.badRequest("invalid_name", "A name has 1 to 100 characters.");
        }
        if (background != null && !Board.GRID.equals(background) && !Board.PLAIN.equals(background)) {
            throw ApiException.badRequest("invalid_background", "The background is \"grid\" or \"plain\".");
        }
        this.jdbc.sql("UPDATE boards SET name = ?, background = ?, last_edited_at = ?, last_edited_by = ? WHERE id = ?")
            .params(name != null ? Sql.name(name) : board.name(), background != null ? background : board.background(),
                    timestamp(this.clock.instant()), accountId, boardId)
            .update();
        this.events.publishEvent(new BoardChanged(boardId));
        return this.access.require(boardId, accountId, Role.EDITOR);
    }

    /** Notes that the person worked on the content of the board. */
    public void edited(UUID boardId, UUID accountId) {
        this.jdbc.sql("UPDATE boards SET last_edited_at = ?, last_edited_by = ? WHERE id = ?")
            .params(timestamp(this.clock.instant()), accountId, boardId)
            .update();
    }

    /**
     * Files the board in one of the person's folders, or at the top level for null.
     * A board that comes with a folder shared with the person as an editor moves for
     * everybody, to another folder of the same owner the person may organise.
     */
    @Transactional
    public Board file(UUID boardId, UUID accountId, String folderId) {
        Board board = this.access.require(boardId, accountId, Role.VIEWER);
        if (board.viaFolder() != null) {
            return fileForOwner(board, accountId, folderId);
        }
        UUID folder = folderId != null ? ownFolder(accountId, Sql.id(folderId)) : null;
        this.jdbc.sql("UPDATE board_members SET folder_id = ? WHERE board_id = ? AND account_id = ?")
            .params(folder, boardId, accountId)
            .update();
        if (board.role() == Role.OWNER) {
            this.shares.sync(accountId);
        }
        return this.access.require(boardId, accountId, Role.VIEWER);
    }

    private Board fileForOwner(Board board, UUID accountId, String folderId) {
        UUID folder = folderId != null ? Sql.id(folderId) : null;
        // The board comes through a folder of one of its owners; that owner's filing moves.
        UUID owner = board.folderId() == null ? null : this.jdbc.sql("""
                SELECT f.account_id FROM folders f
                JOIN board_members m ON m.account_id = f.account_id AND m.board_id = ? AND m.role = 'owner'
                WHERE f.id = ?
                """).params(board.id(), board.viaFolder()).query(UUID.class).optional().orElse(null);
        if (owner == null || board.role() != Role.EDITOR || board.folderId() == null || folder == null
                || !owner.equals(this.shares.organiser(board.folderId(), accountId))
                || !owner.equals(this.shares.organiser(folder, accountId))) {
            throw BoardMembers.managedByFolder();
        }
        this.jdbc.sql("UPDATE board_members SET folder_id = ? WHERE board_id = ? AND account_id = ?")
            .params(folder, board.id(), owner)
            .update();
        this.shares.sync(owner);
        return this.access.require(board.id(), accountId, Role.VIEWER);
    }

    /** Notes that the person has the board in front of them. */
    @Transactional
    public void opened(UUID boardId, UUID accountId) {
        this.access.require(boardId, accountId, Role.VIEWER);
        Instant now = this.clock.instant();
        this.jdbc.sql("UPDATE boards SET last_opened_at = ?, last_opened_by = ? WHERE id = ?")
            .params(timestamp(now), accountId, boardId)
            .update();
        this.jdbc.sql("UPDATE board_members SET last_opened_at = ? WHERE board_id = ? AND account_id = ?")
            .params(timestamp(now), boardId, accountId)
            .update();
    }

    @Transactional
    public void moveToTrash(UUID boardId, UUID accountId) {
        this.access.require(boardId, accountId, Role.OWNER);
        this.jdbc.sql("UPDATE boards SET deleted_at = ? WHERE id = ?")
            .params(timestamp(this.clock.instant()), boardId)
            .update();
        this.events.publishEvent(new BoardChanged(boardId));
    }

    @Transactional
    public Board restore(UUID boardId, UUID accountId) {
        this.access.requireInTrash(boardId, accountId);
        this.jdbc.sql("UPDATE boards SET deleted_at = NULL WHERE id = ?").param(boardId).update();
        return this.access.require(boardId, accountId, Role.OWNER);
    }

    @Transactional
    public void deleteForGood(UUID boardId, UUID accountId) {
        this.access.requireInTrash(boardId, accountId);
        this.jdbc.sql("DELETE FROM boards WHERE id = ?").param(boardId).update();
    }

    /** Deletes the boards that have been in the trash for longer than the retention. */
    public int purge() {
        return this.jdbc.sql("DELETE FROM boards WHERE deleted_at < ?")
            .param(timestamp(this.clock.instant().minus(TRASH_RETENTION)))
            .update();
    }

    private UUID ownFolder(UUID accountId, UUID folderId) {
        boolean own = this.jdbc.sql("SELECT EXISTS (SELECT 1 FROM folders WHERE id = ? AND account_id = ?)")
            .params(folderId, accountId)
            .query(Boolean.class)
            .single();
        if (!own) {
            throw ApiException.notFound();
        }
        return folderId;
    }
}
