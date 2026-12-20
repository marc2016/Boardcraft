package app.boardcraft.api;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.links.LinkPreviews;
import app.boardcraft.links.LinkPreviews.Resolved;
import app.boardcraft.security.AccountPrincipal;

/** Link cards for boards: an address becomes what a card shows (#390). */
@RestController
class LinkController {

    record LinkRequest(String url) {
    }

    private final LinkPreviews links;

    LinkController(LinkPreviews links) {
        this.links = links;
    }

    @PostMapping("/api/boards/{boardId}/links")
    Resolved resolve(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID boardId,
            @RequestBody LinkRequest request) {
        return this.links.resolve(boardId, principal.id(), request.url());
    }
}
