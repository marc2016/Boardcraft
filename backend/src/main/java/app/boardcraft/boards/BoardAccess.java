package app.boardcraft.boards;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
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

    // A board names one owner (it may have several): the person themself when they own it, else the longest owner.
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
            JOIN LATERAL (SELECT o.account_id FROM board_members o WHERE o.board_id = b.id AND o.role = 'owner'
                          ORDER BY o.account_id = m.account_id DESC, o.added_at, o.account_id LIMIT 1) o ON true
            JOIN accounts owner ON owner.id = o.account_id
            LEFT JOIN accounts editor ON editor.id = b.last_edited_by
            LEFT JOIN accounts opener ON opener.id = b.last_opened_by
            """;

    private static final String NAMED_SELECT = SELECT.replace("m.account_id = ?", "m.account_id = :me");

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

    /** The most boards one page holds. */
    public static final int MAX_LIMIT = 200;

    /** How many boards "Recent" shows at most. */
    public static final int RECENT_LIMIT = 12;

    /** The views of the overview, each a fixed condition on the membership; the names are the web app's. */
    public enum View {

        ALL("m.folder_id IS NULL"), FOLDER("m.folder_id = :folder"), RECENT("m.last_opened_at IS NOT NULL"),
        SHARED("m.role <> 'owner'");

        private final String condition;

        View(String condition) {
            this.condition = condition;
        }

        /** Null for a name that is no view. */
        public static View of(String name) {
            for (View view : values()) {
                if (view.name().toLowerCase(Locale.ROOT).equals(name)) {
                    return view;
                }
            }
            return null;
        }

    }

    /** One page of boards and how many the view shows in all. */
    public record Page(List<Board> boards, int total) {
    }

    /**
     * One page of the boards a view of the overview shows, searched in the name (case
     * ignored). "All boards" looks into every folder while searching; "Recent" holds at
     * most {@link #RECENT_LIMIT} boards, the one the person opened last first; the others
     * go by last work.
     */
    public Page page(UUID accountId, View view, UUID folderId, String query, int offset, int limit) {
        List<String> where = new ArrayList<>();
        where.add("b.deleted_at IS NULL");
        String needle = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (view != View.ALL || needle.isEmpty()) {
            where.add(view.condition);
        }
        if (!needle.isEmpty()) {
            where.add("strpos(lower(b.name), :needle) > 0");
        }
        String condition = String.join(" AND ", where);
        int total = this.jdbc
            .sql("SELECT count(*) FROM boards b JOIN board_members m ON m.board_id = b.id AND m.account_id = :me"
                    + " WHERE " + condition)
            .param("me", accountId)
            .param("folder", folderId)
            .param("needle", needle)
            .query(Integer.class)
            .single();
        int start = Math.max(0, offset);
        int size = Math.clamp(limit, 1, MAX_LIMIT);
        if (view == View.RECENT) {
            total = Math.min(total, RECENT_LIMIT);
            size = Math.max(0, Math.min(size, RECENT_LIMIT - start));
        }
        if (size == 0) {
            return new Page(List.of(), total);
        }
        String order = view == View.RECENT ? "m.last_opened_at DESC, b.id" : "b.last_edited_at DESC, b.id";
        List<Board> boards = this.jdbc
            .sql(NAMED_SELECT + "WHERE " + condition + " ORDER BY " + order + " LIMIT :limit OFFSET :offset")
            .param("me", accountId)
            .param("folder", folderId)
            .param("needle", needle)
            .param("limit", size)
            .param("offset", start)
            .query(BoardAccess::map)
            .list();
        return new Page(boards, total);
    }

    /** How many boards (not in the trash) the person filed in each folder. */
    public Map<UUID, Integer> folderCounts(UUID accountId) {
        Map<UUID, Integer> counts = new HashMap<>();
        this.jdbc.sql("""
                SELECT m.folder_id, count(*) AS boards FROM board_members m JOIN boards b ON b.id = m.board_id
                WHERE m.account_id = ? AND m.folder_id IS NOT NULL AND b.deleted_at IS NULL GROUP BY m.folder_id""")
            .param(accountId)
            .query((rs) -> {
                counts.put(rs.getObject("folder_id", UUID.class), rs.getInt("boards"));
            });
        return counts;
    }

    /** How many boards (not in the trash) the person is a member of. */
    public int count(UUID accountId) {
        return this.jdbc.sql("""
                SELECT count(*) FROM board_members m JOIN boards b ON b.id = m.board_id
                WHERE m.account_id = ? AND b.deleted_at IS NULL""")
            .param(accountId)
            .query(Integer.class)
            .single();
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
