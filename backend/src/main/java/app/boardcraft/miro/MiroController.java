package app.boardcraft.miro;

import java.net.URI;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/**
 * Importing boards from Miro: whether it is offered, connecting Miro, and
 * starting and following an import. See design.md of the change
 * import-boards-from-miro.
 */
@RestController
@RequestMapping("/api/miro")
class MiroController {

    /** What the import dialog needs to know before it starts. */
    record Status(boolean enabled, boolean oauth, boolean connected) {
    }

    /** The link of the board, and a token unless the person connected Miro. Never logged or echoed. */
    record ImportRequest(String link, String token) {

        @Override
        public String toString() {
            return "ImportRequest[link=" + this.link + "]";
        }
    }

    private final MiroImports imports;

    private final MiroAuthorization authorization;

    private final InstanceSettings settings;

    private final BoardcraftSettings instance;

    MiroController(MiroImports imports, MiroAuthorization authorization, InstanceSettings settings,
            BoardcraftSettings instance) {
        this.imports = imports;
        this.authorization = authorization;
        this.settings = settings;
        this.instance = instance;
    }

    @GetMapping
    Status status(@AuthenticationPrincipal AccountPrincipal principal) {
        return new Status(this.settings.miroImport(), this.authorization.configured(),
                this.authorization.connected(principal.id()));
    }

    /** Sends the person to Miro to allow access to their boards. */
    @GetMapping("/connect")
    ResponseEntity<Void> connect(@AuthenticationPrincipal AccountPrincipal principal) {
        if (!this.settings.miroImport() || !this.authorization.configured()) {
            return back("unavailable");
        }
        return ResponseEntity.status(HttpStatus.FOUND).location(this.authorization.start(principal.id())).build();
    }

    /** Where Miro sends the person back to, with the answer to the request for access. */
    @GetMapping("/callback")
    ResponseEntity<Void> callback(@AuthenticationPrincipal AccountPrincipal principal,
            @RequestParam(required = false) String code, @RequestParam(required = false) String state) {
        boolean connected = this.settings.miroImport() && this.authorization.finish(principal.id(), code, state);
        return back(connected ? "connected" : "failed");
    }

    @PostMapping("/imports")
    @ResponseStatus(HttpStatus.CREATED)
    MiroImports.View start(@AuthenticationPrincipal AccountPrincipal principal, @RequestBody ImportRequest body) {
        return this.imports.start(principal.id(), body.link(), body.token());
    }

    @GetMapping("/imports/{id}")
    MiroImports.View get(@AuthenticationPrincipal AccountPrincipal principal, @PathVariable UUID id) {
        return this.imports.get(principal.id(), id).orElseThrow(ApiException::notFound);
    }

    /** Back to the overview, where the import dialog opens again and says how connecting went. */
    private ResponseEntity<Void> back(String outcome) {
        return ResponseEntity.status(HttpStatus.FOUND)
            .location(URI.create(this.instance.link("/?miro=" + outcome)))
            .build();
    }
}
