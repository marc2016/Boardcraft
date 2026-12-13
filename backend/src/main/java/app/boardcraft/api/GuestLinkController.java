package app.boardcraft.api;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.boards.GuestLinks;
import app.boardcraft.boards.GuestLinks.GuestLink;
import app.boardcraft.boards.GuestLinks.Lifetime;
import app.boardcraft.boards.Role;
import app.boardcraft.security.AccountPrincipal;

/** The guest links of a board and their guests, for its owner (#13). */
@RestController
@RequestMapping("/api/boards/{id}")
class GuestLinkController {

    record GuestView(String id, String name, Instant joinedAt, Instant lastSeenAt) {
    }

    record GuestLinkView(String id, String role, String url, Instant createdAt, Instant endsAt,
            List<GuestView> guests) {

        static GuestLinkView of(GuestLink link) {
            return new GuestLinkView(link.id().toString(), link.role().key(), link.url(), link.createdAt(),
                    link.endsAt(), link.guests()
                        .stream()
                        .map((guest) -> new GuestView(guest.id().toString(), guest.name(), guest.joinedAt(),
                                guest.lastSeenAt()))
                        .toList());
        }
    }

    /** Whether guest links are switched on for the instance, and the board's links. */
    record GuestLinksView(boolean available, List<GuestLinkView> links) {
    }

    record CreateRequest(String role, String lifetime) {
    }

    private final GuestLinks links;

    GuestLinkController(GuestLinks links) {
        this.links = links;
    }

    @GetMapping("/guest-links")
    GuestLinksView list(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        return new GuestLinksView(this.links.available(),
                this.links.of(id, principal.id()).stream().map(GuestLinkView::of).toList());
    }

    @PostMapping("/guest-links")
    GuestLinkView create(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @RequestBody CreateRequest body) {
        return GuestLinkView.of(this.links.create(id, principal.id(), Role.assignable(body.role()),
                Lifetime.of(body.lifetime() == null ? "7d" : body.lifetime())));
    }

    @DeleteMapping("/guest-links/{linkId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revoke(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID linkId) {
        this.links.revoke(id, principal.id(), linkId);
    }

    @DeleteMapping("/guests/{guestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id,
            @PathVariable UUID guestId) {
        this.links.remove(id, principal.id(), guestId);
    }
}
