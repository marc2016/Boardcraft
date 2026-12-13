package app.boardcraft.api;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.api.BoardViews.FolderMemberView;
import app.boardcraft.api.BoardViews.FolderOverview;
import app.boardcraft.api.BoardViews.FolderView;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.BoardMembers.Candidate;
import app.boardcraft.boards.FolderInviteLinks;
import app.boardcraft.boards.FolderShares;
import app.boardcraft.boards.FolderShares.FolderMember;
import app.boardcraft.boards.Folders;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;

/** A person's own folders and who they are shared with. Folders are listed together with the boards. */
@RestController
@RequestMapping("/api/folders")
class FolderController {

    record NameRequest(String name) {
    }

    record CreateRequest(String name, String parentId) {
    }

    record ParentRequest(String parentId) {
    }

    record AddMemberRequest(String email, String role) {
    }

    record RoleRequest(String role) {
    }

    private final Folders folders;

    private final FolderShares shares;

    private final FolderInviteLinks links;

    private final BoardAccess access;

    FolderController(Folders folders, FolderShares shares, FolderInviteLinks links, BoardAccess access) {
        this.access = access;
        this.folders = folders;
        this.shares = shares;
        this.links = links;
    }

    /**
     * The person's own folders and those shared with them, each with the boards the
     * person filed in it counted, and how many boards the person has at all.
     */
    @GetMapping
    FolderOverview overview(@AuthenticationPrincipal AccountPrincipal principal) {
        Map<UUID, Integer> sharedWith = this.shares.counts(principal.id());
        Map<UUID, Integer> boards = this.access.folderCounts(principal.id());
        List<FolderView> found = new ArrayList<>();
        this.folders.of(principal.id())
            .forEach((folder) -> found.add(FolderView.of(folder, sharedWith.getOrDefault(folder.id(), 0))
                .withBoards(boards.getOrDefault(folder.id(), 0))));
        this.shares.sharedWith(principal.id())
            .forEach((folder) -> found.add(FolderView.of(folder).withBoards(boards.getOrDefault(folder.id(), 0))));
        return new FolderOverview(found, this.access.count(principal.id()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    FolderView create(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody CreateRequest body) {
        return FolderView.of(this.folders.create(principal.id(), body.name(), body.parentId()));
    }

    /** Moves the folder to the top level (parentId null) or into another folder. */
    @PutMapping("/{id}/parent")
    FolderView move(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody ParentRequest body) {
        return FolderView.of(this.folders.move(id, principal.id(), body.parentId()));
    }

    @PatchMapping("/{id}")
    FolderView rename(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody NameRequest body) {
        return FolderView.of(this.folders.rename(id, principal.id(), body.name()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        this.folders.delete(id, principal.id());
    }

    // ---- Sharing ------------------------------------------------------------------

    /** The owner and the people the folder is shared with; email addresses for the owner only. */
    @GetMapping("/{id}/members")
    List<FolderMemberView> members(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        List<FolderMember> members = this.shares.of(id, principal.id());
        boolean owner = members.get(0).id().equals(principal.id());
        return members.stream().map((member) -> FolderMemberView.of(member, owner)).toList();
    }

    @GetMapping("/{id}/member-candidates")
    List<Candidate> candidates(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestParam(name = "query", required = false) String query) {
        return this.shares.candidates(id, principal.id(), query);
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    FolderMemberView addMember(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody AddMemberRequest body) {
        return FolderMemberView.of(this.shares.add(id, principal.id(), body.email(), Role.assignable(body.role())),
                true);
    }

    @PatchMapping("/{id}/members/{memberId}")
    FolderMemberView changeRole(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID memberId, @RequestBody RoleRequest body) {
        return FolderMemberView
            .of(this.shares.changeRole(id, principal.id(), memberId, Role.assignable(body.role())), true);
    }

    /** The owner removes somebody; a person the folder is shared with removes themself to leave it. */
    @DeleteMapping("/{id}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMember(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID memberId) {
        this.shares.remove(id, principal.id(), memberId);
    }

    // ---- Invite links -------------------------------------------------------------

    /** The invite links of a folder, for its owner. */
    @GetMapping("/{id}/invite-links")
    List<BoardViews.InviteLinkView> inviteLinks(@AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable UUID id) {
        return this.links.of(id, principal.id()).stream().map(BoardViews.InviteLinkView::of).toList();
    }

    @PostMapping("/{id}/invite-links")
    BoardViews.InviteLinkView createInviteLink(@AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable UUID id, @RequestBody RoleRequest body) {
        return BoardViews.InviteLinkView.of(this.links.create(id, principal.id(), Role.assignable(body.role())));
    }

    @DeleteMapping("/{id}/invite-links/{linkId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revokeInviteLink(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID linkId) {
        this.links.revoke(id, principal.id(), linkId);
    }
}
