package app.boardcraft.mcp;

import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

import app.boardcraft.accounts.InstanceSettings;

/**
 * Boardcraft as OAuth 2.1 authorization server for MCP clients: metadata,
 * client registration, the start of the authorization and the token endpoint.
 * The person's consent happens in the web app, see {@link ConsentController}.
 */
@RestController
class OAuthController {

    /** Registrations one address may make in an hour. */
    private static final int REGISTRATIONS_PER_HOUR = 20;

    private final OAuthFlow flow;

    private final OAuthClients clients;

    private final InstanceSettings instance;

    private final RateWindows registrations;

    OAuthController(OAuthFlow flow, OAuthClients clients, InstanceSettings instance, Clock clock) {
        this.flow = flow;
        this.clients = clients;
        this.instance = instance;
        this.registrations = new RateWindows(clock, Duration.ofHours(1), REGISTRATIONS_PER_HOUR);
    }

    /** RFC 9728, at the address for the resource /mcp and at the plain one. */
    @GetMapping({ "/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp" })
    ResponseEntity<Map<String, Object>> protectedResource() {
        requireOn();
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("resource", this.flow.resource());
        json.put("authorization_servers", List.of(this.flow.issuer()));
        json.put("scopes_supported", List.of(Scopes.READ, Scopes.WRITE));
        json.put("bearer_methods_supported", List.of("header"));
        json.put("resource_name", "Boardcraft");
        return metadata(json);
    }

    /** RFC 8414. */
    @GetMapping({ "/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/mcp" })
    ResponseEntity<Map<String, Object>> authorizationServer() {
        requireOn();
        String issuer = this.flow.issuer();
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("issuer", issuer);
        json.put("authorization_endpoint", issuer + "/oauth/authorize");
        json.put("token_endpoint", issuer + "/oauth/token");
        json.put("registration_endpoint", issuer + "/oauth/register");
        json.put("revocation_endpoint", issuer + "/oauth/revoke");
        json.put("scopes_supported", Scopes.SUPPORTED);
        json.put("response_types_supported", List.of("code"));
        json.put("response_modes_supported", List.of("query"));
        json.put("grant_types_supported", List.of("authorization_code", "refresh_token"));
        json.put("token_endpoint_auth_methods_supported", List.of("none"));
        json.put("revocation_endpoint_auth_methods_supported", List.of("none"));
        json.put("code_challenge_methods_supported", List.of("S256"));
        json.put("client_id_metadata_document_supported", true);
        json.put("authorization_response_iss_parameter_supported", true);
        return metadata(json);
    }

    /** RFC 7591, for public clients only. */
    @PostMapping(path = "/oauth/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Map<String, Object>> register(@RequestBody JsonNode body, HttpServletRequest request) {
        requireOn();
        if (this.registrations.take(request.getRemoteAddr(), 1) > 0) {
            throw new OAuthError("slow_down", "Too many registrations from this address. Try again later.", 429);
        }
        if (body == null || !body.isObject()) {
            throw new OAuthError("invalid_client_metadata", "The body must be a JSON object.");
        }
        JsonNode uris = body.path("redirect_uris");
        if (!uris.isArray() || uris.isEmpty() || uris.size() > OAuthClients.MOST_REDIRECT_URIS) {
            throw new OAuthError("invalid_redirect_uri",
                    "Give one to %d redirect_uris.".formatted(OAuthClients.MOST_REDIRECT_URIS));
        }
        List<String> redirects = new ArrayList<>();
        for (JsonNode uri : uris) {
            String value = uri.asString(null);
            if (!RedirectUris.acceptable(value)) {
                throw new OAuthError("invalid_redirect_uri",
                        "Redirect addresses must use https, or http on localhost, 127.0.0.1 or [::1].");
            }
            redirects.add(value);
        }
        JsonNode grants = body.path("grant_types");
        if (grants.isArray()) {
            for (JsonNode grant : grants) {
                String type = grant.asString("");
                if (!type.equals("authorization_code") && !type.equals("refresh_token")) {
                    throw new OAuthError("invalid_client_metadata", "Only authorization_code and refresh_token.");
                }
            }
        }
        String name = body.path("client_name").asString("").strip();
        if (name.isEmpty()) {
            name = RedirectUris.host(redirects.getFirst());
        }
        if (name.length() > OAuthClients.MAX_NAME) {
            throw new OAuthError("invalid_client_metadata",
                    "client_name may have at most %d characters.".formatted(OAuthClients.MAX_NAME));
        }
        OAuthClient client = this.clients.register(name, redirects);
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("client_id", client.clientId());
        json.put("client_id_issued_at", System.currentTimeMillis() / 1000);
        json.put("client_name", client.name());
        json.put("redirect_uris", client.redirectUris());
        json.put("grant_types", List.of("authorization_code", "refresh_token"));
        json.put("response_types", List.of("code"));
        json.put("token_endpoint_auth_method", "none");
        return ResponseEntity.status(HttpStatus.CREATED).headers(open()).body(json);
    }

    /**
     * Checks the request and hands the person to the consent page of the web
     * app. Until client and redirect address are known to be right, errors are
     * shown here and never sent anywhere.
     */
    @GetMapping("/oauth/authorize")
    ResponseEntity<String> authorize(@RequestParam MultiValueMap<String, String> params) {
        if (!this.instance.mcpEnabled()) {
            return page(HttpStatus.NOT_FOUND, "Assistants are switched off on this Boardcraft.");
        }
        for (String key : params.keySet()) {
            if (params.get(key).size() > 1) {
                return page(HttpStatus.BAD_REQUEST, "The request names " + key + " more than once.");
            }
        }
        String clientId = params.getFirst("client_id");
        String redirectUri = params.getFirst("redirect_uri");
        OAuthClient client = this.clients.find(clientId).orElse(null);
        if (client == null) {
            return page(HttpStatus.BAD_REQUEST, "The app that sent you here is not known to Boardcraft.");
        }
        if (redirectUri == null && client.redirectUris().size() == 1) {
            redirectUri = client.redirectUris().getFirst();
        }
        if (redirectUri == null || !client.allows(redirectUri)) {
            return page(HttpStatus.BAD_REQUEST, "The app that sent you here asked to return to an address it did not register.");
        }
        String state = params.getFirst("state");
        String back = redirectUri;
        if (!"code".equals(params.getFirst("response_type"))) {
            return redirect(this.flow.errorRedirect(back, "unsupported_response_type", "Only code.", state));
        }
        String challenge = params.getFirst("code_challenge");
        if (challenge == null || !"S256".equals(params.getFirst("code_challenge_method"))
                || !challenge.matches("[A-Za-z0-9\\-._~]{43,128}")) {
            return redirect(this.flow.errorRedirect(back, "invalid_request", "PKCE with S256 is required.", state));
        }
        String resource = params.getFirst("resource");
        if (resource != null && !sameResource(resource)) {
            return redirect(this.flow.errorRedirect(back, "invalid_target", "Unknown resource.", state));
        }
        String scope = Scopes.requested(params.getFirst("scope"));
        if (scope == null) {
            return redirect(this.flow.errorRedirect(back, "invalid_scope", "Unknown scope.", state));
        }
        if (state != null && state.length() > 1000) {
            return redirect(this.flow.errorRedirect(back, "invalid_request", "state is too long.", null));
        }
        this.clients.used(client.clientId());
        UUID id = this.flow.begin(client, redirectUri, state, challenge, scope);
        return redirect(this.flow.issuer() + "/connect/" + id);
    }

    @PostMapping(path = "/oauth/token", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    ResponseEntity<Map<String, Object>> token(@RequestParam MultiValueMap<String, String> params) {
        requireOn();
        String resource = params.getFirst("resource");
        if (resource != null && !sameResource(resource)) {
            throw new OAuthError("invalid_target", "Unknown resource.");
        }
        if (params.getFirst("client_secret") != null) {
            throw new OAuthError("invalid_client", "Boardcraft knows public clients only.", 401);
        }
        String grantType = params.getFirst("grant_type");
        OAuthFlow.Tokens tokens;
        if ("authorization_code".equals(grantType)) {
            tokens = this.flow.exchange(params.getFirst("client_id"), params.getFirst("code"),
                    params.getFirst("redirect_uri"), params.getFirst("code_verifier"));
        }
        else if ("refresh_token".equals(grantType)) {
            tokens = this.flow.refresh(params.getFirst("client_id"), params.getFirst("refresh_token"),
                    params.getFirst("scope"));
        }
        else {
            throw new OAuthError("unsupported_grant_type", "Only authorization_code and refresh_token.");
        }
        HttpHeaders headers = open();
        headers.setCacheControl(CacheControl.noStore());
        headers.setPragma("no-cache");
        return ResponseEntity.ok().headers(headers).body(tokens.json());
    }

    @PostMapping(path = "/oauth/revoke", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    ResponseEntity<Void> revoke(@RequestParam MultiValueMap<String, String> params) {
        requireOn();
        this.flow.revoke(params.getFirst("token"));
        return ResponseEntity.ok().headers(open()).build();
    }

    @ExceptionHandler(OAuthError.class)
    ResponseEntity<Map<String, Object>> error(OAuthError error) {
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("error", error.error());
        json.put("error_description", error.getMessage());
        HttpHeaders headers = open();
        headers.setCacheControl(CacheControl.noStore());
        return ResponseEntity.status(error.status()).headers(headers).body(json);
    }

    @ExceptionHandler(Off.class)
    ResponseEntity<Void> off() {
        return ResponseEntity.notFound().build();
    }

    private boolean sameResource(String resource) {
        String mine = this.flow.resource();
        return resource.equals(mine) || resource.equals(mine + "/") || resource.equals(this.flow.issuer())
                || resource.equals(this.flow.issuer() + "/");
    }

    private void requireOn() {
        if (!this.instance.mcpEnabled()) {
            throw new Off();
        }
    }

    private static ResponseEntity<Map<String, Object>> metadata(Map<String, Object> json) {
        HttpHeaders headers = open();
        headers.setCacheControl(CacheControl.maxAge(Duration.ofHours(1)));
        return ResponseEntity.ok().headers(headers).body(json);
    }

    /** Readable by browser-based clients; no cookies are involved. */
    private static HttpHeaders open() {
        HttpHeaders headers = new HttpHeaders();
        headers.setAccessControlAllowOrigin("*");
        return headers;
    }

    private static ResponseEntity<String> redirect(String location) {
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(location)).build();
    }

    private static ResponseEntity<String> page(HttpStatus status, String message) {
        String html = """
                <!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
                <title>Boardcraft</title>
                <body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem">
                <h1 style="font-size:1.25rem">This connection cannot be made</h1><p>%s</p></body></html>
                """.formatted(message.replace("&", "&amp;").replace("<", "&lt;"));
        return ResponseEntity.status(status).contentType(MediaType.TEXT_HTML).body(html);
    }

    /** The MCP server is switched off: everything here answers as if it did not exist. */
    static final class Off extends RuntimeException {

        Off() {
            super(null, null, false, false);
        }
    }
}
