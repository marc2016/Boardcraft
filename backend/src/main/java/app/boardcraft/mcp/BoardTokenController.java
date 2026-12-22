package app.boardcraft.mcp;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.Board;
import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/**
 * The section "API tokens" of a board's sharing dialog: tokens that reach this
 * board alone. Everybody on the board makes and sees their own; owners see and
 * revoke everybody's.
 */
@RestController
@RequestMapping("/api/boards/{boardId}/tokens")
class BoardTokenController {

    /**
     * @param api whether the public API is on
     * @param address the public API's address
     * @param all whether the list holds the tokens of everybody, as owners see it
     */
    record Overview(boolean api, boolean mcp, String address, boolean all, List<AccessTokens.OfBoard> tokens) {
    }

    record Created(String token, Overview overview) {
    }

    private final AccessTokens tokens;

    private final BoardAccess access;

    private final InstanceSettings instance;

    private final OAuthFlow flow;

    BoardTokenController(AccessTokens tokens, BoardAccess access, InstanceSettings instance, OAuthFlow flow) {
        this.tokens = tokens;
        this.access = access;
        this.instance = instance;
        this.flow = flow;
    }

    @GetMapping
    Overview list(@PathVariable UUID boardId, @AuthenticationPrincipal AccountPrincipal principal) {
        return overview(this.access.require(boardId, principal.id(), Role.VIEWER), principal.id());
    }

    @PostMapping
    ResponseEntity<Created> create(@PathVariable UUID boardId, @RequestBody AssistantController.NewToken request,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Board board = this.access.require(boardId, principal.id(), Role.VIEWER);
        String scope = AssistantController.scope(request);
        if (scope.contains(Scopes.WRITE) && !board.role().atLeast(Role.EDITOR)) {
            throw ApiException.forbidden("forbidden", "Your role on this board allows only tokens that read.");
        }
        String token = this.tokens
            .createPersonal(principal.id(), AssistantController.name(request), scope,
                    AssistantController.validity(request), board.id())
            .orElseThrow(AssistantController::tooMany);
        return ResponseEntity.status(HttpStatus.CREATED).body(new Created(token, overview(board, principal.id())));
    }

    @DeleteMapping("/{tokenId}")
    ResponseEntity<Void> revoke(@PathVariable UUID boardId, @PathVariable UUID tokenId,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Board board = this.access.require(boardId, principal.id(), Role.VIEWER);
        UUID whose = board.role() == Role.OWNER ? null : principal.id();
        if (!this.tokens.revokeOfBoard(board.id(), tokenId, whose)) {
            throw ApiException.notFound();
        }
        return ResponseEntity.noContent().build();
    }

    private Overview overview(Board board, UUID accountId) {
        boolean all = board.role() == Role.OWNER;
        return new Overview(this.instance.apiEnabled(), this.instance.mcpEnabled(), this.flow.issuer() + "/api/v1",
                all, this.tokens.ofBoard(board.id(), all ? null : accountId));
    }
}
