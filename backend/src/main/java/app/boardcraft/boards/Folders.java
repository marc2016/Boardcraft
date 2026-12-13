package app.boardcraft.boards;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.timestamp;

/**
 * A person's folders. Nobody else changes them; others see one only when its
 * owner shares it ({@link FolderShares}). A folder lies at the top level or inside
 * another folder of the same person.
 */
@Service
public class Folders {

    /** How deep folders may lie inside each other: a folder at the top level is at depth 1. */
    public static final int MAX_DEPTH = 8;

    public record Folder(UUID id, String name, UUID parentId) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    private final FolderShares shares;

    private final ApplicationEventPublisher events;

    Folders(JdbcClient jdbc, Clock clock, FolderShares shares, ApplicationEventPublisher events) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.shares = shares;
        this.events = events;
    }

    public List<Folder> of(UUID accountId) {
        return this.jdbc.sql("SELECT id, name, parent_id FROM folders WHERE account_id = ? ORDER BY lower(name), id")
            .param(accountId)
            .query((rs, row) -> new Folder(rs.getObject("id", UUID.class), rs.getString("name"),
                    rs.getObject("parent_id", UUID.class)))
            .list();
    }

    /** Creates a folder at the top level, or inside one of the person's folders. */
    @Transactional
    public Folder create(UUID accountId, String name, String parentId) {
        UUID parent = parentId != null ? Sql.id(parentId) : null;
        if (parent != null && depth(accountId, parent) >= MAX_DEPTH) {
            throw tooDeep();
        }
        Folder folder = new Folder(UUID.randomUUID(), Sql.name(name), parent);
        this.jdbc.sql("INSERT INTO folders (id, account_id, name, created_at, parent_id) VALUES (?, ?, ?, ?, ?)")
            .params(folder.id(), accountId, folder.name(), timestamp(this.clock.instant()), parent)
            .update();
        return folder;
    }

    public Folder rename(UUID folderId, UUID accountId, String name) {
        String clean = Sql.name(name);
        List<UUID> parents = this.jdbc.sql("UPDATE folders SET name = ? WHERE id = ? AND account_id = ? RETURNING parent_id")
            .params(clean, folderId, accountId)
            .query((rs, row) -> rs.getObject(1, UUID.class))
            .list();
        if (parents.isEmpty()) {
            throw ApiException.notFound();
        }
        return new Folder(folderId, clean, parents.get(0));
    }

    /**
     * Moves a folder, with all that is in it, to the top level or into another
     * of the person's folders. A folder cannot go into itself or into a folder
     * inside it.
     */
    @Transactional
    public Folder move(UUID folderId, UUID accountId, String parentId) {
        Folder folder = own(accountId, folderId);
        UUID parent = parentId != null ? Sql.id(parentId) : null;
        if (parent != null) {
            if (ancestors(accountId, parent).contains(folderId)) {
                throw ApiException.badRequest("folder_into_itself", "A folder cannot go into itself.");
            }
            if (depth(accountId, parent) + height(folderId) > MAX_DEPTH) {
                throw tooDeep();
            }
        }
        this.jdbc.sql("UPDATE folders SET parent_id = ? WHERE id = ? AND account_id = ?")
            .params(parent, folderId, accountId)
            .update();
        this.shares.sync(accountId);
        return new Folder(folderId, folder.name(), parent);
    }

    /** Deletes the folder. The boards and folders in it move one level up. */
    @Transactional
    public void delete(UUID folderId, UUID accountId) {
        Folder folder = own(accountId, folderId);
        this.jdbc.sql("UPDATE folders SET parent_id = ? WHERE parent_id = ? AND account_id = ?")
            .params(folder.parentId(), folderId, accountId)
            .update();
        this.jdbc.sql("UPDATE board_members SET folder_id = ? WHERE folder_id = ? AND account_id = ?")
            .params(folder.parentId(), folderId, accountId)
            .update();
        // Memberships through the folder go with it; a folder around it that is shared gives them back.
        List<UUID> through = this.shares.boardsThrough(folderId);
        this.jdbc.sql("DELETE FROM folders WHERE id = ? AND account_id = ?").params(folderId, accountId).update();
        this.shares.sync(accountId);
        through.forEach((boardId) -> this.events.publishEvent(new BoardChanged(boardId)));
    }

    private Folder own(UUID accountId, UUID folderId) {
        return this.jdbc.sql("SELECT id, name, parent_id FROM folders WHERE id = ? AND account_id = ?")
            .params(folderId, accountId)
            .query((rs, row) -> new Folder(rs.getObject("id", UUID.class), rs.getString("name"),
                    rs.getObject("parent_id", UUID.class)))
            .optional()
            .orElseThrow(ApiException::notFound);
    }

    /** The folder and the folders it lies in, from the folder up; not found unless it is the person's. */
    private List<UUID> ancestors(UUID accountId, UUID folderId) {
        List<UUID> chain = this.jdbc.sql("""
                WITH RECURSIVE up (id, parent_id, depth) AS (
                    SELECT id, parent_id, 1 FROM folders WHERE id = ? AND account_id = ?
                    UNION ALL
                    SELECT f.id, f.parent_id, up.depth + 1 FROM folders f JOIN up ON f.id = up.parent_id
                    WHERE up.depth < 100
                )
                SELECT id FROM up ORDER BY depth
                """).params(folderId, accountId).query(UUID.class).list();
        if (chain.isEmpty()) {
            throw ApiException.notFound();
        }
        return chain;
    }

    /** At which depth the folder lies: 1 at the top level. */
    private int depth(UUID accountId, UUID folderId) {
        return ancestors(accountId, folderId).size();
    }

    /** How many levels the folder spans with the folders inside it: 1 without any. */
    private int height(UUID folderId) {
        return this.jdbc.sql("""
                WITH RECURSIVE down (id, depth) AS (
                    SELECT id, 1 FROM folders WHERE id = ?
                    UNION ALL
                    SELECT f.id, down.depth + 1 FROM folders f JOIN down ON f.parent_id = down.id
                    WHERE down.depth < 100
                )
                SELECT max(depth) FROM down
                """).param(folderId).query(Integer.class).single();
    }

    private static ApiException tooDeep() {
        return ApiException.badRequest("folders_too_deep",
                "Folders can lie at most " + MAX_DEPTH + " levels inside each other.");
    }
}
