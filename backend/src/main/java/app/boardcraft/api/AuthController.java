package app.boardcraft.api;

import java.io.IOException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.AccountService.Registration;
import app.boardcraft.accounts.AccountSignIns.Method;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.security.OidcSignIn;
import app.boardcraft.security.Passkeys;
import app.boardcraft.security.SignInService;
import app.boardcraft.web.ApiException;

/** What a person can do before being signed in: register, sign in, confirm an address, reset a password. */
@RestController
@RequestMapping("/api/auth")
class AuthController {

    record RegisterRequest(String email, String name, String password, String language) {
    }

    record PasskeyRegistrationRequest(String email, String name, String language) {
    }

    /** The passkey's name and what the browser's dialog produced. */
    record PasskeyRegisterRequest(String name, JsonNode credential) {
    }

    record RegisterResponse(AccountView account, boolean confirmationRequired) {
    }

    record SignInRequest(String email, String password) {
    }

    record SignedIn(AccountView account) {
    }

    record EmailRequest(String email) {
    }

    record TokenRequest(String token) {
    }

    record ResetRequest(String token, String password) {
    }

    private final AccountService accounts;

    private final SignInService signIn;

    private final Passkeys passkeys;

    private final OidcSignIn oidc;

    private final BoardcraftSettings settings;

    AuthController(AccountService accounts, SignInService signIn, Passkeys passkeys, OidcSignIn oidc,
            BoardcraftSettings settings) {
        this.accounts = accounts;
        this.signIn = signIn;
        this.passkeys = passkeys;
        this.oidc = oidc;
        this.settings = settings;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    RegisterResponse register(@RequestBody RegisterRequest body, HttpServletRequest request,
            HttpServletResponse response) {
        return registered(this.accounts.register(body.email(), body.name(), body.password(), body.language()), request, response);
    }

    /** First step of registering with a passkey: checks the details and hands out the options. */
    @PostMapping(path = "/register/passkey/options", produces = MediaType.APPLICATION_JSON_VALUE)
    String registerPasskeyOptions(@RequestBody PasskeyRegistrationRequest body, HttpServletRequest request) {
        return this.passkeys.registrationOptions(this.accounts.prepareRegistration(body.email(), body.name(), body.language()),
                request);
    }

    /** Second step of registering with a passkey: creates the account with the passkey. */
    @PostMapping("/register/passkey")
    @ResponseStatus(HttpStatus.CREATED)
    RegisterResponse registerWithPasskey(@RequestBody PasskeyRegisterRequest body, HttpServletRequest request,
            HttpServletResponse response) {
        return registered(this.passkeys.registerAccount(body.name(), body.credential(), request), request, response);
    }

    private RegisterResponse registered(Registration registration, HttpServletRequest request,
            HttpServletResponse response) {
        if (registration.confirmationRequired()) {
            return new RegisterResponse(null, true);
        }
        this.signIn.signIn(registration.account(), Method.REGISTRATION, request, response);
        return new RegisterResponse(AccountView.of(registration.account()), false);
    }

    @PostMapping("/sign-in")
    SignedIn signIn(@RequestBody SignInRequest body, HttpServletRequest request, HttpServletResponse response) {
        Account account = this.accounts.authenticate(body.email(), body.password(), request.getRemoteAddr());
        this.signIn.signIn(account, Method.PASSWORD, request, response);
        return new SignedIn(AccountView.of(account));
    }

    @PostMapping(path = "/passkey/options", produces = MediaType.APPLICATION_JSON_VALUE)
    String passkeyOptions(HttpServletRequest request) {
        return this.passkeys.requestOptions(request);
    }

    @PostMapping("/passkey/sign-in")
    SignedIn passkeySignIn(@RequestBody JsonNode credential, HttpServletRequest request,
            HttpServletResponse response) {
        Account account = this.accounts.require(this.passkeys.authenticate(credential, request));
        this.accounts.requireConfirmedEmail(account);
        this.signIn.signIn(account, Method.PASSKEY, request, response);
        return new SignedIn(AccountView.of(account));
    }

    @PostMapping("/email-confirmation/request")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void requestEmailConfirmation(@RequestBody EmailRequest body) {
        this.accounts.requestEmailConfirmation(body.email());
    }

    @PostMapping("/email-confirmation/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void confirmEmail(@RequestBody TokenRequest body) {
        this.accounts.confirmEmail(body.token());
    }

    @PostMapping("/password-reset/request")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void requestPasswordReset(@RequestBody EmailRequest body) {
        this.accounts.requestPasswordReset(body.email());
    }

    @PostMapping("/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetPassword(@RequestBody ResetRequest body) {
        this.accounts.resetPassword(body.token(), body.password());
    }

    /**
     * Where the "sign in through the provider" button leads. Checks first that the
     * provider can be reached, so that a provider that is down ends on the sign-in
     * page with a message instead of an error page.
     */
    @GetMapping("/oidc/start")
    ResponseEntity<Void> startOidc(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!this.oidc.enabled()) {
            throw ApiException.notFound();
        }
        this.oidc.beginSigningIn(request);
        response.sendRedirect(this.settings.link(this.oidc.reachable() ? OidcSignIn.AUTHORIZE_PATH
                : "/sign-in?error=oidc_unavailable"));
        return null;
    }
}
