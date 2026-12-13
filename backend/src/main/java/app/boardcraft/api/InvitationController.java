package app.boardcraft.api;

import java.util.Optional;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.boards.FolderInviteLinks;
import app.boardcraft.boards.FolderInviteLinks.FolderInvitation;
import app.boardcraft.boards.InviteLinks;
import app.boardcraft.boards.InviteLinks.Invitation;
import app.boardcraft.boards.InviteLinks.Joined;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;

/**
 * The receiving end of an invite link. Reading an invitation changes nothing;
 * joining is a request of its own, so that merely opening an address never
 * makes anybody a member.
 */
@RestController
@RequestMapping("/api/invitations")
class InvitationController {

    /** A link to a board (kind "board") or to a shared folder (kind "folder"). */
    record InvitationView(String kind, String boardId, String boardName, String folderId, String folderName,
            String ownerName, String role, String currentRole) {
    }

    record JoinedView(String boardId, String folderId, String role) {
    }

    private final InviteLinks links;

    private final FolderInviteLinks folderLinks;

    InvitationController(InviteLinks links, FolderInviteLinks folderLinks) {
        this.links = links;
        this.folderLinks = folderLinks;
    }

    @GetMapping("/{token}")
    InvitationView describe(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String token) {
        Optional<FolderInvitation> folder = this.folderLinks.find(token, principal.id());
        if (folder.isPresent()) {
            FolderInvitation invitation = folder.get();
            Role current = invitation.currentRole();
            return new InvitationView("folder", null, null, invitation.folderId().toString(),
                    invitation.folderName(), invitation.ownerName(), invitation.role().key(),
                    current != null ? current.key() : null);
        }
        Invitation invitation = this.links.describe(token, principal.id());
        Role current = invitation.currentRole();
        return new InvitationView("board", invitation.boardId().toString(), invitation.boardName(), null, null,
                invitation.ownerName(), invitation.role().key(), current != null ? current.key() : null);
    }

    @PostMapping("/{token}/accept")
    JoinedView accept(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String token) {
        String folderId = this.folderLinks.find(token, principal.id())
            .map((invitation) -> invitation.folderId().toString())
            .orElse(null);
        if (folderId != null) {
            Role role = this.folderLinks.accept(token, principal.id()).orElseThrow();
            return new JoinedView(null, folderId, role.key());
        }
        Joined joined = this.links.accept(token, principal.id());
        return new JoinedView(joined.boardId().toString(), null, joined.role().key());
    }
}
