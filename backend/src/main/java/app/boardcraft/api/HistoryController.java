package app.boardcraft.api;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.node.ArrayNode;

import app.boardcraft.boards.BoardAccess;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardHistory;
import app.boardcraft.whiteboard.BoardHistory.Page;
import app.boardcraft.whiteboard.BoardHistory.Range;

/** The history of a board's elements, for its time machine (#8), and the board's history switch. */
@RestController
@RequestMapping("/api/boards/{id}/history")
class HistoryController {

    record HistorySwitch(Boolean on) {
    }

    /** {@code guest} is the name of the guest who made the step, for steps by guests. */
    record StepView(long seq, String kind, UUID by, String guest, Instant at, ArrayNode elements) {
    }

    record FrameView(long seq, Instant at, ArrayNode elements) {
    }

    record PageView(FrameView frame, List<StepView> steps) {
    }

    private final BoardAccess access;

    private final BoardHistory history;

    HistoryController(BoardAccess access, BoardHistory history) {
        this.access = access;
        this.history = history;
    }

    /** What the history covers and who appears in it. */
    @GetMapping
    Range range(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        readable(principal, id);
        return this.history.range(id);
    }

    /** The frame at or before {@code from} and the steps after it up to {@code to}. */
    @GetMapping("/steps")
    PageView steps(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestParam long from, @RequestParam long to) {
        readable(principal, id);
        Page page = this.history.page(id, from, to);
        if (page == null) {
            throw ApiException.notFound();
        }
        return new PageView(new FrameView(page.frame().seq(), page.frame().at(), page.frame().elements()),
                page.steps()
                    .stream()
                    .map((step) -> new StepView(step.seq(), step.kind(), step.accountId(), step.guestName(), step.at(),
                            step.elements()))
                    .toList());
    }

    /** Switches the board's history; only its owner may. */
    @PutMapping
    Map<String, Boolean> change(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody HistorySwitch body) {
        this.access.require(id, principal.id(), Role.OWNER);
        if (body.on() == null) {
            throw ApiException.badRequest("invalid_history", "Say whether the board keeps its history.");
        }
        this.history.setOnForBoard(id, body.on());
        return Map.of("on", body.on());
    }

    private void readable(AccountPrincipal principal, UUID id) {
        this.access.require(id, principal.id(), Role.VIEWER);
        if (!this.history.onForInstance()) {
            throw new ApiException(HttpStatus.CONFLICT, "history_off", "Board history is switched off here.");
        }
        if (!this.history.onForBoard(id)) {
            throw ApiException.notFound();
        }
    }
}
