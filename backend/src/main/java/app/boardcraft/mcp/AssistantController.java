package app.boardcraft.mcp;

import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/** The settings section "Assistants": the MCP address, connected apps and personal access tokens. */
@RestController
@RequestMapping("/api/account/assistants")
class AssistantController {

    static final int MAX_NAME = 60;

    private static final Set<Integer> EXPIRIES = Set.of(30, 90, 365);

    /**
     * @param enabled whether the MCP server is on
     * @param api whether the public API is on
     * @param apiAddress the public API's address, followed by {@code /docs} for its Swagger page
     */
    record Overview(boolean enabled, String address, boolean api, String apiAddress, List<OAuthFlow.Connected> apps,
            List<AccessTokens.Personal> tokens) {
    }

    /** @param days 30, 90, 365, or null for a token that does not expire */
    record NewToken(String name, String access, Integer days) {
    }

    record Created(String token, List<AccessTokens.Personal> tokens) {
    }

    private final AccessTokens tokens;

    private final OAuthFlow flow;

    private final InstanceSettings instance;

    AssistantController(AccessTokens tokens, OAuthFlow flow, InstanceSettings instance) {
        this.tokens = tokens;
        this.flow = flow;
        this.instance = instance;
    }

    @GetMapping
    Overview overview(@AuthenticationPrincipal AccountPrincipal principal) {
        return new Overview(this.instance.mcpEnabled(), this.flow.resource(), this.instance.apiEnabled(),
                this.flow.issuer() + "/api/v1", this.flow.connected(principal.id()), this.tokens.personal(principal.id()));
    }

    @PostMapping("/tokens")
    ResponseEntity<Created> create(@RequestBody NewToken request, @AuthenticationPrincipal AccountPrincipal principal) {
        String token = this.tokens
            .createPersonal(principal.id(), name(request), scope(request), validity(request))
            .orElseThrow(AssistantController::tooMany);
        return ResponseEntity.status(HttpStatus.CREATED).body(new Created(token, this.tokens.personal(principal.id())));
    }

    static String name(NewToken request) {
        String name = request.name() != null ? request.name().strip() : "";
        if (name.isEmpty() || name.length() > MAX_NAME) {
            throw ApiException.badRequest("invalid_name", "Give the token a name of up to %d characters.".formatted(MAX_NAME));
        }
        return name;
    }

    static String scope(NewToken request) {
        return switch (request.access() != null ? request.access() : "") {
            case "read" -> Scopes.READ;
            case "write" -> Scopes.READ + " " + Scopes.WRITE;
            default -> throw ApiException.badRequest("invalid_access", "Access has to be \"read\" or \"write\".");
        };
    }

    static Duration validity(NewToken request) {
        if (request.days() != null && !EXPIRIES.contains(request.days())) {
            throw ApiException.badRequest("invalid_expiry", "A token expires after 30, 90 or 365 days, or never.");
        }
        return request.days() != null ? Duration.ofDays(request.days()) : null;
    }

    static ApiException tooMany() {
        return ApiException.conflict("too_many_tokens",
                "You have %d tokens. Revoke one before you create another.".formatted(AccessTokens.MOST_PERSONAL));
    }

    @DeleteMapping("/tokens/{id}")
    ResponseEntity<Void> revoke(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        if (!this.tokens.revokePersonal(principal.id(), id)) {
            throw ApiException.notFound();
        }
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/apps/{id}")
    ResponseEntity<Void> disconnect(@PathVariable UUID id, @AuthenticationPrincipal AccountPrincipal principal) {
        if (!this.flow.disconnect(principal.id(), id)) {
            throw ApiException.notFound();
        }
        return ResponseEntity.noContent().build();
    }
}
