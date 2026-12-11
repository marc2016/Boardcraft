package app.boardcraft.api;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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

    record InvitationView(String boardId, String boardName, String ownerName, String role, String currentRole) {
    }

    record JoinedView(String boardId, String role) {
    }

    private final InviteLinks links;

    InvitationController(InviteLinks links) {
        this.links = links;
    }

    @GetMapping("/{token}")
    InvitationView describe(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String token) {
        Invitation invitation = this.links.describe(token, principal.id());
        Role current = invitation.currentRole();
        return new InvitationView(invitation.boardId().toString(), invitation.boardName(), invitation.ownerName(),
                invitation.role().key(), current != null ? current.key() : null);
    }

    @PostMapping("/{token}/accept")
    JoinedView accept(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String token) {
        Joined joined = this.links.accept(token, principal.id());
        return new JoinedView(joined.boardId().toString(), joined.role().key());
    }
}
