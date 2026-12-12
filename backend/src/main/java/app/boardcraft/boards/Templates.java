package app.boardcraft.boards;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.boards.Board.Person;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.instant;
import static app.boardcraft.boards.Sql.timestamp;

/**
 * Templates: snapshots of boards that every signed-in user can see, start a board
 * from and rate. The snapshot is a board of kind "template" without members, so
 * nobody reaches it as a board; see design.md of add-shared-templates.
 */
@Service
public class Templates {

    /** The longest description, in characters. */
    public static final int MAX_DESCRIPTION = 500;

    private static final String SELECT = """
            SELECT t.id, t.board_id, t.source_board_id, t.name, t.description, t.published_at, t.updated_at,
                   author.id AS author_id, author.display_name AS author_name,
                   (SELECT p.updated_at FROM board_previews p WHERE p.board_id = t.board_id) AS preview_updated_at,
                   (SELECT avg(r.stars) FROM template_ratings r WHERE r.template_id = t.id) AS average,
                   (SELECT count(*) FROM template_ratings r WHERE r.template_id = t.id) AS rating_count,
                   (SELECT r.stars FROM template_ratings r WHERE r.template_id = t.id AND r.account_id = ?) AS my_stars
            FROM templates t
            LEFT JOIN accounts author ON author.id = t.author_id
            """;

    /** A template as a signed-in user sees it. {@code myStars} is null while they have not rated it. */
    public record Template(UUID id, UUID snapshotId, UUID sourceBoardId, Person author, String name,
            String description, Instant publishedAt, Instant updatedAt, Instant previewUpdatedAt, Double average,
            int ratingCount, Integer myStars) {

        public boolean isBy(UUID accountId) {
            return this.author != null && this.author.id().equals(accountId);
        }
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final BoardCopies copies;

    private final Boards boards;

    private final Clock clock;

    Templates(JdbcClient jdbc, BoardAccess access, BoardCopies copies, Boards boards, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.copies = copies;
        this.boards = boards;
        this.clock = clock;
    }

    /** Every template of the instance, newest first. */
    public List<Template> all(UUID accountId) {
        return this.jdbc.sql(SELECT + "ORDER BY t.published_at DESC, t.id")
            .param(accountId)
            .query(Templates::map)
            .list();
    }

    /** Publishes a snapshot of the board, which only its owner may do. */
    @Transactional
    public Template publish(UUID accountId, String boardId, String name, String description) {
        if (boardId == null) {
            throw ApiException.notFound();
        }
        UUID sourceId = Sql.id(boardId);
        Board source = this.access.require(sourceId, accountId, Role.OWNER);
        String cleanName = Sql.name(name);
        String cleanDescription = description(description);
        boolean exists = this.jdbc.sql("SELECT EXISTS (SELECT 1 FROM templates WHERE source_board_id = ?)")
            .param(sourceId)
            .query(Boolean.class)
            .single();
        if (exists) {
            throw ApiException.conflict("template_exists", "This board is already the source of a template.");
        }
        Instant now = this.clock.instant();
        UUID snapshotId = UUID.randomUUID();
        this.jdbc.sql("""
                INSERT INTO boards (id, name, created_at, last_edited_at, last_edited_by, kind)
                VALUES (?, ?, ?, ?, ?, 'template')
                """).params(snapshotId, source.name(), timestamp(now), timestamp(now), accountId).update();
        this.copies.copy(sourceId, snapshotId, accountId);
        UUID id = UUID.randomUUID();
        this.jdbc.sql("""
                INSERT INTO templates (id, board_id, source_board_id, author_id, name, description,
                                       published_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """)
            .params(id, snapshotId, sourceId, accountId, cleanName, cleanDescription, timestamp(now), timestamp(now))
            .update();
        return require(id, accountId);
    }

    /** Changes name and description; only the author may. */
    @Transactional
    public Template change(UUID id, UUID accountId, String name, String description) {
        requireAuthor(id, accountId);
        this.jdbc.sql("UPDATE templates SET name = ?, description = ? WHERE id = ?")
            .params(Sql.name(name), description(description), id)
            .update();
        return require(id, accountId);
    }

    /** Takes a new snapshot of the source board. The ratings stay. */
    @Transactional
    public Template update(UUID id, UUID accountId) {
        Template template = requireAuthor(id, accountId);
        if (template.sourceBoardId() == null) {
            throw ApiException.conflict("source_gone", "The board this template was published from is gone.");
        }
        try {
            this.access.require(template.sourceBoardId(), accountId, Role.OWNER);
        }
        catch (ApiException ex) {
            throw ApiException.conflict("source_gone", "You no longer own the board this template came from.");
        }
        this.copies.copy(template.sourceBoardId(), template.snapshotId(), accountId);
        this.jdbc.sql("UPDATE templates SET updated_at = ? WHERE id = ?")
            .params(timestamp(this.clock.instant()), id)
            .update();
        return require(id, accountId);
    }

    /** Removes the template for everybody; its author and administrators may. */
    @Transactional
    public void remove(UUID id, UUID accountId, boolean admin) {
        Template template = require(id, accountId);
        if (!admin && !template.isBy(accountId)) {
            throw ApiException.forbidden("forbidden", "Only the author or an administrator can remove a template.");
        }
        // The snapshot board takes the template row and its ratings with it.
        this.jdbc.sql("DELETE FROM boards WHERE id = ? AND kind = 'template'").param(template.snapshotId()).update();
    }

    /** Starts a board of the person's own from the template. */
    @Transactional
    public Board use(UUID id, UUID accountId, String name) {
        Template template = require(id, accountId);
        return this.boards.createFrom(template.snapshotId(), accountId, name != null ? name : template.name());
    }

    @Transactional
    public Template rate(UUID id, UUID accountId, Double stars) {
        Template template = require(id, accountId);
        if (template.isBy(accountId)) {
            throw ApiException.forbidden("own_template", "You cannot rate your own template.");
        }
        if (stars == null || stars < 1 || stars > 5 || stars % 1 != 0) {
            throw ApiException.badRequest("invalid_rating", "A rating is 1 to 5 whole stars.");
        }
        this.jdbc.sql("""
                INSERT INTO template_ratings (template_id, account_id, stars, rated_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (template_id, account_id) DO UPDATE SET stars = EXCLUDED.stars, rated_at = EXCLUDED.rated_at
                """).params(id, accountId, stars.intValue(), timestamp(this.clock.instant())).update();
        return require(id, accountId);
    }

    @Transactional
    public Template unrate(UUID id, UUID accountId) {
        require(id, accountId);
        this.jdbc.sql("DELETE FROM template_ratings WHERE template_id = ? AND account_id = ?")
            .params(id, accountId)
            .update();
        return require(id, accountId);
    }

    /** The picture of the template, for every signed-in user. */
    public Optional<byte[]> preview(UUID id) {
        return this.jdbc.sql("""
                SELECT p.image FROM board_previews p JOIN templates t ON t.board_id = p.board_id WHERE t.id = ?
                """).param(id).query(byte[].class).optional();
    }

    public Template require(UUID id, UUID accountId) {
        return this.jdbc.sql(SELECT + "WHERE t.id = ?")
            .params(accountId, id)
            .query(Templates::map)
            .optional()
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "template_gone",
                    "This template does not exist (any more)."));
    }

    private Template requireAuthor(UUID id, UUID accountId) {
        Template template = require(id, accountId);
        if (!template.isBy(accountId)) {
            throw ApiException.forbidden("forbidden", "Only the author can change a template.");
        }
        return template;
    }

    private static String description(String value) {
        String description = value != null ? value.strip() : "";
        if (description.length() > MAX_DESCRIPTION) {
            throw ApiException.badRequest("invalid_description",
                    "A description has at most " + MAX_DESCRIPTION + " characters.");
        }
        return description;
    }

    private static Template map(ResultSet rs, int row) throws SQLException {
        UUID authorId = rs.getObject("author_id", UUID.class);
        double average = rs.getDouble("average");
        boolean rated = !rs.wasNull();
        int myStars = rs.getInt("my_stars");
        boolean ratedByMe = !rs.wasNull();
        return new Template(rs.getObject("id", UUID.class), rs.getObject("board_id", UUID.class),
                rs.getObject("source_board_id", UUID.class),
                authorId != null ? new Person(authorId, rs.getString("author_name")) : null, rs.getString("name"),
                rs.getString("description"), instant(rs, "published_at"), instant(rs, "updated_at"),
                instant(rs, "preview_updated_at"), rated ? average : null, rs.getInt("rating_count"),
                ratedByMe ? myStars : null);
    }
}
