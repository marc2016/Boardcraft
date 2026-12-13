package app.boardcraft.boards;

import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.boards.InviteLinks.InviteLink;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiException;

import static app.boardcraft.boards.Sql.instant;
import static app.boardcraft.boards.Sql.timestamp;

/**
 * Links that invite to a shared folder with a role, like the invite links of a
 * board. Whoever joins through one becomes a person the folder is shared with, and
 * so a member of the boards its owner owns in it.
 */
@Service
public class FolderInviteLinks {

    /** What a link stands for, and what the person asking already is on the folder. */
    public record FolderInvitation(UUID folderId, String folderName, String ownerName, Role role,
            Role currentRole) {
    }

    private final JdbcClient jdbc;

    private final FolderShares shares;

    private final BoardcraftSettings settings;

    private final Clock clock;

    private final SecureRandom random = new SecureRandom();

    FolderInviteLinks(JdbcClient jdbc, FolderShares shares, BoardcraftSettings settings, Clock clock) {
        this.jdbc = jdbc;
        this.shares = shares;
        this.settings = settings;
        this.clock = clock;
    }

    /** The links of a folder, for its owner. */
    public List<InviteLink> of(UUID folderId, UUID ownerId) {
        this.shares.requireOwn(folderId, ownerId);
        return links(folderId);
    }

    /** The link of the folder for the role; a new one if there is none yet. */
    @Transactional
    public InviteLink create(UUID folderId, UUID ownerId, Role role) {
        this.shares.requireOwn(folderId, ownerId);
        byte[] secret = new byte[32];
        this.random.nextBytes(secret);
        this.jdbc.sql("""
                INSERT INTO folder_invite_links (id, folder_id, role, token, created_by, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT (folder_id, role) DO NOTHING
                """)
            .params(UUID.randomUUID(), folderId, role.key(),
                    Base64.getUrlEncoder().withoutPadding().encodeToString(secret), ownerId,
                    timestamp(this.clock.instant()))
            .update();
        return links(folderId).stream().filter((link) -> link.role() == role).findFirst().orElseThrow();
    }

    @Transactional
    public void revoke(UUID folderId, UUID ownerId, UUID linkId) {
        this.shares.requireOwn(folderId, ownerId);
        int deleted = this.jdbc.sql("DELETE FROM folder_invite_links WHERE id = ? AND folder_id = ?")
            .params(linkId, folderId)
            .update();
        if (deleted == 0) {
            throw ApiException.notFound();
        }
    }

    /** The invitation of a token, or empty when it is no folder link. Changes nothing. */
    public Optional<FolderInvitation> find(String token, UUID accountId) {
        return this.jdbc.sql("""
                SELECT f.id, f.name, l.role, owner.display_name AS owner_name
                FROM folder_invite_links l
                JOIN folders f ON f.id = l.folder_id
                JOIN accounts owner ON owner.id = f.account_id
                WHERE l.token = ?
                """)
            .param(token)
            .query((rs, row) -> new FolderInvitation(rs.getObject("id", UUID.class), rs.getString("name"),
                    rs.getString("owner_name"), Role.of(rs.getString("role")), null))
            .optional()
            .map((invitation) -> new FolderInvitation(invitation.folderId(), invitation.folderName(),
                    invitation.ownerName(), invitation.role(),
                    this.shares.roleOn(invitation.folderId(), accountId)));
    }

    /** Shares the folder with the person in the link's role; a role they already have is never lowered. */
    @Transactional
    public Optional<Role> accept(String token, UUID accountId) {
        return find(token, accountId)
            .map((invitation) -> this.shares.join(invitation.folderId(), accountId, invitation.role()));
    }

    private List<InviteLink> links(UUID folderId) {
        return this.jdbc
            .sql("SELECT id, role, token, created_at FROM folder_invite_links WHERE folder_id = ? ORDER BY role")
            .param(folderId)
            .query(this::map)
            .list();
    }

    private InviteLink map(ResultSet rs, int row) throws SQLException {
        return new InviteLink(rs.getObject("id", UUID.class), Role.of(rs.getString("role")),
                this.settings.link("/join/" + rs.getString("token")), instant(rs, "created_at"));
    }

}
