package app.boardcraft;

import java.nio.ByteBuffer;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Adding passkeys to an account and signing in with them. */
class PasskeyTests extends IntegrationTest {

    /** The public address of the test instance, which is the origin a browser would report. */
    private static final String ORIGIN = "http://localhost:8080";

    @Test
    void theOptionsAskForAPasskeyThatNeedsNoAddressToSignIn() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response options = browser.post("/api/account/passkeys/options", null);

        assertThat(options.status()).isEqualTo(200);
        assertThat(options.<String>read("$.rp.id")).isEqualTo("localhost");
        assertThat(options.<String>read("$.rp.name")).isEqualTo("Boardcraft");
        assertThat(options.<String>read("$.user.name")).isEqualTo("ada@example.com");
        assertThat(options.<String>read("$.user.displayName")).isEqualTo("Name of ada@example.com");
        assertThat(options.<String>read("$.authenticatorSelection.residentKey")).isEqualTo("required");
        assertThat(options.<String>read("$.challenge")).hasSizeGreaterThanOrEqualTo(22);
        // The user handle is the account's ID, not the address, so it survives a changed address.
        ByteBuffer handle = ByteBuffer.wrap(Base64.getUrlDecoder().decode(options.<String>read("$.user.id")));
        assertThat(new UUID(handle.getLong(), handle.getLong()).toString())
            .isEqualTo(browser.get("/api/session").<String>read("$.account.id"));
    }

    @Test
    void anAddedPasskeyIsListedWithItsName() {
        Browser browser = signedIn("ada@example.com");
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);

        Browser.Response added = add(browser, passkey, "Laptop");

        assertThat(added.status()).isEqualTo(201);
        assertThat(added.<String>read("$.id")).isEqualTo(passkey.credentialId());
        Browser.Response list = browser.get("/api/account/passkeys");
        assertThat(list.<List<String>>read("$[*].name")).containsExactly("Laptop");
        assertThat(list.<String>read("$[0].createdAt")).isNotNull();
        // Until it is used to sign in, "last used" is the moment it was added.
        assertThat(list.<String>read("$[0].lastUsedAt")).isEqualTo(list.<String>read("$[0].createdAt"));
        assertThat(browser.get("/api/admin/accounts").<Integer>read("$.accounts[0].passkeys")).isEqualTo(1);
    }

    @Test
    void aPasskeySignsInWithoutAddressOrPassword() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser owner = signedIn("ada@example.com");
        add(owner, passkey, "Laptop");
        Browser browser = browser();

        Browser.Response options = browser.post("/api/auth/passkey/options", null);
        assertThat(options.status()).isEqualTo(200);
        assertThat(options.<String>read("$.rpId")).isEqualTo("localhost");
        assertThat(options.<List<Object>>read("$.allowCredentials")).isEmpty();
        Browser.Response response = browser.post("/api/auth/passkey/sign-in", passkey.get(options.body()));

        assertThat(response.status()).isEqualTo(200);
        assertThat(response.<String>read("$.account.email")).isEqualTo("ada@example.com");
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
        Browser.Response list = owner.get("/api/account/passkeys");
        assertThat(Instant.parse(list.<String>read("$[0].lastUsedAt")))
            .isAfter(Instant.parse(list.<String>read("$[0].createdAt")));
    }

    @Test
    void aSecondPasskeyCanBeAddedAndTheFirstIsExcludedFromTheOptions() {
        Browser browser = signedIn("ada@example.com");
        SoftwareAuthenticator laptop = new SoftwareAuthenticator(ORIGIN);
        add(browser, laptop, "Laptop");

        Browser.Response options = browser.post("/api/account/passkeys/options", null);
        assertThat(options.<List<String>>read("$.excludeCredentials[*].id")).containsExactly(laptop.credentialId());

        add(browser, new SoftwareAuthenticator(ORIGIN), "Phone");
        assertThat(browser.get("/api/account/passkeys").<List<String>>read("$[*].name")).containsExactly("Laptop",
                "Phone");
    }

    @Test
    void aRemovedPasskeyNoLongerSignsIn() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser owner = signedIn("ada@example.com");
        add(owner, passkey, "Laptop");

        assertThat(owner.delete("/api/account/passkeys/" + passkey.credentialId()).status()).isEqualTo(204);

        assertThat(owner.get("/api/account/passkeys").<List<Object>>read("$")).isEmpty();
        Browser browser = browser();
        Browser.Response response = signInWith(browser, passkey);
        assertThat(response.status()).isEqualTo(401);
        assertThat(response.code()).isEqualTo("passkey_rejected");
        assertThat(signedInEmail(browser)).isNull();
    }

    @Test
    void onlyTheOwnerCanRemoveAPasskey() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser owner = signedIn("ada@example.com");
        add(owner, passkey, "Laptop");
        Browser other = signedIn("bob@example.com");

        assertThat(other.delete("/api/account/passkeys/" + passkey.credentialId()).status()).isEqualTo(404);

        assertThat(signInWith(browser(), passkey).status()).isEqualTo(200);
    }

    @Test
    void anAnswerToTheOptionsCannotBeUsedTwice() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        add(signedIn("ada@example.com"), passkey, "Laptop");
        Browser browser = browser();
        Map<String, Object> answer = passkey.get(browser.post("/api/auth/passkey/options", null).body());
        assertThat(browser.post("/api/auth/passkey/sign-in", answer).status()).isEqualTo(200);

        // Replayed by someone who recorded it: once without options of their own, once with.
        Browser attacker = browser();
        assertThat(attacker.post("/api/auth/passkey/sign-in", answer).code()).isEqualTo("passkey_expired");
        attacker.post("/api/auth/passkey/options", null);
        Browser.Response replayed = attacker.post("/api/auth/passkey/sign-in", answer);

        assertThat(replayed.status()).isEqualTo(401);
        assertThat(signedInEmail(attacker)).isNull();
    }

    @Test
    void aPasskeyMadeForAnotherSiteIsNotAccepted() {
        Browser browser = signedIn("ada@example.com");
        SoftwareAuthenticator elsewhere = new SoftwareAuthenticator("https://phishing.example");

        Browser.Response added = add(browser, elsewhere, "Laptop");

        assertThat(added.status()).isEqualTo(400);
        assertThat(added.code()).isEqualTo("passkey_rejected");
        assertThat(browser.get("/api/account/passkeys").<List<Object>>read("$")).isEmpty();
    }

    @Test
    void aPasskeyKeepsWorkingAfterTheAddressChanged() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser owner = signedIn("ada@example.com");
        add(owner, passkey, "Laptop");
        owner.post("/api/account/email", Map.of("email", "lovelace@example.com", "currentPassword", PASSWORD));

        Browser.Response response = signInWith(browser(), passkey);

        assertThat(response.<String>read("$.account.email")).isEqualTo("lovelace@example.com");
    }

    @Test
    void theLimitOnFailedPasswordSignInsDoesNotAffectPasskeys() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        add(signedIn("ada@example.com"), passkey, "Laptop");
        for (int attempt = 1; attempt <= 5; attempt++) {
            signIn(browser(), "ada@example.com", "wrong guess " + attempt);
        }
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(429);

        assertThat(signInWith(browser(), passkey).status()).isEqualTo(200);
    }

    @Test
    void aPasskeyOfADisabledAccountDoesNotSignIn() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        add(ada, passkey, "Laptop");
        admin.put("/api/admin/accounts/" + idOf("ada@example.com") + "/disabled", Map.of("disabled", true));
        Browser browser = browser();

        Browser.Response response = signInWith(browser, passkey);

        assertThat(response.status()).isEqualTo(403);
        assertThat(response.code()).isEqualTo("account_disabled");
        assertThat(signedInEmail(browser)).isNull();
    }

    @Test
    void addingAPasskeyRequiresASignedInUser() {
        assertThat(browser().post("/api/account/passkeys/options", null).status()).isEqualTo(401);
    }

    // ---- Registering with a passkey ---------------------------------------------

    @Test
    void registeringWithAPasskeyCreatesAnAccountWithoutPasswordAndSignsIn() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser browser = browser();

        Browser.Response options = registrationOptions(browser, "ada@example.com", "Ada Lovelace");
        assertThat(options.status()).isEqualTo(200);
        assertThat(options.<String>read("$.user.name")).isEqualTo("ada@example.com");
        assertThat(options.<String>read("$.user.displayName")).isEqualTo("Ada Lovelace");
        assertThat(options.<String>read("$.authenticatorSelection.residentKey")).isEqualTo("required");
        assertThat(accountCount()).isZero();
        Browser.Response response = browser.post("/api/auth/register/passkey",
                Map.of("name", "Laptop", "credential", passkey.create(options.body())));

        assertThat(response.status()).isEqualTo(201);
        assertThat(response.<Boolean>read("$.confirmationRequired")).isFalse();
        Browser.Response session = browser.get("/api/session");
        assertThat(session.<String>read("$.account.email")).isEqualTo("ada@example.com");
        assertThat(session.<String>read("$.account.name")).isEqualTo("Ada Lovelace");
        assertThat(session.<Boolean>read("$.account.hasPassword")).isFalse();
        // The user handle in the options is the new account's ID.
        ByteBuffer handle = ByteBuffer.wrap(Base64.getUrlDecoder().decode(options.<String>read("$.user.id")));
        assertThat(new UUID(handle.getLong(), handle.getLong()).toString())
            .isEqualTo(session.<String>read("$.account.id"));
        assertThat(browser.get("/api/account/passkeys").<List<String>>read("$[*].name")).containsExactly("Laptop");
    }

    @Test
    void anAccountRegisteredWithAPasskeySignsInWithIt() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        registerWith(browser(), passkey, "ada@example.com");
        Browser browser = browser();

        Browser.Response response = signInWith(browser, passkey);

        assertThat(response.status()).isEqualTo(200);
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    @Test
    void theFirstAccountRegisteredWithAPasskeyIsAdministrator() {
        Browser first = browser();
        registerWith(first, new SoftwareAuthenticator(ORIGIN), "first@example.com");
        Browser second = browser();
        registerWith(second, new SoftwareAuthenticator(ORIGIN), "second@example.com");

        assertThat(first.get("/api/session").<Boolean>read("$.account.admin")).isTrue();
        assertThat(second.get("/api/session").<Boolean>read("$.account.admin")).isFalse();
    }

    @Test
    void registeringWithAPasskeyChecksTheDetailsBeforeTheDialog() {
        signedIn("ada@example.com");

        Browser.Response inUse = registrationOptions(browser(), "ADA@example.com", "Another Ada");
        assertThat(inUse.status()).isEqualTo(409);
        assertThat(inUse.code()).isEqualTo("email_in_use");
        assertThat(registrationOptions(browser(), "not an address", "Ada").code()).isEqualTo("invalid_email");
        assertThat(registrationOptions(browser(), "bob@example.com", " ").code()).isEqualTo("invalid_name");
        assertThat(accountCount()).isEqualTo(1);
    }

    @Test
    void anAddressTakenBetweenTheStepsIsRefused() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser browser = browser();
        Browser.Response options = registrationOptions(browser, "ada@example.com", "Ada");
        signedIn("ada@example.com");

        Browser.Response response = browser.post("/api/auth/register/passkey",
                Map.of("name", "Laptop", "credential", passkey.create(options.body())));

        assertThat(response.status()).isEqualTo(409);
        assertThat(response.code()).isEqualTo("email_in_use");
        assertThat(accountCount()).isEqualTo(1);
        assertThat(passkeyCount()).isZero();
    }

    @Test
    void registeringWithAPasskeyIsRefusedWhenRegistrationIsClosed() {
        Browser admin = signedIn("admin@example.com");
        Browser early = browser();
        Browser.Response earlyOptions = registrationOptions(early, "early@example.com", "Early");
        admin.put("/api/admin/settings", Map.of("registrationOpen", false));

        Browser.Response closed = registrationOptions(browser(), "late@example.com", "Late");
        assertThat(closed.status()).isEqualTo(403);
        assertThat(closed.code()).isEqualTo("registration_closed");
        // Closed while the dialog was open.
        Browser.Response late = early.post("/api/auth/register/passkey", Map.of("name", "Laptop", "credential",
                new SoftwareAuthenticator(ORIGIN).create(earlyOptions.body())));
        assertThat(late.code()).isEqualTo("registration_closed");
        assertThat(accountCount()).isEqualTo(1);
    }

    @Test
    void aPasskeyThatIsNotAcceptedLeavesNoAccount() {
        Browser browser = browser();
        Browser.Response options = registrationOptions(browser, "ada@example.com", "Ada");
        Browser.Response elsewhere = browser.post("/api/auth/register/passkey", Map.of("name", "Laptop",
                "credential", new SoftwareAuthenticator("https://phishing.example").create(options.body())));

        assertThat(elsewhere.status()).isEqualTo(400);
        assertThat(elsewhere.code()).isEqualTo("passkey_rejected");

        registrationOptions(browser, "ada@example.com", "Ada");
        Browser.Response missing = browser.post("/api/auth/register/passkey", Map.of("name", "Laptop"));
        assertThat(missing.code()).isEqualTo("passkey_rejected");

        assertThat(accountCount()).isZero();
        assertThat(passkeyCount()).isZero();
        assertThat(signedInEmail(browser)).isNull();
        // The address stays free.
        registerWith(browser(), new SoftwareAuthenticator(ORIGIN), "ada@example.com");
    }

    @Test
    void theSecondStepNeedsTheFirstAndWorksOnce() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Map<String, Object> without = Map.of("name", "Laptop", "credential", Map.of());
        assertThat(browser().post("/api/auth/register/passkey", without).code()).isEqualTo("passkey_expired");

        Browser browser = browser();
        Browser.Response options = registrationOptions(browser, "ada@example.com", "Ada");
        Map<String, Object> answer = Map.of("name", "Laptop", "credential", passkey.create(options.body()));
        assertThat(browser.post("/api/auth/register/passkey", answer).status()).isEqualTo(201);

        assertThat(browser().post("/api/auth/register/passkey", answer).code()).isEqualTo("passkey_expired");
        assertThat(browser.post("/api/auth/register/passkey", answer).code()).isEqualTo("passkey_expired");
        assertThat(accountCount()).isEqualTo(1);
    }

    // ---- Keeping a way to sign in -----------------------------------------------

    @Test
    void theLastWayToSignInCannotBeRemoved() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser browser = browser();
        registerWith(browser, passkey, "ada@example.com");

        Browser.Response refused = browser.delete("/api/account/passkeys/" + passkey.credentialId());

        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("last_sign_in_method");
        assertThat(browser.get("/api/account/passkeys").<List<String>>read("$[*].name")).containsExactly("Laptop");
        assertThat(signInWith(browser(), passkey).status()).isEqualTo(200);
    }

    @Test
    void aPasskeyCanBeRemovedWhileAnotherPasskeyOrTheOidcProviderRemains() {
        SoftwareAuthenticator laptop = new SoftwareAuthenticator(ORIGIN);
        SoftwareAuthenticator phone = new SoftwareAuthenticator(ORIGIN);
        Browser browser = browser();
        registerWith(browser, laptop, "ada@example.com");
        add(browser, phone, "Phone");

        assertThat(browser.delete("/api/account/passkeys/" + laptop.credentialId()).status()).isEqualTo(204);
        assertThat(browser.delete("/api/account/passkeys/" + phone.credentialId()).code())
            .isEqualTo("last_sign_in_method");

        this.jdbc.sql("UPDATE accounts SET oidc_subject = 'subject-1' WHERE email = 'ada@example.com'").update();
        assertThat(browser.delete("/api/account/passkeys/" + phone.credentialId()).status()).isEqualTo(204);
        assertThat(passkeyCount()).isZero();
    }

    @Test
    void anAccountRegisteredWithAPasskeyCanSetAPasswordThroughAResetLink() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(ORIGIN);
        Browser admin = signedIn("admin@example.com");
        registerWith(browser(), passkey, "ada@example.com");
        String url = admin.post("/api/admin/accounts/" + idOf("ada@example.com") + "/password-reset-link", null)
            .read("$.url");
        String token = url.substring(url.indexOf("token=") + "token=".length());

        Browser.Response reset = browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen after the reset"));

        assertThat(reset.status()).isEqualTo(204);
        assertThat(signIn(browser(), "ada@example.com", "chosen after the reset").status()).isEqualTo(200);
        assertThat(signInWith(browser(), passkey).status()).isEqualTo(200);
    }

    private static Browser.Response registrationOptions(Browser browser, String email, String name) {
        return browser.post("/api/auth/register/passkey/options", Map.of("email", email, "name", name));
    }

    /** Registers with the passkey on an instance without email delivery, which leaves the browser signed in. */
    static void registerWith(Browser browser, SoftwareAuthenticator passkey, String email) {
        Browser.Response options = registrationOptions(browser, email, "Name of " + email);
        Browser.Response response = browser.post("/api/auth/register/passkey",
                Map.of("name", "Laptop", "credential", passkey.create(options.body())));
        assertThat(response.status()).isEqualTo(201);
    }

    private int accountCount() {
        return this.jdbc.sql("SELECT count(*) FROM accounts").query(Integer.class).single();
    }

    private int passkeyCount() {
        return this.jdbc.sql("SELECT count(*) FROM passkeys").query(Integer.class).single();
    }

    private static Browser.Response add(Browser browser, SoftwareAuthenticator passkey, String name) {
        Browser.Response options = browser.post("/api/account/passkeys/options", null);
        return browser.post("/api/account/passkeys", Map.of("name", name, "credential", passkey.create(options.body())));
    }

    private static Browser.Response signInWith(Browser browser, SoftwareAuthenticator passkey) {
        Browser.Response options = browser.post("/api/auth/passkey/options", null);
        return browser.post("/api/auth/passkey/sign-in", passkey.get(options.body()));
    }
}
