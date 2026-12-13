package app.boardcraft.api;

import java.time.Instant;
import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.webauthn.api.CredentialRecord;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

import app.boardcraft.accounts.AccountPictures;
import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.Toolbars;
import app.boardcraft.boards.AccountRemoval;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.security.OidcSignIn;
import app.boardcraft.security.Passkeys;
import app.boardcraft.web.ApiException;

/** What a signed-in person can change about the own account. */
@RestController
@RequestMapping("/api/account")
class AccountController {

    record NameRequest(String name) {
    }

    record LanguageRequest(String language) {
    }

    record EmailRequest(String email, String currentPassword) {
    }

    record EmailResponse(AccountView account, boolean confirmationRequired) {
    }

    record PasswordRequest(String currentPassword, String newPassword) {
    }

    record PasskeyView(String id, String name, Instant createdAt, Instant lastUsedAt) {

        static PasskeyView of(CredentialRecord record) {
            return new PasskeyView(record.getCredentialId().toBase64UrlString(), record.getLabel(),
                    record.getCreated(), record.getLastUsed());
        }
    }

    record AddPasskeyRequest(String name, JsonNode credential) {
    }

    record Location(String location) {
    }

    record DeleteRequest(String email) {
    }

    private final AccountService accounts;

    private final Passkeys passkeys;

    private final OidcSignIn oidc;

    private final AccountRemoval removal;

    private final Toolbars toolbars;

    private final AccountPictures pictures;

    AccountController(AccountService accounts, Passkeys passkeys, OidcSignIn oidc, AccountRemoval removal,
            Toolbars toolbars, AccountPictures pictures) {
        this.pictures = pictures;
        this.accounts = accounts;
        this.passkeys = passkeys;
        this.oidc = oidc;
        this.removal = removal;
        this.toolbars = toolbars;
    }

    // ---- The profile picture -------------------------------------------------------

    /** Sets the picture, already cropped to a square by the web app. */
    @PutMapping("/picture")
    AccountView setPicture(@AuthenticationPrincipal AccountPrincipal principal, HttpServletRequest request)
            throws java.io.IOException {
        byte[] bytes = request.getInputStream().readNBytes(AccountPictures.MAX_SIZE + 1);
        return AccountView.of(this.pictures.save(principal.id(), bytes));
    }

    @DeleteMapping("/picture")
    AccountView removePicture(@AuthenticationPrincipal AccountPrincipal principal) {
        return AccountView.of(this.pictures.remove(principal.id()));
    }

    // ---- The toolbar of boards ----------------------------------------------------

    /** The person's toolbar, or 204 for the default one. */
    @GetMapping("/toolbar")
    ResponseEntity<Toolbars.Layout> toolbar(@AuthenticationPrincipal AccountPrincipal principal) {
        return this.toolbars.of(principal.id())
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/toolbar")
    Toolbars.Layout saveToolbar(@AuthenticationPrincipal AccountPrincipal principal,
            @RequestBody Toolbars.Layout layout) {
        return this.toolbars.save(principal.id(), layout);
    }

    @DeleteMapping("/toolbar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetToolbar(@AuthenticationPrincipal AccountPrincipal principal) {
        this.toolbars.reset(principal.id());
    }

    // ---- Deleting the own account -------------------------------------------------

    /** What deleting the own account would do to the boards it owns. */
    @GetMapping("/deletion")
    AccountRemoval.OwnDeletion deletion(@AuthenticationPrincipal AccountPrincipal principal) {
        return this.removal.ownDeletion(principal.id());
    }

    @PostMapping("/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody DeleteRequest body,
            HttpServletRequest request) {
        this.removal.deleteOwn(principal.id(), body.email());
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    @PatchMapping
    AccountView rename(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody NameRequest body) {
        return AccountView.of(this.accounts.updateDisplayName(principal.id(), body.name()));
    }

    /** The language the person chose for the web app and the emails; null for none. */
    @PutMapping("/language")
    AccountView setLanguage(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody LanguageRequest body) {
        return AccountView.of(this.accounts.updateLanguage(principal.id(), body.language()));
    }

    @PostMapping("/email")
    EmailResponse changeEmail(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody EmailRequest body) {
        boolean confirmationRequired = this.accounts.changeEmail(principal.id(), body.email(),
                body.currentPassword());
        return new EmailResponse(AccountView.of(this.accounts.require(principal.id())), confirmationRequired);
    }

    @PostMapping("/password")
    AccountView changePassword(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody PasswordRequest body,
            HttpServletRequest request) {
        this.accounts.changePassword(principal.id(), body.currentPassword(), body.newPassword(),
                request.getSession().getId());
        return AccountView.of(this.accounts.require(principal.id()));
    }

    @PostMapping("/password/remove")
    AccountView removePassword(@AuthenticationPrincipal AccountPrincipal principal,
            @RequestBody PasswordRequest body, HttpServletRequest request) {
        return AccountView.of(this.accounts.removePassword(principal.id(), body.currentPassword(),
                request.getSession().getId()));
    }

    // ---- Passkeys ---------------------------------------------------------------

    @GetMapping("/passkeys")
    List<PasskeyView> passkeys(@AuthenticationPrincipal AccountPrincipal principal) {
        return this.passkeys.of(principal.id()).stream().map(PasskeyView::of).toList();
    }

    @PostMapping(path = "/passkeys/options", produces = MediaType.APPLICATION_JSON_VALUE)
    String passkeyOptions(Authentication authentication, HttpServletRequest request) {
        return this.passkeys.creationOptions(authentication, request);
    }

    @PostMapping("/passkeys")
    @ResponseStatus(HttpStatus.CREATED)
    PasskeyView addPasskey(@RequestBody AddPasskeyRequest body, HttpServletRequest request) {
        return PasskeyView.of(this.passkeys.add(body.name(), body.credential(), request));
    }

    @DeleteMapping("/passkeys/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removePasskey(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable String id) {
        if (!this.passkeys.remove(principal.id(), id)) {
            throw ApiException.notFound();
        }
    }

    // ---- OIDC provider ------------------------------------------------------------

    /**
     * Prepares connecting the provider to this account and returns the address the
     * browser has to open for the sign-in at the provider.
     */
    @PostMapping("/oidc/link")
    Location connectOidc(@AuthenticationPrincipal AccountPrincipal principal, HttpServletRequest request) {
        if (!this.oidc.enabled()) {
            throw ApiException.notFound();
        }
        if (!this.oidc.reachable()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "oidc_unavailable",
                    "The provider cannot be reached at the moment.");
        }
        this.oidc.beginConnecting(request, principal.id());
        return new Location(OidcSignIn.AUTHORIZE_PATH);
    }

    @DeleteMapping("/oidc")
    AccountView disconnectOidc(@AuthenticationPrincipal AccountPrincipal principal) {
        this.accounts.disconnectOidc(principal.id());
        return AccountView.of(this.accounts.require(principal.id()));
    }
}
