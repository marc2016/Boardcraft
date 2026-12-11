package app.boardcraft.api;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.accounts.Account;
import app.boardcraft.accounts.AccountRepository;
import app.boardcraft.accounts.AccountService;
import app.boardcraft.accounts.AccountService.ResetLink;
import app.boardcraft.accounts.InstanceSettings;
import app.boardcraft.web.ApiException;

/** For administrators only; the security configuration enforces that for everything under this path. */
@RestController
@RequestMapping("/api/admin")
class AdminController {

    record AccountRow(String id, String email, String name, boolean admin, boolean hasPassword, int passkeys,
            boolean oidcConnected, boolean emailConfirmed, Instant createdAt, Instant lastSignInAt) {
    }

    record Settings(boolean registrationOpen) {
    }

    private final AccountRepository accounts;

    private final AccountService accountService;

    private final InstanceSettings instanceSettings;

    AdminController(AccountRepository accounts, AccountService accountService, InstanceSettings instanceSettings) {
        this.accounts = accounts;
        this.accountService = accountService;
        this.instanceSettings = instanceSettings;
    }

    @GetMapping("/accounts")
    List<AccountRow> accounts() {
        return this.accounts.findAll().stream().map(this::row).toList();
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

    @GetMapping("/settings")
    Settings settings() {
        return new Settings(this.instanceSettings.registrationOpen());
    }

    @PutMapping("/settings")
    Settings updateSettings(@RequestBody Settings settings) {
        this.instanceSettings.setRegistrationOpen(settings.registrationOpen());
        return settings();
    }

    private AccountRow row(Account account) {
        return new AccountRow(account.id().toString(), account.email(), account.displayName(), account.admin(),
                account.hasPassword(), this.accountService.passkeyCount(account.id()), account.oidcConnected(),
                account.emailConfirmed(), account.createdAt(), account.lastSignInAt());
    }
}
