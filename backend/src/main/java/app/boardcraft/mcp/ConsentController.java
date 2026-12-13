package app.boardcraft.mcp;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/** The consent page of the web app asks here what a client wants, and says what the person decided. */
@RestController
@RequestMapping("/api/oauth/requests")
class ConsentController {

    record Decision(boolean allow) {
    }

    record Answer(String redirect) {
    }

    private final OAuthFlow flow;

    private final InstanceSettings instance;

    ConsentController(OAuthFlow flow, InstanceSettings instance) {
        this.flow = flow;
        this.instance = instance;
    }

    @GetMapping("/{id}")
    OAuthFlow.Pending request(@PathVariable UUID id) {
        requireOn();
        return this.flow.pending(id).orElseThrow(ApiException::notFound);
    }

    @PostMapping("/{id}")
    Answer decide(@PathVariable UUID id, @RequestBody Decision decision,
            @AuthenticationPrincipal AccountPrincipal principal) {
        requireOn();
        return this.flow.decide(id, principal.id(), decision.allow())
            .map(Answer::new)
            .orElseThrow(ApiException::notFound);
    }

    private void requireOn() {
        if (!this.instance.mcpEnabled()) {
            throw ApiException.notFound();
        }
    }

}
