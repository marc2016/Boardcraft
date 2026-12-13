package app.boardcraft.api;

import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.api.BoardViews.BoardDetails;
import app.boardcraft.api.BoardViews.BoardPage;
import app.boardcraft.api.BoardViews.BoardView;
import app.boardcraft.api.BoardViews.FolderView;
import app.boardcraft.api.BoardViews.InviteLinkView;
import app.boardcraft.api.BoardViews.MemberView;
import app.boardcraft.api.BoardViews.Overview;
import app.boardcraft.api.BoardViews.TrashedBoardView;
import app.boardcraft.boards.Board;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.BoardMembers;
import app.boardcraft.boards.Boards;
import app.boardcraft.boards.FolderShares;
import app.boardcraft.boards.Folders;
import app.boardcraft.boards.InviteLinks;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardFiles;
import app.boardcraft.whiteboard.BoardHistory;
import app.boardcraft.whiteboard.BoardPreviews;

/** Boards, their members and their invite links. Who may do what is decided in the services. */
@RestController
@RequestMapping("/api/boards")
class BoardController {

    record CreateRequest(String name, String folderId) {
    }

    record ChangeRequest(String name, String background) {
    }

    record FolderRequest(String folderId) {
    }

    record AddMemberRequest(String email, String role) {
    }

    record RoleRequest(String role) {
    }

    record OwnerRequest(UUID accountId) {
    }

    private final BoardAccess access;

    private final Boards boards;

    private final Folders folders;

    private final BoardMembers members;

    private final InviteLinks links;

    private final BoardPreviews previews;

    private final InstanceSettings instanceSettings;

    private final BoardFiles files;

    private final BoardHistory history;

    private final FolderShares shares;

    BoardController(BoardAccess access, Boards boards, Folders folders, BoardMembers members, InviteLinks links,
            BoardPreviews previews, InstanceSettings instanceSettings, BoardFiles files, BoardHistory history,
            FolderShares shares) {
        this.history = history;
        this.shares = shares;
        this.instanceSettings = instanceSettings;
        this.files = files;
        this.access = access;
        this.boards = boards;
        this.folders = folders;
        this.members = members;
        this.links = links;
        this.previews = previews;
    }

    @GetMapping
    Overview overview(@AuthenticationPrincipal AccountPrincipal principal) {
        Map<UUID, Integer> sharedWith = this.shares.counts(principal.id());
        List<FolderView> folders = new ArrayList<>();
        this.folders.of(principal.id())
            .forEach((folder) -> folders.add(FolderView.of(folder, sharedWith.getOrDefault(folder.id(), 0))));
        this.shares.sharedWith(principal.id()).forEach((folder) -> folders.add(FolderView.of(folder)));
        return new Overview(this.access.overview(principal.id()).stream().map(BoardView::of).toList(), folders);
    }

    /**
     * One page of the boards a view of the overview shows (all, folder, recent or shared),
     * searched in the name.
     */
    @GetMapping(params = "view")
    BoardPage page(@AuthenticationPrincipal AccountPrincipal principal, @RequestParam String view,
            @RequestParam(required = false) UUID folder, @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int offset, @RequestParam(defaultValue = "48") int limit) {
        BoardAccess.View chosen = BoardAccess.View.of(view);
        if (chosen == null || (chosen == BoardAccess.View.FOLDER) != (folder != null)) {
            throw ApiException.badRequest("invalid_view", "Unknown view, or a folder without the folder view.");
        }
        BoardAccess.Page page = this.access.page(principal.id(), chosen, folder, query, offset, limit);
        return new BoardPage(page.boards().stream().map(BoardView::of).toList(), page.total());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    BoardView create(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody CreateRequest body) {
        return BoardView.of(this.boards.create(principal.id(), body.name(), body.folderId()));
    }

    @PostMapping("/{id}/duplicate")
    @ResponseStatus(HttpStatus.CREATED)
    BoardView duplicate(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        return BoardView.of(this.boards.duplicate(id, principal.id()));
    }

    @GetMapping("/{id}")
    BoardDetails details(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        Board board = this.access.require(id, principal.id(), Role.VIEWER);
        return BoardDetails.of(board, this.members.of(id),
                board.role() == Role.OWNER ? this.links.of(id) : List.of(), this.instanceSettings.noteSize(),
                this.history.onForBoard(id), this.history.onForInstance());
    }

    @PatchMapping("/{id}")
    BoardView change(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody ChangeRequest body) {
        return BoardView.of(this.boards.change(id, principal.id(), body.name(), body.background()));
    }

    @PutMapping("/{id}/folder")
    BoardView file(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody FolderRequest body) {
        return BoardView.of(this.boards.file(id, principal.id(), body.folderId()));
    }

    @PostMapping("/{id}/opened")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void opened(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        this.boards.opened(id, principal.id());
    }

    // ---- Preview ------------------------------------------------------------------

    /** The picture for the tile of the board, made by the browser of somebody who works on it. */
    @PutMapping("/{id}/preview")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void storePreview(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            HttpServletRequest request) throws IOException {
        // One byte more than allowed is enough to know that it is too much.
        byte[] image = request.getInputStream().readNBytes(BoardPreviews.MAX_SIZE + 1);
        this.previews.store(id, principal.id(), image);
    }

    @GetMapping("/{id}/preview")
    ResponseEntity<byte[]> preview(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        byte[] image = this.previews.of(id, principal.id()).orElseThrow(ApiException::notFound);
        // The web app asks with the version of the picture in the address, so it may keep what it got.
        return ResponseEntity.ok()
            .contentType(MediaType.IMAGE_PNG)
            .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePrivate())
            .body(image);
    }

    // ---- Trash --------------------------------------------------------------------

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        this.boards.moveToTrash(id, principal.id());
    }

    @GetMapping("/trash")
    List<TrashedBoardView> trash(@AuthenticationPrincipal AccountPrincipal principal) {
        return this.access.trash(principal.id()).stream().map(TrashedBoardView::of).toList();
    }

    @PostMapping("/{id}/restore")
    BoardView restore(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        return BoardView.of(this.boards.restore(id, principal.id()));
    }

    @DeleteMapping("/trash/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteForGood(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        this.boards.deleteForGood(id, principal.id());
    }

    // ---- Members ------------------------------------------------------------------

    /** Registered people matching what the owner typed into "Add a person". */
    /** The board as a file that can be imported again. */
    @GetMapping("/{id}/export")
    ResponseEntity<StreamingResponseBody> export(@AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable UUID id) {
        Board board = this.access.require(id, principal.id(), Role.VIEWER);
        UUID accountId = principal.id();
        // Written while it is sent: a board with videos can be large.
        StreamingResponseBody file = (out) -> this.files.export(id, accountId, out);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("application/zip"))
            .header("Content-Disposition", ContentDisposition.attachment()
                .filename(board.name() + ".boardcraft", java.nio.charset.StandardCharsets.UTF_8)
                .build()
                .toString())
            .body(file);
    }

    record ImportedView(BoardView board, int skipped) {
    }

    /** A new board of the person from a file exported here or on another instance. */
    @PostMapping("/import")
    @ResponseStatus(HttpStatus.CREATED)
    ImportedView importBoard(@AuthenticationPrincipal AccountPrincipal principal, HttpServletRequest request)
            throws IOException {
        BoardFiles.Imported imported = this.files.importFile(principal.id(), request.getInputStream());
        return new ImportedView(BoardView.of(imported.board()), imported.skipped());
    }

    @GetMapping("/{id}/member-candidates")
    List<BoardMembers.Candidate> candidates(@AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable UUID id, @RequestParam(defaultValue = "") String query) {
        return this.members.candidates(id, principal.id(), query);
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    MemberView addMember(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody AddMemberRequest body) {
        return MemberView.of(this.members.add(id, principal.id(), body.email(), Role.assignable(body.role())), true);
    }

    @PatchMapping("/{id}/members/{memberId}")
    MemberView changeRole(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID memberId, @RequestBody RoleRequest body) {
        return MemberView
            .of(this.members.changeRole(id, principal.id(), memberId, Role.assignable(body.role())), true);
    }

    @DeleteMapping("/{id}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMember(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID memberId) {
        this.members.remove(id, principal.id(), memberId);
    }

    /** Makes another member an owner as well; the caller stays owner. The answer is the board as the caller sees it. */
    @PutMapping("/{id}/owner")
    BoardDetails makeOwner(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody OwnerRequest body) {
        if (body.accountId() == null) {
            throw ApiException.badRequest("invalid_account", "Say which member becomes an owner.");
        }
        this.members.makeOwner(id, principal.id(), body.accountId());
        return details(principal, id);
    }

    // ---- Invite links -------------------------------------------------------------

    @PostMapping("/{id}/invite-links")
    InviteLinkView createInviteLink(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody RoleRequest body) {
        return InviteLinkView.of(this.links.create(id, principal.id(), Role.assignable(body.role())));
    }

    @DeleteMapping("/{id}/invite-links/{linkId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revokeInviteLink(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID linkId) {
        this.links.revoke(id, principal.id(), linkId);
    }
}
