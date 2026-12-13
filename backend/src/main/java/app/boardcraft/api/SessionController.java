package app.boardcraft.api;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.accounts.Mailer;
import app.boardcraft.images.BoardImages;
import app.boardcraft.images.BoardVideos;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.security.OidcSignIn;

/**
 * The first thing the web app asks: who is signed in, if anyone, and which of the
 * optional parts this instance offers.
 */
@RestController
class SessionController {

    record OidcView(String name) {
    }

    record SessionView(AccountView account, boolean registrationOpen, OidcView oidc, boolean emailDelivery,
            boolean images, boolean videos, boolean miroImport, long videoUploadLimit) {
    }

    private final AccountService accounts;

    private final OidcSignIn oidc;

    private final Mailer mailer;

    private final BoardImages images;

    private final InstanceSettings instanceSettings;

    private final BoardVideos videoFiles;

    SessionController(AccountService accounts, OidcSignIn oidc, Mailer mailer, BoardImages images,
            InstanceSettings instanceSettings, BoardVideos videoFiles) {
        this.videoFiles = videoFiles;
        this.instanceSettings = instanceSettings;
        this.accounts = accounts;
        this.oidc = oidc;
        this.mailer = mailer;
        this.images = images;
    }

    @GetMapping("/api/session")
    SessionView session(@AuthenticationPrincipal AccountPrincipal principal, CsrfToken csrfToken) {
        // Reading the token makes the server send it as a cookie, which the web app needs for its next request.
        csrfToken.getToken();
        AccountView account = principal != null ? AccountView.of(this.accounts.require(principal.id())) : null;
        return new SessionView(account, this.accounts.registrationOpen(), this.oidc.name().map(OidcView::new).orElse(null),
                this.mailer.enabled(), this.images.available(),
                this.instanceSettings.videosEnabled(), this.instanceSettings.miroImport(), this.videoFiles.limit());
    }
}
