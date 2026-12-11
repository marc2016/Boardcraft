package app.boardcraft.security;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.web.webauthn.api.AuthenticatorAssertionResponse;
import org.springframework.security.web.webauthn.api.AuthenticatorAttestationResponse;
import org.springframework.security.web.webauthn.api.AuthenticatorSelectionCriteria;
import org.springframework.security.web.webauthn.api.Bytes;
import org.springframework.security.web.webauthn.api.CredentialRecord;
import org.springframework.security.web.webauthn.api.PublicKeyCredential;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialCreationOptions;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRequestOptions;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRpEntity;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.api.ResidentKeyRequirement;
import org.springframework.security.web.webauthn.api.UserVerificationRequirement;
import org.springframework.security.web.webauthn.jackson.WebauthnJacksonModule;
import org.springframework.security.web.webauthn.management.ImmutablePublicKeyCredentialCreationOptionsRequest;
import org.springframework.security.web.webauthn.management.ImmutablePublicKeyCredentialRequestOptionsRequest;
import org.springframework.security.web.webauthn.management.ImmutableRelyingPartyRegistrationRequest;
import org.springframework.security.web.webauthn.management.RelyingPartyAuthenticationRequest;
import org.springframework.security.web.webauthn.management.RelyingPartyPublicKey;
import org.springframework.security.web.webauthn.management.Webauthn4JRelyingPartyOperations;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiException;

/**
 * The two passkey ceremonies: adding a passkey to the signed-in account, and
 * signing in with one. Each has two steps: the server hands out options with a
 * fresh challenge, the browser answers with what the authenticator produced.
 * The options wait in the session between the steps.
 *
 * <p>
 * The cryptographic checks are Spring Security's; this class connects them to
 * Boardcraft's endpoints and accounts.
 */
@Service
public class Passkeys {

    private static final String CREATION_OPTIONS = "boardcraft.passkey.creationOptions";

    private static final String REQUEST_OPTIONS = "boardcraft.passkey.requestOptions";

    private static final int MAX_LABEL_LENGTH = 60;

    private static final Authentication ANONYMOUS = new AnonymousAuthenticationToken("passkeys", "anonymous",
            AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS"));

    private final Webauthn4JRelyingPartyOperations operations;

    private final PasskeyRepository passkeys;

    /** Reads and writes the JSON forms the passkey standard defines for browsers. */
    private final JsonMapper json = JsonMapper.builder().addModule(new WebauthnJacksonModule()).build();

    Passkeys(BoardcraftSettings settings, PasskeyRepository passkeys, PasskeyAccounts accounts) {
        this.passkeys = passkeys;
        PublicKeyCredentialRpEntity relyingParty = PublicKeyCredentialRpEntity.builder()
            .id(settings.baseUrl().getHost())
            .name("Boardcraft")
            .build();
        this.operations = new Webauthn4JRelyingPartyOperations(accounts, passkeys, relyingParty,
                Set.of(settings.origin()));
        // Passkeys that the authenticator can offer by itself, so that signing in needs no email address.
        this.operations.setCustomizeCreationOptions((options) -> options
            .authenticatorSelection(AuthenticatorSelectionCriteria.builder()
                .residentKey(ResidentKeyRequirement.REQUIRED)
                .userVerification(UserVerificationRequirement.PREFERRED)
                .build()));
    }

    public List<CredentialRecord> of(UUID accountId) {
        return this.passkeys.findByAccountId(accountId);
    }

    public boolean remove(UUID accountId, String credentialId) {
        try {
            return this.passkeys.delete(accountId, Bytes.fromBase64(credentialId));
        }
        catch (IllegalArgumentException ex) {
            return false;
        }
    }

    /** First step of adding a passkey: the options for the browser, as JSON. */
    public String creationOptions(Authentication account, HttpServletRequest request) {
        PublicKeyCredentialCreationOptions options = this.operations
            .createPublicKeyCredentialCreationOptions(new ImmutablePublicKeyCredentialCreationOptionsRequest(account));
        request.getSession(true).setAttribute(CREATION_OPTIONS, options);
        return this.json.writeValueAsString(options);
    }

    /** Second step of adding a passkey. */
    public CredentialRecord add(String label, JsonNode credential, HttpServletRequest request) {
        PublicKeyCredentialCreationOptions options = take(request, CREATION_OPTIONS,
                PublicKeyCredentialCreationOptions.class);
        String name = label == null || label.isBlank() ? "Passkey" : label.strip();
        if (name.length() > MAX_LABEL_LENGTH) {
            throw ApiException.badRequest("invalid_name",
                    "Enter a name of at most " + MAX_LABEL_LENGTH + " characters.");
        }
        try {
            PublicKeyCredential<AuthenticatorAttestationResponse> parsed = this.json.treeToValue(credential,
                    new TypeReference<PublicKeyCredential<AuthenticatorAttestationResponse>>() {
                    });
            return this.operations.registerCredential(
                    new ImmutableRelyingPartyRegistrationRequest(options, new RelyingPartyPublicKey(parsed, name)));
        }
        catch (RuntimeException ex) {
            throw ApiException.badRequest("passkey_rejected", "The passkey could not be added.");
        }
    }

    /** First step of signing in: the options for the browser, as JSON. No account is named. */
    public String requestOptions(HttpServletRequest request) {
        PublicKeyCredentialRequestOptions options = this.operations
            .createCredentialRequestOptions(new ImmutablePublicKeyCredentialRequestOptionsRequest(ANONYMOUS));
        request.getSession(true).setAttribute(REQUEST_OPTIONS, options);
        return this.json.writeValueAsString(options);
    }

    /** Second step of signing in: returns the ID of the account the passkey belongs to. */
    public UUID authenticate(JsonNode credential, HttpServletRequest request) {
        PublicKeyCredentialRequestOptions options = take(request, REQUEST_OPTIONS,
                PublicKeyCredentialRequestOptions.class);
        try {
            PublicKeyCredential<AuthenticatorAssertionResponse> parsed = this.json.treeToValue(credential,
                    new TypeReference<PublicKeyCredential<AuthenticatorAssertionResponse>>() {
                    });
            PublicKeyCredentialUserEntity user = this.operations
                .authenticate(new RelyingPartyAuthenticationRequest(options, parsed));
            return PasskeyRepository.accountId(user.getId());
        }
        catch (RuntimeException ex) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "passkey_rejected",
                    "This passkey is not known here.");
        }
    }

    /** The options of the first step. They are used once, so that an answer cannot be replayed. */
    private static <T> T take(HttpServletRequest request, String attribute, Class<T> type) {
        HttpSession session = request.getSession(false);
        Object options = session != null ? session.getAttribute(attribute) : null;
        if (!type.isInstance(options)) {
            throw ApiException.badRequest("passkey_expired", "The passkey request has expired. Try again.");
        }
        session.removeAttribute(attribute);
        return type.cast(options);
    }
}
