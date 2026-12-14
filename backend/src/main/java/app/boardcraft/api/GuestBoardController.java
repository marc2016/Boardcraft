package app.boardcraft.api;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.GuestJoinLimits;
import app.boardcraft.boards.GuestLinks;
import app.boardcraft.boards.GuestLinks.AccountJoined;
import app.boardcraft.boards.GuestLinks.Joined;
import app.boardcraft.boards.GuestLinks.Link;
import app.boardcraft.boards.GuestLinks.Visitor;
import app.boardcraft.boards.Role;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.images.BoardImages;
import app.boardcraft.images.BoardImages.Delivery;
import app.boardcraft.images.BoardVideos;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/**
 * Guest links, for people without an account (#13). A guest is known by the
 * cookie of the link only, and this controller and the guest socket are the
 * only places that read it. A signed-in person may instead join with the
 * account and becomes a member (#307). Before joining, a link tells
 * nothing but the board's name and the link's role.
 */
@RestController
@RequestMapping("/api/guest/boards/{token}")
class GuestBoardController {

    /** What the page of a link shows before joining. */
    record LinkView(String boardName, String role, Instant endsAt, String guestName, Account account) {
    }

    /** The signed-in person who opens a link, so that the page can offer to join with the account. */
    record Account(String name, String currentRole) {
    }

    record AccountJoinedView(String boardId, String role) {
    }

    record JoinRequest(String name) {
    }

    /** What a guest's browser needs to open the board. */
    record GuestBoard(String id, String name, String background, String role, String guestName, int noteSize,
            boolean videos) {
    }

    private final GuestLinks links;

    private final GuestJoinLimits limits;

    private final BoardImages images;

    private final BoardVideos videos;

    private final InstanceSettings instanceSettings;

    private final BoardcraftSettings settings;

    private final JdbcClient jdbc;

    GuestBoardController(GuestLinks links, GuestJoinLimits limits, BoardImages images, BoardVideos videos,
            InstanceSettings instanceSettings, BoardcraftSettings settings, JdbcClient jdbc) {
        this.links = links;
        this.limits = limits;
        this.images = images;
        this.videos = videos;
        this.instanceSettings = instanceSettings;
        this.settings = settings;
        this.jdbc = jdbc;
    }

    @GetMapping
    LinkView describe(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String token,
            HttpServletRequest request) {
        Link link = this.links.require(token);
        String guestName = this.links.visitor(token, cookie(request, link.cookie())).map(Visitor::name).orElse(null);
        Account account = null;
        if (principal != null) {
            String name = this.jdbc.sql("SELECT display_name FROM accounts WHERE id = ?")
                .param(principal.id())
                .query(String.class)
                .optional()
                .orElse(null);
            if (name != null) {
                account = new Account(name, this.links.memberRole(link, principal.id()).map(Role::key).orElse(null));
            }
        }
        return new LinkView(link.boardName(), link.role().key(), link.endsAt(), guestName, account);
    }

    /**
     * Joins with the account instead of as a guest (#307): the person becomes a
     * member with the link's role. Only for signed-in people; the security
     * configuration asks for a session here.
     */
    @PostMapping("/join-account")
    AccountJoinedView joinWithAccount(@AuthenticationPrincipal AccountPrincipal principal,
            @PathVariable String token) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "not_signed_in", "You are not signed in.");
        }
        AccountJoined joined = this.links.joinWithAccount(token, principal.id());
        return new AccountJoinedView(joined.boardId().toString(), joined.role().key());
    }

    @PostMapping("/join")
    @ResponseStatus(HttpStatus.CREATED)
    GuestBoard join(@PathVariable String token, @RequestBody JoinRequest body, HttpServletRequest request,
            HttpServletResponse response) {
        // An unknown link says so before it counts against the address.
        this.links.require(token);
        long wait = this.limits.take(request.getRemoteAddr());
        if (wait > 0) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many_joins",
                    "Too many guests joined from here; wait a moment.", wait);
        }
        Joined joined = this.links.join(token, body.name());
        Duration lifetime = joined.cookieLifetime();
        ResponseCookie cookie = ResponseCookie.from(joined.visitor().link().cookie(), joined.cookieValue())
            .path("/")
            .httpOnly(true)
            .secure(this.settings.secure())
            .sameSite("Lax")
            .maxAge(lifetime.isNegative() ? Duration.ZERO : lifetime)
            .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        return board(joined.visitor());
    }

    @GetMapping("/board")
    GuestBoard board(@PathVariable String token, HttpServletRequest request) {
        return board(visitor(token, request));
    }

    @GetMapping("/images/{imageId}")
    ResponseEntity<InputStreamResource> image(@PathVariable String token, @PathVariable UUID imageId,
            HttpServletRequest request) {
        Visitor visitor = visitor(token, request);
        Delivery image = this.images.openOf(imageId, visitor.link().boardId());
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(image.contentType()))
            .contentLength(image.size())
            .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
            .header("X-Content-Type-Options", "nosniff")
            .header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox")
            .body(new InputStreamResource(image.content()));
    }

    /** An uploaded video of the board, with seeking as for members. */
    @GetMapping("/video-files/{videoId}")
    ResponseEntity<Resource> video(@PathVariable String token, @PathVariable UUID videoId,
            HttpServletRequest request) {
        Visitor visitor = visitor(token, request);
        return VideoFileController.answer(this.videos.deliverOf(videoId, visitor.link().boardId()));
    }

    private Visitor visitor(String token, HttpServletRequest request) {
        Link link = this.links.require(token);
        return this.links.visitor(token, cookie(request, link.cookie()))
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "guest_not_joined",
                    "Join the board with a name first."));
    }

    private GuestBoard board(Visitor visitor) {
        Link link = visitor.link();
        String background = this.jdbc.sql("SELECT background FROM boards WHERE id = ?")
            .param(link.boardId())
            .query(String.class)
            .optional()
            .orElseThrow(ApiException::notFound);
        return new GuestBoard(link.boardId().toString(), link.boardName(), background, link.role().key(),
                visitor.name(), this.instanceSettings.noteSize(), this.instanceSettings.videosEnabled());
    }

    static String cookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (cookie.getName().equals(name)) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
