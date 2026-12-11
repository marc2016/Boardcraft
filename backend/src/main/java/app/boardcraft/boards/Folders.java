package app.boardcraft.boards;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.timestamp;

/** A person's folders. Nobody else sees or changes them. */
@Service
public class Folders {

    public record Folder(UUID id, String name) {
    }

    private final JdbcClient jdbc;

    private final Clock clock;

    Folders(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public List<Folder> of(UUID accountId) {
        return this.jdbc.sql("SELECT id, name FROM folders WHERE account_id = ? ORDER BY lower(name), id")
            .param(accountId)
            .query((rs, row) -> new Folder(rs.getObject("id", UUID.class), rs.getString("name")))
            .list();
    }

    public Folder create(UUID accountId, String name) {
        Folder folder = new Folder(UUID.randomUUID(), Sql.name(name));
        this.jdbc.sql("INSERT INTO folders (id, account_id, name, created_at) VALUES (?, ?, ?, ?)")
            .params(folder.id(), accountId, folder.name(), timestamp(this.clock.instant()))
            .update();
        return folder;
    }

    public Folder rename(UUID folderId, UUID accountId, String name) {
        Folder folder = new Folder(folderId, Sql.name(name));
        int changed = this.jdbc.sql("UPDATE folders SET name = ? WHERE id = ? AND account_id = ?")
            .params(folder.name(), folderId, accountId)
            .update();
        if (changed == 0) {
            throw ApiException.notFound();
        }
        return folder;
    }

    /** Deletes the folder. The boards in it return to the top level. */
    public void delete(UUID folderId, UUID accountId) {
        int deleted = this.jdbc.sql("DELETE FROM folders WHERE id = ? AND account_id = ?")
            .params(folderId, accountId)
            .update();
        if (deleted == 0) {
            throw ApiException.notFound();
        }
    }
}
