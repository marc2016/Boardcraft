package app.boardcraft.boards;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import app.boardcraft.boards.Board.Person;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.instant;

/**
 * The one place that decides whether a person gets to a board. Membership is the
 * only source of access: a board somebody is not a member of does not exist for
 * them, whoever they are.
 */
@Repository
public class BoardAccess {

    private static final String SELECT = """
            SELECT b.id, b.name, b.created_at, b.last_edited_at, b.last_opened_at, b.deleted_at, b.background,
                   (SELECT p.updated_at FROM board_previews p WHERE p.board_id = b.id) AS preview_updated_at,
                   m.role, m.folder_id, m.via_folder, m.last_opened_at AS my_last_opened_at,
                   owner.id AS owner_id, owner.display_name AS owner_name,
                   editor.id AS editor_id, editor.display_name AS editor_name,
                   opener.id AS opener_id, opener.display_name AS opener_name,
                   (SELECT count(*) FROM board_members c WHERE c.board_id = b.id) AS member_count,
                   (SELECT t.id FROM templates t
                    WHERE t.source_board_id = b.id AND t.author_id = m.account_id AND m.role = 'owner') AS template_id
            FROM boards b
            JOIN board_members m ON m.board_id = b.id AND m.account_id = ?
            JOIN board_members o ON o.board_id = b.id AND o.role = 'owner'
            JOIN accounts owner ON owner.id = o.account_id
            LEFT JOIN accounts editor ON editor.id = b.last_edited_by
            LEFT JOIN accounts opener ON opener.id = b.last_opened_by
            """;

    private final JdbcClient jdbc;

    BoardAccess(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * The board, if the person is a member with at least the given role. Boards in
     * the trash do not exist here.
     * @throws ApiException "not found" for everybody who is not a member, "forbidden"
     * for members whose role is too low
     */
    public Board require(UUID boardId, UUID accountId, Role minimum) {
        Board board = find(boardId, accountId).filter((found) -> found.deletedAt() == null)
            .orElseThrow(ApiException::notFound);
        if (!board.role().atLeast(minimum)) {
            throw ApiException.forbidden("forbidden", "Your role on this board does not allow this.");
        }
        return board;
    }

    /** A board in the trash, which only its owner can reach. */
    public Board requireInTrash(UUID boardId, UUID accountId) {
        return find(boardId, accountId).filter((found) -> found.deletedAt() != null && found.role() == Role.OWNER)
            .orElseThrow(ApiException::notFound);
    }

    /** Every board the person is a member of, the one worked on last first. */
    public List<Board> overview(UUID accountId) {
        return this.jdbc.sql(SELECT + "WHERE b.deleted_at IS NULL ORDER BY b.last_edited_at DESC, b.id")
            .param(accountId)
            .query(BoardAccess::map)
            .list();
    }

    /** The boards the person deleted, the one deleted last first. */
    public List<Board> trash(UUID accountId) {
        return this.jdbc
            .sql(SELECT + "WHERE b.deleted_at IS NOT NULL AND m.role = 'owner' ORDER BY b.deleted_at DESC, b.id")
            .param(accountId)
            .query(BoardAccess::map)
            .list();
    }

    private Optional<Board> find(UUID boardId, UUID accountId) {
        return this.jdbc.sql(SELECT + "WHERE b.id = ?").params(accountId, boardId).query(BoardAccess::map).optional();
    }

    private static Board map(ResultSet rs, int row) throws SQLException {
        return new Board(rs.getObject("id", UUID.class), rs.getString("name"), Role.of(rs.getString("role")),
                person(rs, "owner"), rs.getObject("folder_id", UUID.class), rs.getInt("member_count"),
                instant(rs, "created_at"), instant(rs, "last_edited_at"), person(rs, "editor"),
                instant(rs, "last_opened_at"), person(rs, "opener"), instant(rs, "my_last_opened_at"),
                instant(rs, "deleted_at"), rs.getString("background"), instant(rs, "preview_updated_at"),
                rs.getObject("template_id", UUID.class), rs.getObject("via_folder", UUID.class));
    }

    private static Person person(ResultSet rs, String prefix) throws SQLException {
        UUID id = rs.getObject(prefix + "_id", UUID.class);
        return id != null ? new Person(id, rs.getString(prefix + "_name")) : null;
    }
}
