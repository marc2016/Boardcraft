package app.boardcraft.api;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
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
import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.AccountService.ResetLink;
import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.boards.AccountRemoval;
import app.boardcraft.boards.AccountRemoval.OwnedBoards;
import app.boardcraft.security.AccountPrincipal;
import app.boardcraft.web.ApiException;

/** For administrators only; the security configuration enforces that for everything under this path. */
@RestController
@RequestMapping("/api/admin")
class AdminController {

    record AccountRow(String id, String email, String name, boolean admin, boolean disabled, boolean hasPassword,
            int passkeys, boolean oidcConnected, boolean emailConfirmed, int ownedBoards, Instant createdAt,
            Instant lastSignInAt) {
    }

    record DisabledRequest(boolean disabled) {
    }

    record AdminRequest(boolean admin) {
    }

    /** The settings of the instance; a field left out of a change stays as it is. */
    record Settings(Boolean registrationOpen, Integer noteSize, Boolean videosEnabled) {
    }

    private final AccountRepository accounts;

    private final AccountService accountService;

    private final InstanceSettings instanceSettings;

    private final AccountRemoval removal;

    AdminController(AccountRepository accounts, AccountService accountService, InstanceSettings instanceSettings,
            AccountRemoval removal) {
        this.removal = removal;
        this.accounts = accounts;
        this.accountService = accountService;
        this.instanceSettings = instanceSettings;
    }

    @GetMapping("/accounts")
    List<AccountRow> accounts() {
        Map<UUID, Integer> owned = this.removal.ownedBoardCounts();
        return this.accounts.findAll().stream().map((account) -> row(account, owned)).toList();
    }

    @PostMapping("/accounts/{id}/password-reset-link")
    ResetLink passwordResetLink(@PathVariable String id) {
        try {
            return this.accountService.createPasswordResetLink(UUID.fromString(id));
        }
        catch (IllegalArgumentException ex) {
            throw ApiException.notFound();
        }
    }

    @PutMapping("/accounts/{id}/disabled")
    AccountRow disabled(@PathVariable String id, @RequestBody DisabledRequest body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        return row(this.accountService.setDisabled(principal.id(), id(id), body.disabled()));
    }

    @PutMapping("/accounts/{id}/admin")
    AccountRow admin(@PathVariable String id, @RequestBody AdminRequest body,
            @AuthenticationPrincipal AccountPrincipal principal) {
        return row(this.accountService.setAdmin(principal.id(), id(id), body.admin()));
    }

    /** Deletes an account; {@code boards} says what happens to the boards it owns. */
    @DeleteMapping("/accounts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id, @RequestParam(required = false) String boards,
            @AuthenticationPrincipal AccountPrincipal principal) {
        this.removal.delete(principal.id(), id(id), OwnedBoards.of(boards));
    }

    @GetMapping("/settings")
    Settings settings() {
        return new Settings(this.instanceSettings.registrationOpen(), this.instanceSettings.noteSize(),
                this.instanceSettings.videosEnabled());
    }

    @PutMapping("/settings")
    Settings updateSettings(@RequestBody Settings settings) {
        if (settings.noteSize() != null && !InstanceSettings.validNoteSize(settings.noteSize())) {
            throw ApiException.badRequest("invalid_note_size",
                    "The size of new sticky notes must be a multiple of %d from %d to %d."
                        .formatted(InstanceSettings.NOTE_SIZE_STEP, InstanceSettings.MIN_NOTE_SIZE,
                                InstanceSettings.MAX_NOTE_SIZE));
        }
        if (settings.registrationOpen() != null) {
            this.instanceSettings.setRegistrationOpen(settings.registrationOpen());
        }
        if (settings.videosEnabled() != null) {
            this.instanceSettings.setVideosEnabled(settings.videosEnabled());
        }
        if (settings.noteSize() != null) {
            this.instanceSettings.setNoteSize(settings.noteSize());
        }
        return settings();
    }

    private AccountRow row(Account account) {
        return row(account, this.removal.ownedBoardCounts());
    }

    private AccountRow row(Account account, Map<UUID, Integer> owned) {
        return new AccountRow(account.id().toString(), account.email(), account.displayName(), account.admin(),
                account.disabled(), account.hasPassword(), this.accountService.passkeyCount(account.id()),
                account.oidcConnected(), account.emailConfirmed(), owned.getOrDefault(account.id(), 0),
                account.createdAt(), account.lastSignInAt());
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
