package app.boardcraft.api;

import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;
import app.boardcraft.accounts.AccountSearch;
import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.AccountSessions;
import app.boardcraft.accounts.AccountSignIns;
import app.boardcraft.accounts.AccountService.ResetLink;
import app.boardcraft.accounts.AdminLog;
import app.boardcraft.accounts.AdminLog.Action;
import app.boardcraft.accounts.DisposableEmailDomains;
import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.AccountRemoval;
import app.boardcraft.boards.AccountRemoval.OwnedBoards;
import app.boardcraft.boards.GuestLinks;
import app.boardcraft.instances.ServerInstances;
import app.boardcraft.miro.MiroAuthorization;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.security.Passkeys;
import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardHistory;

/** For administrators only; the security configuration enforces that for everything under this path. */
@RestController
@RequestMapping("/api/admin")
class AdminController {

    record AccountRow(String id, String email, String name, boolean admin, boolean disabled, boolean hasPassword,
            int passkeys, boolean oidcConnected, boolean emailConfirmed, int ownedBoards, Instant createdAt,
            Instant lastSignInAt, int sessions) {
    }

    /** The page of an account: its row, the boards it owns with counts only, and its recent sign-ins. */
    record AccountDetails(AccountRow account, List<AccountRemoval.OwnedBoard> boards,
            List<AccountSignIns.SignIn> signIns) {
    }

    record CreateRequest(String email, String name, String language) {
    }

    /** The new account; the link to choose a password only when it was not emailed. */
    record Created(AccountRow account, boolean emailed, ResetLink link) {
    }

    record DisabledRequest(boolean disabled) {
    }

    record AdminRequest(boolean admin) {
    }

    /** A change of another account; a field left out stays as it is. */
    record EditRequest(String name, String email, Boolean emailConfirmed) {
    }

    /** The settings of the instance; a field left out of a change stays as it is. */
    record Settings(Boolean registrationOpen, Integer noteSize, Boolean videosEnabled, Boolean boardHistory,
            Boolean mcpEnabled, Boolean apiEnabled, Boolean miroImport, Boolean miroConnect, Boolean guestLinks,
            Integer videoUploadMb, List<String> blockedEmailDomains, List<String> allowedEmailDomains,
            Integer listedEmailDomains) {
    }

    /** The figures across the reachable instances, and the registered accounts for comparison. */
    record Totals(int people, int guests, int connections, int boards, int accounts) {
    }

    /** The cockpit: every instance, the totals and the history of the last hour. */
    record Cockpit(Instant now, UUID answeredBy, Totals totals, List<ServerInstances.Instance> instances,
            List<ServerInstances.Sample> history) {
    }

    private final AccountRepository accounts;

    private final ServerInstances instances;

    private final Clock clock;

    private final AccountService accountService;

    private final InstanceSettings instanceSettings;

    private final AccountRemoval removal;

    private final AdminLog log;

    private final BoardHistory history;

    private final AccountSessions sessions;

    private final Passkeys passkeys;

    private final AccountSignIns signIns;

    private final AccountSearch search;

    private final GuestLinks guestLinks;

    private final MiroAuthorization miro;

    private final DisposableEmailDomains disposableEmails;

    AdminController(GuestLinks guestLinks, AccountSearch search, AccountSignIns signIns, Passkeys passkeys, AccountRepository accounts, AccountService accountService,
            InstanceSettings instanceSettings, AccountRemoval removal, AdminLog log, AccountSessions sessions,
            BoardHistory history, MiroAuthorization miro, ServerInstances instances,
            DisposableEmailDomains disposableEmails, Clock clock) {
        this.disposableEmails = disposableEmails;
        this.instances = instances;
        this.clock = clock;
        this.miro = miro;
        this.search = search;
        this.guestLinks = guestLinks;
        this.signIns = signIns;
        this.passkeys = passkeys;
        this.history = history;
        this.sessions = sessions;
        this.removal = removal;
        this.log = log;
        this.accounts = accounts;
        this.accountService = accountService;
        this.instanceSettings = instanceSettings;
    }

    /** One page of the accounts that match, how many match and how many there are at all. */
    record AccountPage(List<AccountRow> accounts, int total, int all) {
    }

    /**
     * The accounts that match the search (in the name or the address, case ignored)
     * and the filter, in the chosen order, a page at a time.
     */
    @GetMapping("/accounts")
    AccountPage accounts(@RequestParam(required = false) String query,
            @RequestParam(required = false) String filter, @RequestParam(required = false) String order,
            @RequestParam(defaultValue = "0") int offset, @RequestParam(defaultValue = "50") int limit) {
        AccountSearch.Filter chosenFilter = AccountSearch.Filter.of(filter);
        AccountSearch.Order chosenOrder = AccountSearch.Order.of(order);
        if (chosenFilter == null || chosenOrder == null) {
            throw ApiException.badRequest("invalid_search", "Unknown filter or order.");
        }
        AccountSearch.Page page = this.search.find(query, chosenFilter, chosenOrder, offset, limit);
        Map<UUID, Integer> owned = this.removal.ownedBoardCounts();
        Map<UUID, Integer> sessions = this.sessions.counts();
        List<AccountRow> rows = page.ids()
            .stream()
            .flatMap((id) -> this.accounts.findById(id).stream())
            .map((account) -> row(account, owned, sessions))
            .toList();
        return new AccountPage(rows, page.total(), page.all());
    }

    /** Creates an account for somebody, also while registration is closed, and invites them. */
    @PostMapping("/accounts")
    @ResponseStatus(HttpStatus.CREATED)
    Created create(@RequestBody CreateRequest body, @AuthenticationPrincipal AccountPrincipal principal) {
        Account admin = this.accountService.require(principal.id());
        AccountService.Invitation invitation = this.accountService.invite(body.email(), body.name(), body.language(),
                admin.displayName());
        this.log.record(principal.id(), Action.CREATED, invitation.account(),
                Map.of("emailed", invitation.emailed()));
        return new Created(row(invitation.account()), invitation.emailed(), invitation.link());
    }

    /** One account with what its page shows; the administrator's own too. */
    @GetMapping("/accounts/{id}")
    AccountDetails account(@PathVariable String id) {
        Account account = this.accounts.findById(id(id)).orElseThrow(ApiException::notFound);
        return new AccountDetails(row(account), this.removal.ownedBoards(account.id()),
                this.signIns.recent(account.id()));
    }

    @PostMapping("/accounts/{id}/password-reset-link")
    ResetLink passwordResetLink(@PathVariable String id, @AuthenticationPrincipal AccountPrincipal principal) {
        UUID accountId = id(id);
        ResetLink link = this.accountService.createPasswordResetLink(accountId);
        this.log.record(principal.id(), Action.RESET_LINK, this.accountService.require(accountId), Map.of());
        return link;
    }

    @PutMapping("/accounts/{id}/disabled")
    AccountRow disabled(@PathVariable String id, @RequestBody DisabledRequest body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Account account = this.accountService.setDisabled(principal.id(), id(id), body.disabled());
        this.log.record(principal.id(), body.disabled() ? Action.DISABLED : Action.ENABLED, account, Map.of());
        return row(account);
    }

    @PutMapping("/accounts/{id}/admin")
    AccountRow admin(@PathVariable String id, @RequestBody AdminRequest body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Account account = this.accountService.setAdmin(principal.id(), id(id), body.admin());
        this.log.record(principal.id(), body.admin() ? Action.MADE_ADMIN : Action.REMOVED_ADMIN, account, Map.of());
        return row(account);
    }

    /** Changes the name, the address or the confirmation of another account. */
    @PatchMapping("/accounts/{id}")
    AccountRow edit(@PathVariable String id, @RequestBody EditRequest body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        UUID accountId = id(id);
        Map<String, Object> changed = this.accountService.edit(principal.id(), accountId, body.name(), body.email(),
                Boolean.TRUE.equals(body.emailConfirmed()));
        Account account = this.accountService.require(accountId);
        if (!changed.isEmpty()) {
            this.log.record(principal.id(), Action.EDITED, account, changed);
        }
        return row(account);
    }

    /** The passkeys of another account. */
    @GetMapping("/accounts/{id}/passkeys")
    List<AccountController.PasskeyView> passkeys(@PathVariable String id,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Account account = this.accountService.other(principal.id(), id(id));
        return this.passkeys.of(account.id()).stream().map(AccountController.PasskeyView::of).toList();
    }

    /** Removes a passkey of another account, unless it is its last way to sign in. */
    @DeleteMapping("/accounts/{id}/passkeys/{passkey}")
    AccountRow removePasskey(@PathVariable String id, @PathVariable String passkey,
            @AuthenticationPrincipal AccountPrincipal principal) {
        Account account = this.accountService.other(principal.id(), id(id));
        String name = this.passkeys.of(account.id())
            .stream()
            .filter((record) -> record.getCredentialId().toBase64UrlString().equals(passkey))
            .map((record) -> record.getLabel())
            .findFirst()
            .orElseThrow(ApiException::notFound);
        if (!this.passkeys.remove(account.id(), passkey, AccountService.NO_WAY_LEFT)) {
            throw ApiException.notFound();
        }
        this.log.record(principal.id(), Action.PASSKEY_REMOVED, account, Map.of("passkey", name));
        return row(this.accountService.require(account.id()));
    }

    /** Disconnects the OIDC identity of another account, unless it is its last way to sign in. */
    @DeleteMapping("/accounts/{id}/oidc")
    AccountRow disconnectOidc(@PathVariable String id, @AuthenticationPrincipal AccountPrincipal principal) {
        Account before = this.accountService.other(principal.id(), id(id));
        Account account = this.accountService.disconnectOidcOf(principal.id(), before.id());
        if (before.oidcConnected()) {
            this.log.record(principal.id(), Action.OIDC_DISCONNECTED, account, Map.of());
        }
        return row(account);
    }

    /** Ends every session of another account, so that it has to sign in again everywhere. */
    @PostMapping("/accounts/{id}/sign-out")
    AccountRow signOut(@PathVariable String id, @AuthenticationPrincipal AccountPrincipal principal) {
        Account account = this.accountService.other(principal.id(), id(id));
        this.sessions.endAll(account.id());
        this.log.record(principal.id(), Action.SIGNED_OUT, account, Map.of());
        return row(account);
    }

    /** Deletes an account; {@code boards} says what happens to the boards it owns. */
    @DeleteMapping("/accounts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id, @RequestParam(required = false) String boards,
            @AuthenticationPrincipal AccountPrincipal principal) {
        UUID accountId = id(id);
        OwnedBoards choice = OwnedBoards.of(boards);
        Account account = this.accountService.other(principal.id(), accountId);
        int owned = this.removal.ownedBoardCounts().getOrDefault(accountId, 0);
        this.removal.delete(principal.id(), accountId, choice);
        this.log.record(principal.id(), Action.DELETED, account,
                owned == 0 ? Map.of() : Map.of("boards", owned, "choice", boards));
    }

    /** How the server instances are doing (#95); counts only, nobody named. */
    @GetMapping("/cockpit")
    Cockpit cockpit() {
        // The answering instance reports first, so that its figures are fresh.
        this.instances.beat();
        List<ServerInstances.Instance> all = this.instances.all();
        List<ServerInstances.Instance> reachable = all.stream().filter(ServerInstances.Instance::reachable).toList();
        Totals totals = new Totals(reachable.stream().mapToInt(ServerInstances.Instance::people).sum(),
                reachable.stream().mapToInt(ServerInstances.Instance::guests).sum(),
                reachable.stream().mapToInt(ServerInstances.Instance::connections).sum(),
                reachable.stream().mapToInt(ServerInstances.Instance::boards).sum(), this.accounts.count());
        return new Cockpit(this.clock.instant(), this.instances.id(), totals, all, this.instances.history());
    }

    /** The log of what administrators did, newest first, a page at a time. */
    @GetMapping("/log")
    List<AdminLog.Entry> log(@RequestParam(required = false) Long before,
            @RequestParam(defaultValue = "50") int limit) {
        return this.log.page(before, limit);
    }

    @GetMapping("/settings")
    Settings settings() {
        return new Settings(this.instanceSettings.registrationOpen(), this.instanceSettings.noteSize(),
                this.instanceSettings.videosEnabled(), this.history.onForInstance(),
                this.instanceSettings.mcpEnabled(), this.instanceSettings.apiEnabled(),
                this.instanceSettings.miroImport(), this.miro.configured(),
                this.guestLinks.available(), this.instanceSettings.videoUploadMb(),
                this.instanceSettings.blockedEmailDomains(), this.instanceSettings.allowedEmailDomains(),
                this.disposableEmails.listedCount());
    }

    @PutMapping("/settings")
    Settings updateSettings(@RequestBody Settings settings, @AuthenticationPrincipal AccountPrincipal principal) {
        if (settings.noteSize() != null && !InstanceSettings.validNoteSize(settings.noteSize())) {
            throw ApiException.badRequest("invalid_note_size",
                    "The size of new sticky notes must be a multiple of %d from %d to %d."
                        .formatted(InstanceSettings.NOTE_SIZE_STEP, InstanceSettings.MIN_NOTE_SIZE,
                                InstanceSettings.MAX_NOTE_SIZE));
        }
        if (settings.videoUploadMb() != null && !InstanceSettings.validVideoUploadMb(settings.videoUploadMb())) {
            throw ApiException.badRequest("invalid_video_limit",
                    "The largest video file must be from 0 to %d MB.".formatted(InstanceSettings.MAX_VIDEO_UPLOAD_MB));
        }
        List<String> blockedDomains = checkedDomains(settings.blockedEmailDomains());
        List<String> allowedDomains = checkedDomains(settings.allowedEmailDomains());
        Map<String, Object> changed = new LinkedHashMap<>();
        if (settings.registrationOpen() != null
                && settings.registrationOpen() != this.instanceSettings.registrationOpen()) {
            this.instanceSettings.setRegistrationOpen(settings.registrationOpen());
            changed.put("registrationOpen", settings.registrationOpen());
        }
        if (settings.videosEnabled() != null && settings.videosEnabled() != this.instanceSettings.videosEnabled()) {
            this.instanceSettings.setVideosEnabled(settings.videosEnabled());
            changed.put("videosEnabled", settings.videosEnabled());
        }
        if (settings.boardHistory() != null && settings.boardHistory() != this.history.onForInstance()) {
            this.history.setOnForInstance(settings.boardHistory());
            changed.put("boardHistory", settings.boardHistory());
        }
        if (settings.mcpEnabled() != null && settings.mcpEnabled() != this.instanceSettings.mcpEnabled()) {
            this.instanceSettings.setMcpEnabled(settings.mcpEnabled());
            changed.put("mcpEnabled", settings.mcpEnabled());
        }
        if (settings.apiEnabled() != null && settings.apiEnabled() != this.instanceSettings.apiEnabled()) {
            this.instanceSettings.setApiEnabled(settings.apiEnabled());
            changed.put("apiEnabled", settings.apiEnabled());
        }
        if (settings.guestLinks() != null && settings.guestLinks() != this.guestLinks.available()) {
            this.guestLinks.setAvailable(settings.guestLinks());
            changed.put("guestLinks", settings.guestLinks());
        }
        if (settings.miroImport() != null && settings.miroImport() != this.instanceSettings.miroImport()) {
            this.instanceSettings.setMiroImport(settings.miroImport());
            changed.put("miroImport", settings.miroImport());
        }
        if (settings.noteSize() != null && settings.noteSize() != this.instanceSettings.noteSize()) {
            this.instanceSettings.setNoteSize(settings.noteSize());
            changed.put("noteSize", settings.noteSize());
        }
        if (settings.videoUploadMb() != null && settings.videoUploadMb() != this.instanceSettings.videoUploadMb()) {
            this.instanceSettings.setVideoUploadMb(settings.videoUploadMb());
            changed.put("videoUploadMb", settings.videoUploadMb());
        }
        if (blockedDomains != null && !blockedDomains.equals(this.instanceSettings.blockedEmailDomains())) {
            this.instanceSettings.setBlockedEmailDomains(blockedDomains);
            changed.put("blockedEmailDomains", blockedDomains);
        }
        if (allowedDomains != null && !allowedDomains.equals(this.instanceSettings.allowedEmailDomains())) {
            this.instanceSettings.setAllowedEmailDomains(allowedDomains);
            changed.put("allowedEmailDomains", allowedDomains);
        }
        if (!changed.isEmpty()) {
            this.log.record(principal.id(), Action.SETTINGS, null, changed);
        }
        return settings();
    }

    /** The domains of a change, checked, or null when the change leaves them out. */
    private static List<String> checkedDomains(List<String> entries) {
        if (entries == null) {
            return null;
        }
        return DisposableEmailDomains.checkedDomains(entries)
            .orElseThrow(() -> ApiException.badRequest("invalid_email_domain",
                    "Enter one domain per line, such as example.com, and at most %d."
                        .formatted(DisposableEmailDomains.MAX_OWN_DOMAINS)));
    }

    private AccountRow row(Account account) {
        return row(account, this.removal.ownedBoardCounts(), this.sessions.counts());
    }

    private AccountRow row(Account account, Map<UUID, Integer> owned, Map<UUID, Integer> sessions) {
        return new AccountRow(account.id().toString(), account.email(), account.displayName(), account.admin(),
                account.disabled(), account.hasPassword(), this.accountService.passkeyCount(account.id()),
                account.oidcConnected(), account.emailConfirmed(), owned.getOrDefault(account.id(), 0),
                account.createdAt(), account.lastSignInAt(), sessions.getOrDefault(account.id(), 0));
    }

    private static UUID id(String id) {
        try {
            return UUID.fromString(id);
        }
        catch (IllegalArgumentException ex) {
            throw ApiException.notFound();
        }
    }
}
