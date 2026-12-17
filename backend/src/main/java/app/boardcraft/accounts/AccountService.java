package app.boardcraft.accounts;

import java.io.Serializable;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalLong;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.boardcraft.accounts.AccountTokens.Purpose;
import app.boardcraft.accounts.AccountTokens.Redeemed;
import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.web.ApiException;

/** Everything that creates or changes accounts and decides whether a sign-in is accepted. */
@Service
public class AccountService {

    static final Duration EMAILED_RESET_VALIDITY = Duration.ofHours(1);

    /** How long the link of an account an administrator created works. */
    static final Duration INVITATION_VALIDITY = Duration.ofDays(7);

    static final Duration GENERATED_RESET_VALIDITY = Duration.ofHours(24);

    static final Duration CONFIRMATION_VALIDITY = Duration.ofHours(24);

    private static final int MAX_NAME_LENGTH = 100;

    private static final int MAX_EMAIL_LENGTH = 254;

    private static final Pattern EMAIL = Pattern.compile("[^@\\s]+@[^@\\s]+");

    /** A reset link an administrator generated. */
    public record ResetLink(String url, Instant expiresAt) {
    }

    /** The outcome of registering: either signed in at once or waiting for the confirmation. */
    /**
     * An account an administrator created, and how its owner sets a password: by
     * email when this instance sends email, else through the link shown once.
     */
    public record Invitation(Account account, boolean emailed, ResetLink link) {
    }

    public record Registration(Account account, boolean confirmationRequired) {
    }

    private final AccountRepository accounts;

    private final AccountTokens tokens;

    private final AccountSessions sessions;

    private final SignInLimiter limiter;

    private final InstanceSettings instanceSettings;

    private final Mailer mailer;

    private final DisposableEmailDomains disposable;

    private final PasswordEncoder passwordEncoder;

    private final BoardcraftSettings settings;

    private final JdbcClient jdbc;

    private final Clock clock;

    /** Checked when no account matches, so that the answer takes as long as for a wrong password. */
    private final String placeholderHash;

    AccountService(AccountRepository accounts, AccountTokens tokens, AccountSessions sessions, SignInLimiter limiter,
            InstanceSettings instanceSettings, Mailer mailer, DisposableEmailDomains disposable,
            PasswordEncoder passwordEncoder,
            BoardcraftSettings settings, JdbcClient jdbc, Clock clock) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.sessions = sessions;
        this.limiter = limiter;
        this.instanceSettings = instanceSettings;
        this.mailer = mailer;
        this.disposable = disposable;
        this.passwordEncoder = passwordEncoder;
        this.settings = settings;
        this.jdbc = jdbc;
        this.clock = clock;
        this.placeholderHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public Account require(UUID id) {
        return this.accounts.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "not_signed_in", "You are not signed in."));
    }

    /** Whether registration is offered: open, or no account exists yet. */
    public boolean registrationOpen() {
        return this.instanceSettings.registrationOpen() || !this.accounts.anyAccountExists();
    }

    // ---- Registration and sign-in ---------------------------------------------

    /**
     * A registration whose details have been checked and whose account does not
     * exist yet. Registering with a passkey keeps it in the session between the
     * two steps.
     */
    public record PendingRegistration(UUID accountId, String email, String displayName, String language)
            implements Serializable {
    }

    @Transactional
    public Registration register(String email, String displayName, String password, String language) {
        PendingRegistration pending = checkRegistration(email, displayName, true, password, language);
        return completeRegistration(createAccount(pending, this.passwordEncoder.encode(password)));
    }

    /** Checks the details of a registration without a password, before the passkey is created. */
    public PendingRegistration prepareRegistration(String email, String displayName, String language) {
        return checkRegistration(email, displayName, false, null, language);
    }

    /**
     * Stores the account of a checked registration, without a password when the
     * hash is null. The caller finishes with {@link #completeRegistration} in the
     * same transaction.
     */
    @Transactional
    public Account createAccount(PendingRegistration pending, String passwordHash) {
        // Checked again: registration may have closed, or the address been taken, since the details were checked.
        if (!registrationOpen()) {
            throw registrationClosed();
        }
        requireUnused(pending.email());
        Instant now = this.clock.instant();
        try {
            return this.accounts.insert(pending.accountId(), pending.email(), pending.displayName(), passwordHash,
                    null, this.mailer.enabled() ? null : now, now, pending.language());
        }
        catch (DuplicateKeyException ex) {
            throw emailInUse();
        }
    }

    /** Sends the confirmation link when email delivery is configured. */
    @Transactional
    public Registration completeRegistration(Account account) {
        boolean confirmationRequired = !account.emailConfirmed();
        if (confirmationRequired) {
            sendConfirmation(account, null);
        }
        return new Registration(account, confirmationRequired);
    }

    private PendingRegistration checkRegistration(String email, String displayName, boolean withPassword,
            String password, String language) {
        String address = checkedEmail(email);
        requireNotDisposable(address);
        String name = checkedName(displayName);
        if (withPassword) {
            PasswordPolicy.check(password);
        }
        if (!registrationOpen()) {
            throw registrationClosed();
        }
        requireUnused(address);
        return new PendingRegistration(UUID.randomUUID(), address, name, Languages.known(language));
    }

    /**
     * Checks an email address and a password and returns the account they belong to.
     * Failed attempts are counted and, past the limit, refused before the password
     * is looked at.
     */
    public Account authenticate(String email, String password, String clientAddress) {
        if (isBlank(email) || password == null) {
            throw invalidCredentials();
        }
        OptionalLong blocked = this.limiter.blockedFor(email, clientAddress);
        if (blocked.isPresent()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many_attempts",
                    "Too many failed sign-ins. Try again later.", blocked.getAsLong());
        }
        Optional<Account> found = this.accounts.findByEmail(email.strip());
        String hash = found.map(Account::passwordHash).orElse(null);
        boolean matches = this.passwordEncoder.matches(password, hash != null ? hash : this.placeholderHash);
        if (hash == null || !matches) {
            this.limiter.recordFailure(email, clientAddress);
            throw invalidCredentials();
        }
        Account account = found.get();
        this.limiter.recordSuccess(email);
        requireConfirmedEmail(account);
        if (this.passwordEncoder.upgradeEncoding(hash)) {
            this.accounts.updatePasswordHash(account.id(), this.passwordEncoder.encode(password));
        }
        return account;
    }

    /** Refuses a sign-in while the account's address still has to be confirmed. */
    public void requireConfirmedEmail(Account account) {
        if (this.mailer.enabled() && !account.emailConfirmed()) {
            throw ApiException.forbidden("email_unconfirmed",
                    "Confirm your email address first: open the link in the message we sent you.");
        }
    }

    public void recordSignIn(UUID accountId) {
        this.accounts.recordSignIn(accountId, this.clock.instant());
    }

    // ---- Email confirmation ---------------------------------------------------

    /** Sends the confirmation message again. Says nothing about whether the address has an account. */
    @Transactional
    public void requestEmailConfirmation(String email) {
        if (!this.mailer.enabled() || isBlank(email)) {
            return;
        }
        this.accounts.findByEmail(email.strip())
            .filter((account) -> !account.emailConfirmed())
            .ifPresent((account) -> sendConfirmation(account, null));
    }

    @Transactional
    public void confirmEmail(String token) {
        Redeemed redeemed = this.tokens.redeem(token, Purpose.EMAIL_CONFIRMATION).orElseThrow(AccountService::invalidLink);
        Instant now = this.clock.instant();
        if (redeemed.newEmail() == null) {
            this.accounts.confirmEmail(redeemed.accountId(), now);
            return;
        }
        requireUnused(redeemed.newEmail());
        try {
            this.accounts.updateEmail(redeemed.accountId(), redeemed.newEmail(), now);
        }
        catch (DuplicateKeyException ex) {
            throw emailInUse();
        }
    }

    // ---- Password reset -------------------------------------------------------

    /** Sends a reset link to the address if it has an account. The caller learns nothing either way. */
    @Transactional
    public void requestPasswordReset(String email) {
        if (!this.mailer.enabled()) {
            throw ApiException.conflict("email_delivery_unavailable",
                    "This instance cannot send email. Ask an administrator for a reset link.");
        }
        if (isBlank(email)) {
            return;
        }
        this.accounts.findByEmail(email.strip()).ifPresent((account) -> {
            String token = this.tokens.create(account.id(), Purpose.PASSWORD_RESET, EMAILED_RESET_VALIDITY, null, true);
            this.mailer.send(account.email(), MailTexts.text(account.language(), "reset.subject"),
                    MailTexts.text(account.language(), "reset.body", account.displayName(), resetUrl(token)));
        });
    }

    @Transactional
    public ResetLink createPasswordResetLink(UUID accountId) {
        Account account = this.accounts.findById(accountId).orElseThrow(ApiException::notFound);
        String token = this.tokens.create(account.id(), Purpose.PASSWORD_RESET, GENERATED_RESET_VALIDITY, null, false);
        return new ResetLink(resetUrl(token), this.clock.instant().plus(GENERATED_RESET_VALIDITY));
    }

    /** Sets a new password through a reset link and ends all sessions of the account. */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        // Checked first, so that a password that is too short does not use the link up.
        PasswordPolicy.check(newPassword);
        Redeemed redeemed = this.tokens.redeem(token, Purpose.PASSWORD_RESET).orElseThrow(AccountService::invalidLink);
        Account account = this.accounts.findById(redeemed.accountId()).orElseThrow(AccountService::invalidLink);
        this.accounts.updatePasswordHash(account.id(), this.passwordEncoder.encode(newPassword));
        if (redeemed.sentByEmail()) {
            // Whoever opens a link sent to the address has access to it.
            this.accounts.confirmEmail(account.id(), this.clock.instant());
        }
        this.sessions.endAll(account.id());
        this.limiter.recordSuccess(account.email());
    }

    // ---- Administration ---------------------------------------------------------

    /**
     * Creates an account for somebody else, also while registration is closed. It
     * has no password yet: its owner chooses one through a link that works for 7
     * days, sent by email when this instance sends email and otherwise returned to be
     * handed over. Without email the address counts as confirmed at once, as for a
     * registration; with email, using the emailed link confirms it.
     */
    @Transactional
    public Invitation invite(String email, String displayName, String language, String invitedBy) {
        String address = checkedEmail(email);
        requireNotDisposable(address);
        String name = checkedName(displayName);
        requireUnused(address);
        Instant now = this.clock.instant();
        boolean emailed = this.mailer.enabled();
        Account account;
        try {
            account = this.accounts.insert(UUID.randomUUID(), address, name, null, null, emailed ? null : now, now,
                    Languages.known(language));
        }
        catch (DuplicateKeyException ex) {
            throw emailInUse();
        }
        String token = this.tokens.create(account.id(), Purpose.PASSWORD_RESET, INVITATION_VALIDITY, null, emailed);
        String url = this.settings.link("/reset-password?welcome=1&token=" + token);
        if (emailed) {
            this.mailer.send(account.email(), MailTexts.text(account.language(), "invite.subject", invitedBy),
                    MailTexts.text(account.language(), "invite.body", account.displayName(), invitedBy, url));
            return new Invitation(account, true, null);
        }
        return new Invitation(account, false, new ResetLink(url, now.plus(INVITATION_VALIDITY)));
    }

    /**
     * Disables or enables an account. Disabling ends its sessions; everything else
     * about the account stays.
     */
    @Transactional
    public Account setDisabled(UUID actorId, UUID accountId, boolean disabled) {
        Account account = other(actorId, accountId);
        if (account.disabled() != disabled) {
            this.accounts.updateDisabledAt(accountId, disabled ? this.clock.instant() : null);
            if (disabled) {
                this.sessions.endAll(accountId);
            }
        }
        return this.accounts.findById(accountId).orElseThrow(ApiException::notFound);
    }

    /** Gives the administrator role to an account or takes it away. */
    @Transactional
    public Account setAdmin(UUID actorId, UUID accountId, boolean admin) {
        other(actorId, accountId);
        this.accounts.updateAdmin(accountId, admin);
        return this.accounts.findById(accountId).orElseThrow(ApiException::notFound);
    }

    /**
     * Deletes an account with its ways to sign in, its folders, its memberships and
     * its sessions. What happens to the boards it owns is decided before, by whoever
     * calls this.
     */
    @Transactional
    public void delete(UUID actorId, UUID accountId) {
        other(actorId, accountId);
        this.accounts.delete(accountId);
        this.sessions.endAll(accountId);
    }

    /**
     * Deletes the own account, as {@link #delete} does for an administrator. Whoever
     * calls this has decided about the boards and checked the confirmation.
     */
    @Transactional
    public void deleteOwn(UUID accountId) {
        this.accounts.delete(accountId);
        this.sessions.endAll(accountId);
    }

    /** Whether the account is the last administrator who can sign in. */
    public boolean isLastAdmin(UUID accountId) {
        Account account = require(accountId);
        return account.admin() && this.accounts.countActiveAdminsOtherThan(accountId) == 0;
    }

    /**
     * The account an administrator acts on, which is never the own one: this keeps
     * an instance from losing the last administrator who can sign in.
     */
    public Account other(UUID actorId, UUID accountId) {
        if (actorId.equals(accountId)) {
            throw ApiException.conflict("own_account", "This cannot be done to your own account.");
        }
        return this.accounts.findById(accountId).orElseThrow(ApiException::notFound);
    }

    /**
     * Changes the name, the address or the confirmation of another account, for an
     * administrator. A field left null stays; an address set here is unconfirmed
     * unless {@code confirm} says otherwise. Returns what changed, by field.
     */
    @Transactional
    public Map<String, Object> edit(UUID actorId, UUID accountId, String displayName, String email,
            boolean confirm) {
        Account account = other(actorId, accountId);
        Map<String, Object> changed = new LinkedHashMap<>();
        if (displayName != null) {
            String name = checkedName(displayName);
            if (!name.equals(account.displayName())) {
                this.accounts.updateDisplayName(accountId, name);
                changed.put("name", name);
            }
        }
        String address = email == null ? account.email() : checkedEmail(email);
        boolean newAddress = !address.equals(account.email());
        if (newAddress && !address.equalsIgnoreCase(account.email())) {
            requireNotDisposable(address);
            requireUnused(address);
        }
        if (newAddress || (confirm && !account.emailConfirmed())) {
            Instant confirmedAt = confirm ? this.clock.instant() : newAddress ? null : account.emailConfirmedAt();
            try {
                this.accounts.updateEmail(accountId, address, confirmedAt);
            }
            catch (DuplicateKeyException ex) {
                throw emailInUse();
            }
            if (newAddress) {
                changed.put("email", address);
            }
            if (confirm && (newAddress || !account.emailConfirmed())) {
                changed.put("emailConfirmed", true);
            }
        }
        return changed;
    }

    /** Disconnects the OIDC identity of another account, for an administrator. */
    @Transactional
    public Account disconnectOidcOf(UUID actorId, UUID accountId) {
        Account account = other(actorId, accountId);
        if (!account.oidcConnected()) {
            return account;
        }
        this.accounts.updateOidcSubject(accountId, null);
        requireWayToSignIn(accountId, NO_WAY_LEFT);
        return require(accountId);
    }

    /** Why an administrator cannot take the last way to sign in from an account. */
    public static final String NO_WAY_LEFT = "The account would have no way left to sign in. Send a password reset link first.";

    // ---- The own account ------------------------------------------------------

    /** Sets the language the person chose, or none with null. */
    public Account updateLanguage(UUID accountId, String language) {
        this.accounts.updateLanguage(accountId, Languages.checked(language));
        return require(accountId);
    }

    public Account updateDisplayName(UUID accountId, String displayName) {
        this.accounts.updateDisplayName(accountId, checkedName(displayName));
        return require(accountId);
    }

    /**
     * Changes the email address. Returns true when the change waits for the
     * confirmation of the new address, false when it is in effect.
     */
    @Transactional
    public boolean changeEmail(UUID accountId, String newEmail, String currentPassword) {
        Account account = require(accountId);
        String address = checkedEmail(newEmail);
        requireCurrentPassword(account, currentPassword);
        if (address.equals(account.email())) {
            return false;
        }
        if (!address.equalsIgnoreCase(account.email())) {
            requireNotDisposable(address);
            requireUnused(address);
        }
        if (this.mailer.enabled()) {
            sendConfirmation(account, address);
            return true;
        }
        try {
            this.accounts.updateEmail(accountId, address, this.clock.instant());
        }
        catch (DuplicateKeyException ex) {
            throw emailInUse();
        }
        return false;
    }

    /** Changes or, for an account without one, sets the password. Other sessions of the account end. */
    @Transactional
    public void changePassword(UUID accountId, String currentPassword, String newPassword, String currentSessionId) {
        Account account = require(accountId);
        requireCurrentPassword(account, currentPassword);
        PasswordPolicy.check(newPassword);
        this.accounts.updatePasswordHash(accountId, this.passwordEncoder.encode(newPassword));
        this.sessions.endOthers(accountId, currentSessionId);
    }

    /**
     * Removes the password, as long as a passkey or the OIDC provider remains.
     * Other sessions of the account end, as when the password changes.
     */
    @Transactional
    public Account removePassword(UUID accountId, String currentPassword, String currentSessionId) {
        Account account = require(accountId);
        if (!account.hasPassword()) {
            return account;
        }
        requireCurrentPassword(account, currentPassword);
        this.accounts.updatePasswordHash(accountId, null);
        requireWayToSignIn(accountId, "Add a passkey first; otherwise you could not sign in any more.");
        this.sessions.endOthers(accountId, currentSessionId);
        return require(accountId);
    }

    // ---- OIDC -----------------------------------------------------------------

    /**
     * Finds or creates the account for a person the OIDC provider vouches for. An
     * account that already uses the reported address is never taken over.
     */
    @Transactional
    public Account signInWithOidc(String subject, String email, String displayName) {
        Optional<Account> known = this.accounts.findByOidcSubject(subject);
        if (known.isPresent()) {
            return known.get();
        }
        if (isBlank(email)) {
            throw ApiException.badRequest("oidc_no_email", "The provider did not report an email address.");
        }
        String address = email.strip();
        if (this.accounts.findByEmail(address).isPresent()) {
            throw ApiException.conflict("oidc_account_exists",
                    "An account with this email address exists. Sign in to it and connect the provider in the settings.");
        }
        String name = isBlank(displayName) ? address.substring(0, address.indexOf('@') > 0 ? address.indexOf('@') : address.length())
                : displayName.strip();
        if (name.length() > MAX_NAME_LENGTH) {
            name = name.substring(0, MAX_NAME_LENGTH);
        }
        Instant now = this.clock.instant();
        try {
            return this.accounts.insert(UUID.randomUUID(), address, name, null, subject, now, now, null);
        }
        catch (DuplicateKeyException ex) {
            throw ApiException.conflict("oidc_account_exists", "An account with this email address exists.");
        }
    }

    @Transactional
    public void connectOidc(UUID accountId, String subject) {
        Optional<Account> owner = this.accounts.findByOidcSubject(subject);
        if (owner.isPresent() && !owner.get().id().equals(accountId)) {
            throw ApiException.conflict("oidc_connected_elsewhere",
                    "This identity is already connected to another account.");
        }
        this.accounts.updateOidcSubject(accountId, subject);
    }

    @Transactional
    public void disconnectOidc(UUID accountId) {
        this.accounts.updateOidcSubject(accountId, null);
        requireWayToSignIn(accountId, "Set a password or add a passkey first; otherwise you could not sign in any more.");
    }

    /**
     * Refuses a change that leaves the account without a way to sign in: no
     * password, no passkey and no OIDC provider. Called inside the transaction
     * that made the change, after it, so that the refusal undoes it.
     */
    @Transactional
    public void requireWayToSignIn(UUID accountId, String message) {
        Account account = require(accountId);
        if (!account.hasPassword() && !account.oidcConnected() && passkeyCount(accountId) == 0) {
            throw ApiException.conflict("last_sign_in_method", message);
        }
    }

    public int passkeyCount(UUID accountId) {
        return this.jdbc.sql("SELECT count(*) FROM passkeys WHERE account_id = ?").param(accountId).query(Integer.class).single();
    }

    // ---- Helpers --------------------------------------------------------------

    private void sendConfirmation(Account account, String newEmail) {
        String token = this.tokens.create(account.id(), Purpose.EMAIL_CONFIRMATION, CONFIRMATION_VALIDITY, newEmail,
                true);
        String to = newEmail != null ? newEmail : account.email();
        this.mailer.send(to, MailTexts.text(account.language(), "confirm.subject"), MailTexts.text(account.language(),
                "confirm.body", account.displayName(), this.settings.link("/confirm-email?token=" + token)));
    }

    private String resetUrl(String token) {
        return this.settings.link("/reset-password?token=" + token);
    }

    private void requireCurrentPassword(Account account, String currentPassword) {
        if (!account.hasPassword()) {
            return;
        }
        if (currentPassword == null || !this.passwordEncoder.matches(currentPassword, account.passwordHash())) {
            throw ApiException.forbidden("wrong_password", "The current password is wrong.");
        }
    }

    private void requireUnused(String email) {
        if (this.accounts.findByEmail(email).isPresent()) {
            throw emailInUse();
        }
    }

    /** Refuses a new address at a disposable email domain; accounts that have one keep it. */
    private void requireNotDisposable(String address) {
        if (this.disposable.blocked(address)) {
            throw ApiException.badRequest("disposable_email",
                    "Addresses of disposable email services cannot be used. Enter a regular email address.");
        }
    }

    private static String checkedEmail(String email) {
        if (isBlank(email) || email.strip().length() > MAX_EMAIL_LENGTH || !EMAIL.matcher(email.strip()).matches()) {
            throw ApiException.badRequest("invalid_email", "Enter a valid email address.");
        }
        return email.strip();
    }

    private static String checkedName(String name) {
        if (isBlank(name) || name.strip().length() > MAX_NAME_LENGTH) {
            throw ApiException.badRequest("invalid_name",
                    "Enter a name of at most " + MAX_NAME_LENGTH + " characters.");
        }
        return name.strip();
    }

    private static ApiException emailInUse() {
        return ApiException.conflict("email_in_use", "An account with this email address already exists.");
    }

    private static ApiException registrationClosed() {
        return ApiException.forbidden("registration_closed", "Registration is closed on this instance.");
    }

    private static ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials",
                "The email address or the password is wrong.");
    }

    private static ApiException invalidLink() {
        return ApiException.badRequest("invalid_link", "This link is no longer valid.");
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
