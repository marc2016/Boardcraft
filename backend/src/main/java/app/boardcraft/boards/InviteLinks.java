package app.boardcraft.boards;

import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.instant;
import static app.boardcraft.boards.Sql.timestamp;

/**
 * Links that invite to a board with a role. A link is no open door: whoever
 * opens it has to be signed in and has to ask to join.
 */
@Service
public class InviteLinks {

    public record InviteLink(UUID id, Role role, String url, Instant createdAt) {
    }

    /** What a link stands for, and what the person asking already is on that board. */
    public record Invitation(UUID boardId, String boardName, String ownerName, Role role, Role currentRole) {
    }

    public record Joined(UUID boardId, Role role) {
    }

    private final JdbcClient jdbc;

    private final BoardAccess access;

    private final BoardMembers members;

    private final BoardcraftSettings settings;

    private final Clock clock;

    private final SecureRandom random = new SecureRandom();

    InviteLinks(JdbcClient jdbc, BoardAccess access, BoardMembers members, BoardcraftSettings settings, Clock clock) {
        this.jdbc = jdbc;
        this.access = access;
        this.members = members;
        this.settings = settings;
        this.clock = clock;
    }

    /** The links of a board, for its owner. */
    public List<InviteLink> of(UUID boardId) {
        return this.jdbc
            .sql("SELECT id, role, token, created_at FROM board_invite_links WHERE board_id = ? ORDER BY role")
            .param(boardId)
            .query(this::map)
            .list();
    }

    /** The link of the board for the role; a new one if there is none yet. */
    @Transactional
    public InviteLink create(UUID boardId, UUID ownerId, Role role) {
        this.access.require(boardId, ownerId, Role.OWNER);
        byte[] secret = new byte[32];
        this.random.nextBytes(secret);
        this.jdbc.sql("""
                INSERT INTO board_invite_links (id, board_id, role, token, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT (board_id, role) DO NOTHING
                """)
            .params(UUID.randomUUID(), boardId, role.key(),
                    Base64.getUrlEncoder().withoutPadding().encodeToString(secret), ownerId,
                    timestamp(this.clock.instant()))
            .update();
        return of(boardId).stream().filter((link) -> link.role() == role).findFirst().orElseThrow();
    }

    @Transactional
    public void revoke(UUID boardId, UUID ownerId, UUID linkId) {
        this.access.require(boardId, ownerId, Role.OWNER);
        int deleted = this.jdbc.sql("DELETE FROM board_invite_links WHERE id = ? AND board_id = ?")
            .params(linkId, boardId)
            .update();
        if (deleted == 0) {
            throw ApiException.notFound();
        }
    }

    /** Describes the invitation without changing anything. */
    public Invitation describe(String token, UUID accountId) {
        return find(token, accountId).orElseThrow(InviteLinks::invalid);
    }

    /** Makes the person a member with the link's role. A role they already have is never lowered. */
    @Transactional
    public Joined accept(String token, UUID accountId) {
        Invitation invitation = describe(token, accountId);
        Role current = invitation.currentRole();
        if (current == null) {
            this.members.insert(invitation.boardId(), accountId, invitation.role());
            return new Joined(invitation.boardId(), invitation.role());
        }
        if (this.members.throughFolder(invitation.boardId(), accountId)) {
            // Joining on the board itself makes the membership independent of the folder.
            Role role = current.atLeast(invitation.role()) ? current : invitation.role();
            this.members.makeDirect(invitation.boardId(), accountId, role);
            return new Joined(invitation.boardId(), role);
        }
        if (!current.atLeast(invitation.role())) {
            this.members.setRole(invitation.boardId(), accountId, invitation.role());
            return new Joined(invitation.boardId(), invitation.role());
        }
        return new Joined(invitation.boardId(), current);
    }

    private Optional<Invitation> find(String token, UUID accountId) {
        return this.jdbc.sql("""
                SELECT b.id, b.name, l.role, owner.display_name AS owner_name
                FROM board_invite_links l
                JOIN boards b ON b.id = l.board_id AND b.deleted_at IS NULL
                JOIN LATERAL (SELECT o.account_id FROM board_members o WHERE o.board_id = b.id AND o.role = 'owner'
                              ORDER BY o.added_at, o.account_id LIMIT 1) o ON true
                JOIN accounts owner ON owner.id = o.account_id
                WHERE l.token = ?
                """)
            .param(token)
            .query((rs, row) -> new Invitation(rs.getObject("id", UUID.class), rs.getString("name"),
                    rs.getString("owner_name"), Role.of(rs.getString("role")), null))
            .optional()
            .map((invitation) -> new Invitation(invitation.boardId(), invitation.boardName(),
                    invitation.ownerName(), invitation.role(),
                    this.members.roleOf(invitation.boardId(), accountId).orElse(null)));
    }

    private InviteLink map(ResultSet rs, int row) throws SQLException {
        return new InviteLink(rs.getObject("id", UUID.class), Role.of(rs.getString("role")),
                this.settings.link("/join/" + rs.getString("token")), instant(rs, "created_at"));
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.NOT_FOUND, "invitation_invalid", "This invite link is no longer valid.");
    }
}
