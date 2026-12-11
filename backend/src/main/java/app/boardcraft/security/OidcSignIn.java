package app.boardcraft.security;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.ClientRegistrations;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.stereotype.Component;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountService;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiException;

/**
 * Signing in through the one OIDC provider an instance may be configured with.
 * Without that configuration nothing here takes part in a request.
 *
 * <p>
 * Spring Security performs the exchange with the provider. What happens with the
 * identity it returns is decided here: connect it to the signed-in account if
 * that was asked for, otherwise sign in the account it belongs to or create one.
 */
@Component
public class OidcSignIn implements ClientRegistrationRepository {

    public static final String AUTHORIZE_PATH = "/api/auth/oidc/authorize/oidc";

    static final String CALLBACK_PATH = "/api/auth/oidc/callback";

    private static final String REGISTRATION_ID = "oidc";

    /** Set while a signed-in person is connecting the provider to the account. */
    private static final String CONNECT_ACCOUNT_ID = "boardcraft.oidc.connectAccountId";

    private static final Logger log = LoggerFactory.getLogger(OidcSignIn.class);

    private final BoardcraftSettings settings;

    private final AccountService accounts;

    private final SignInService signIn;

    private final AccountSecurityContextRepository contexts;

    private volatile ClientRegistration registration;

    OidcSignIn(BoardcraftSettings settings, AccountService accounts, SignInService signIn,
            AccountSecurityContextRepository contexts) {
        this.settings = settings;
        this.accounts = accounts;
        this.signIn = signIn;
        this.contexts = contexts;
    }

    public boolean enabled() {
        return this.settings.oidc().isPresent();
    }

    /** The label of the button, e.g. the name of the company's identity provider. */
    public Optional<String> name() {
        return this.settings.oidc().map(BoardcraftSettings.Oidc::name);
    }

    /**
     * Whether the provider can be used right now. The provider's own description
     * is fetched on first use, not at start, so that a provider that is down does
     * not keep Boardcraft from starting.
     */
    public boolean reachable() {
        try {
            return enabled() && registration() != null;
        }
        catch (RuntimeException ex) {
            log.warn("The OIDC provider cannot be reached or describes itself incorrectly: {}", ex.getMessage());
            return false;
        }
    }

    /** Remembers that the sign-in at the provider that follows is to connect it to this account. */
    public void beginConnecting(HttpServletRequest request, UUID accountId) {
        request.getSession(true).setAttribute(CONNECT_ACCOUNT_ID, accountId.toString());
    }

    /** Forgets a connection that was begun, so that an ordinary sign-in is not mistaken for one. */
    public void beginSigningIn(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.removeAttribute(CONNECT_ACCOUNT_ID);
        }
    }

    void configure(HttpSecurity http) {
        if (!enabled()) {
            return;
        }
        http.oauth2Login((login) -> login.clientRegistrationRepository(this)
            .authorizedClientRepository(new NoAuthorizedClients())
            // Not used as an address; setting it keeps Spring Security from adding its own sign-in page.
            .loginPage("/sign-in")
            .authorizationEndpoint((endpoint) -> endpoint.baseUri("/api/auth/oidc/authorize"))
            .redirectionEndpoint((endpoint) -> endpoint.baseUri(CALLBACK_PATH))
            // The provider's token never becomes the signed-in state; succeeded() establishes that.
            .securityContextRepository(new RequestAttributeSecurityContextRepository())
            .successHandler(this::succeeded)
            .failureHandler((request, response, ex) -> {
                log.warn("Sign-in through the OIDC provider failed: {}", ex.getMessage());
                boolean connecting = takeConnectAccountId(request).isPresent();
                redirect(response, connecting ? "/settings?oidc=oidc_failed" : "/sign-in?error=oidc_failed");
            }));
    }

    private void succeeded(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException {
        Optional<String> connectAccountId = takeConnectAccountId(request);
        if (!(authentication.getPrincipal() instanceof OidcUser user)) {
            redirect(response, "/sign-in?error=oidc_failed");
            return;
        }
        if (connectAccountId.isPresent()) {
            redirect(response, "/settings?oidc=" + connect(request, connectAccountId.get(), user));
            return;
        }
        try {
            Account account = this.accounts.signInWithOidc(user.getSubject(), user.getEmail(), displayName(user));
            this.signIn.signIn(account, request, response);
            redirect(response, "/");
        }
        catch (ApiException ex) {
            redirect(response, "/sign-in?error=" + ex.code());
        }
    }

    /** Connects the identity to the account that asked for it, if that account is still signed in. */
    private String connect(HttpServletRequest request, String accountId, OidcUser user) {
        Optional<UUID> signedIn = this.contexts.signedInAccountId(request);
        if (signedIn.isEmpty() || !signedIn.get().toString().equals(accountId)) {
            return "oidc_failed";
        }
        try {
            this.accounts.connectOidc(signedIn.get(), user.getSubject());
            return "connected";
        }
        catch (ApiException ex) {
            return ex.code();
        }
    }

    private static Optional<String> takeConnectAccountId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute(CONNECT_ACCOUNT_ID) instanceof String accountId)) {
            return Optional.empty();
        }
        session.removeAttribute(CONNECT_ACCOUNT_ID);
        return Optional.of(accountId);
    }

    private static String displayName(OidcUser user) {
        if (user.getFullName() != null && !user.getFullName().isBlank()) {
            return user.getFullName();
        }
        return user.getPreferredUsername();
    }

    private void redirect(HttpServletResponse response, String pathAndQuery) throws IOException {
        response.sendRedirect(this.settings.link(pathAndQuery));
    }

    @Override
    public ClientRegistration findByRegistrationId(String registrationId) {
        return REGISTRATION_ID.equals(registrationId) ? registration() : null;
    }

    private ClientRegistration registration() {
        ClientRegistration current = this.registration;
        if (current == null) {
            synchronized (this) {
                current = this.registration;
                if (current == null) {
                    BoardcraftSettings.Oidc oidc = this.settings.oidc().orElseThrow();
                    current = ClientRegistrations.fromIssuerLocation(oidc.issuer())
                        .registrationId(REGISTRATION_ID)
                        .clientName(oidc.name())
                        .clientId(oidc.clientId())
                        .clientSecret(oidc.clientSecret())
                        .redirectUri(this.settings.link(CALLBACK_PATH))
                        .scope("openid", "profile", "email")
                        .build();
                    this.registration = current;
                }
            }
        }
        return current;
    }

    /** Boardcraft does not call the provider on a person's behalf later, so it keeps no tokens. */
    private static final class NoAuthorizedClients implements OAuth2AuthorizedClientRepository {

        @Override
        public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(String clientRegistrationId,
                Authentication principal, HttpServletRequest request) {
            return null;
        }

        @Override
        public void saveAuthorizedClient(OAuth2AuthorizedClient authorizedClient, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {
        }

        @Override
        public void removeAuthorizedClient(String clientRegistrationId, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {
        }

    }
}
