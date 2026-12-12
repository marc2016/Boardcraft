package app.boardcraft;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Registration, password sign-in and managing the own account, on an instance without email delivery. */
class AccountTests extends IntegrationTest {

    // ---- Registration -----------------------------------------------------------

    @Test
    void registeringCreatesTheAccountAndSignsIn() {
        Browser browser = browser();

        Browser.Response response = register(browser, "ada@example.com", "Ada Lovelace");

        assertThat(response.status()).isEqualTo(201);
        assertThat(response.<Boolean>read("$.confirmationRequired")).isFalse();
        Browser.Response session = browser.get("/api/session");
        assertThat(session.<String>read("$.account.email")).isEqualTo("ada@example.com");
        assertThat(session.<String>read("$.account.name")).isEqualTo("Ada Lovelace");
        assertThat(session.<Boolean>read("$.account.hasPassword")).isTrue();
    }

    @Test
    void theFirstAccountIsAdministratorAndLaterOnesAreNot() {
        Browser first = signedIn("first@example.com");
        Browser second = signedIn("second@example.com");

        assertThat(first.get("/api/session").<Boolean>read("$.account.admin")).isTrue();
        assertThat(second.get("/api/session").<Boolean>read("$.account.admin")).isFalse();
    }

    @Test
    void anAddressCanBeUsedOnlyOnceWhateverItsLetterCase() {
        signedIn("ada@example.com");

        Browser.Response response = register(browser(), "ADA@Example.com", "Another Ada");

        assertThat(response.status()).isEqualTo(409);
        assertThat(response.code()).isEqualTo("email_in_use");
        assertThat(accountCount()).isEqualTo(1);
    }

    @Test
    void aPasswordNeedsTenCharacters() {
        Browser.Response response = browser().post("/api/auth/register",
                Map.of("email", "ada@example.com", "name", "Ada", "password", "too short"));

        assertThat(response.status()).isEqualTo(400);
        assertThat(response.code()).isEqualTo("password_too_short");
        assertThat(response.<String>read("$.message")).contains("10");
        assertThat(accountCount()).isZero();
    }

    @Test
    void anInvalidAddressOrAMissingNameIsRefused() {
        assertThat(register(browser(), "not an address", "Ada").code()).isEqualTo("invalid_email");
        assertThat(register(browser(), "ada@example.com", "  ").code()).isEqualTo("invalid_name");
        assertThat(accountCount()).isZero();
    }

    @Test
    void registrationCanBeClosed() {
        Browser admin = signedIn("admin@example.com");
        assertThat(browser().get("/api/session").<Boolean>read("$.registrationOpen")).isTrue();

        admin.put("/api/admin/settings", Map.of("registrationOpen", false));

        assertThat(browser().get("/api/session").<Boolean>read("$.registrationOpen")).isFalse();
        Browser.Response response = register(browser(), "late@example.com", "Late");
        assertThat(response.status()).isEqualTo(403);
        assertThat(response.code()).isEqualTo("registration_closed");
        assertThat(accountCount()).isEqualTo(1);
    }

    @Test
    void whileNoAccountExistsRegistrationIsOpenWhateverTheSetting() {
        this.jdbc.sql("INSERT INTO instance_settings (key, value) VALUES ('registration_open', 'false')").update();

        assertThat(browser().get("/api/session").<Boolean>read("$.registrationOpen")).isTrue();
        assertThat(register(browser(), "first@example.com", "First").status()).isEqualTo(201);
        assertThat(browser().get("/api/session").<Boolean>read("$.registrationOpen")).isFalse();
    }

    // ---- Sign-in ----------------------------------------------------------------

    @Test
    void theRightPasswordSignsIn() {
        signedIn("ada@example.com");
        Browser browser = browser();

        Browser.Response response = signIn(browser, "Ada@Example.com", PASSWORD);

        assertThat(response.status()).isEqualTo(200);
        assertThat(response.<String>read("$.account.email")).isEqualTo("ada@example.com");
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    @Test
    void aWrongPasswordAndAnUnknownAddressGetTheSameAnswer() {
        signedIn("ada@example.com");

        Browser.Response wrongPassword = signIn(browser(), "ada@example.com", "not the password");
        Browser.Response unknownAddress = signIn(browser(), "nobody@example.com", PASSWORD);

        assertThat(wrongPassword.status()).isEqualTo(401);
        assertThat(unknownAddress.status()).isEqualTo(401);
        assertThat(unknownAddress.body()).isEqualTo(wrongPassword.body());
    }

    @Test
    void thePasswordIsStoredAsASaltedHashOnly() {
        signedIn("ada@example.com");
        signedIn("bob@example.com");

        List<String> hashes = this.jdbc.sql("SELECT password_hash FROM accounts").query(String.class).list();

        assertThat(hashes).hasSize(2).doesNotHaveDuplicates().allSatisfy((hash) -> {
            assertThat(hash).startsWith("{bcrypt}").doesNotContain(PASSWORD);
        });
    }

    // ---- Protection against guessing --------------------------------------------

    @Test
    void afterFiveFailuresForAnAddressEvenTheRightPasswordIsRefusedForAWhile() {
        signedIn("ada@example.com");
        for (int attempt = 1; attempt <= 5; attempt++) {
            assertThat(signIn(browser(), "ada@example.com", "wrong guess " + attempt).status()).isEqualTo(401);
        }

        Browser.Response sixth = signIn(browser(), "ada@example.com", PASSWORD);

        assertThat(sixth.status()).isEqualTo(429);
        assertThat(sixth.code()).isEqualTo("too_many_attempts");
        assertThat(Long.parseLong(sixth.headers().firstValue("Retry-After").orElseThrow())).isBetween(1L, 900L);
        // Another account is not affected.
        signedIn("bob@example.com");
        assertThat(signIn(browser(), "bob@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void theLimitEndsWhenTheFailuresAreFifteenMinutesOld() {
        signedIn("ada@example.com");
        for (int attempt = 1; attempt <= 5; attempt++) {
            signIn(browser(), "ada@example.com", "wrong guess " + attempt);
        }
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(429);

        this.clock.advance(Duration.ofMinutes(14));
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(429);
        this.clock.advance(Duration.ofMinutes(1).plusSeconds(1));

        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void aSuccessfulSignInForgetsEarlierFailures() {
        signedIn("ada@example.com");
        for (int round = 1; round <= 3; round++) {
            for (int attempt = 1; attempt <= 4; attempt++) {
                assertThat(signIn(browser(), "ada@example.com", "wrong guess").status()).isEqualTo(401);
            }
            assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(200);
        }
    }

    @Test
    void failuresAreAlsoCountedPerClientAddress() {
        signedIn("ada@example.com");
        String[] attacker = { "X-Forwarded-For", "203.0.113.7" };
        for (int attempt = 1; attempt <= 20; attempt++) {
            Browser.Response response = browser().post("/api/auth/sign-in",
                    Map.of("email", "victim" + attempt + "@example.com", "password", "a wrong guess"), attacker);
            assertThat(response.status()).isEqualTo(401);
        }

        Browser.Response fromAttacker = browser().post("/api/auth/sign-in",
                Map.of("email", "ada@example.com", "password", PASSWORD), attacker);
        Browser.Response fromElsewhere = browser().post("/api/auth/sign-in",
                Map.of("email", "ada@example.com", "password", PASSWORD), "X-Forwarded-For", "198.51.100.23");

        assertThat(fromAttacker.status()).isEqualTo(429);
        assertThat(fromElsewhere.status()).isEqualTo(200);
    }

    // ---- The own account --------------------------------------------------------

    @Test
    void theNameCanBeChanged() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response response = browser.patch("/api/account", Map.of("name", "Countess of Lovelace"));

        assertThat(response.status()).isEqualTo(200);
        assertThat(browser.get("/api/session").<String>read("$.account.name")).isEqualTo("Countess of Lovelace");
    }

    @Test
    void changingThePasswordNeedsTheCurrentOneAndEndsOtherSessions() {
        Browser here = signedIn("ada@example.com");
        Browser elsewhere = browser();
        signIn(elsewhere, "ada@example.com", PASSWORD);

        Browser.Response wrong = here.post("/api/account/password",
                Map.of("currentPassword", "not the password", "newPassword", "a brand new password"));
        assertThat(wrong.status()).isEqualTo(403);
        assertThat(wrong.code()).isEqualTo("wrong_password");
        assertThat(signedInEmail(elsewhere)).isEqualTo("ada@example.com");

        Browser.Response changed = here.post("/api/account/password",
                Map.of("currentPassword", PASSWORD, "newPassword", "a brand new password"));

        assertThat(changed.status()).isEqualTo(200);
        assertThat(signedInEmail(here)).isEqualTo("ada@example.com");
        assertThat(signedInEmail(elsewhere)).isNull();
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(401);
        assertThat(signIn(browser(), "ada@example.com", "a brand new password").status()).isEqualTo(200);
    }

    @Test
    void thePasswordCanBeRemovedWhileAPasskeyRemains() {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator("http://localhost:8080");
        Browser here = signedIn("ada@example.com");
        Browser.Response options = here.post("/api/account/passkeys/options", null);
        here.post("/api/account/passkeys", Map.of("name", "Laptop", "credential", passkey.create(options.body())));
        Browser elsewhere = browser();
        signIn(elsewhere, "ada@example.com", PASSWORD);

        Browser.Response wrong = here.post("/api/account/password/remove",
                Map.of("currentPassword", "not the password"));
        assertThat(wrong.status()).isEqualTo(403);
        assertThat(wrong.code()).isEqualTo("wrong_password");
        assertThat(signedInEmail(elsewhere)).isEqualTo("ada@example.com");

        Browser.Response removed = here.post("/api/account/password/remove", Map.of("currentPassword", PASSWORD));

        assertThat(removed.status()).isEqualTo(200);
        assertThat(removed.<Boolean>read("$.hasPassword")).isFalse();
        assertThat(signedInEmail(here)).isEqualTo("ada@example.com");
        assertThat(signedInEmail(elsewhere)).isNull();
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(401);
        Browser withPasskey = browser();
        Browser.Response requestOptions = withPasskey.post("/api/auth/passkey/options", null);
        assertThat(withPasskey.post("/api/auth/passkey/sign-in", passkey.get(requestOptions.body())).status())
            .isEqualTo(200);

        // A password can be set again, without a current one.
        assertThat(here.post("/api/account/password", Map.of("newPassword", "a brand new password")).status())
            .isEqualTo(200);
        assertThat(signIn(browser(), "ada@example.com", "a brand new password").status()).isEqualTo(200);
    }

    @Test
    void thePasswordCannotBeRemovedWhenItIsTheOnlyWayToSignIn() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response refused = browser.post("/api/account/password/remove", Map.of("currentPassword", PASSWORD));

        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("last_sign_in_method");
        assertThat(browser.get("/api/session").<Boolean>read("$.account.hasPassword")).isTrue();
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void thePasswordCanBeRemovedWhileTheOidcProviderIsConnected() {
        Browser browser = signedIn("ada@example.com");
        this.jdbc.sql("UPDATE accounts SET oidc_subject = 'subject-1' WHERE email = 'ada@example.com'").update();

        Browser.Response removed = browser.post("/api/account/password/remove", Map.of("currentPassword", PASSWORD));

        assertThat(removed.status()).isEqualTo(200);
        assertThat(removed.<Boolean>read("$.hasPassword")).isFalse();
    }

    @Test
    void aNewPasswordMustBeLongEnoughToo() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response response = browser.post("/api/account/password",
                Map.of("currentPassword", PASSWORD, "newPassword", "short"));

        assertThat(response.code()).isEqualTo("password_too_short");
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void withoutEmailDeliveryANewAddressIsInEffectAtOnce() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response response = browser.post("/api/account/email",
                Map.of("email", "lovelace@example.com", "currentPassword", PASSWORD));

        assertThat(response.status()).isEqualTo(200);
        assertThat(response.<Boolean>read("$.confirmationRequired")).isFalse();
        assertThat(signedInEmail(browser)).isEqualTo("lovelace@example.com");
        assertThat(signIn(browser(), "lovelace@example.com", PASSWORD).status()).isEqualTo(200);
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(401);
    }

    @Test
    void anAddressOfAnotherAccountCannotBeTaken() {
        signedIn("bob@example.com");
        Browser browser = signedIn("ada@example.com");

        Browser.Response response = browser.post("/api/account/email",
                Map.of("email", "Bob@example.com", "currentPassword", PASSWORD));

        assertThat(response.status()).isEqualTo(409);
        assertThat(response.code()).isEqualTo("email_in_use");
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    @Test
    void changingTheAddressNeedsTheCurrentPassword() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response response = browser.post("/api/account/email",
                Map.of("email", "lovelace@example.com", "currentPassword", "not the password"));

        assertThat(response.code()).isEqualTo("wrong_password");
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    // ---- What needs configuration that this instance does not have ----------------

    @Test
    void withoutEmailDeliveryNoResetCanBeRequested() {
        signedIn("ada@example.com");

        assertThat(browser().get("/api/session").<Boolean>read("$.emailDelivery")).isFalse();
        Browser.Response response = browser().post("/api/auth/password-reset/request",
                Map.of("email", "ada@example.com"));
        assertThat(response.status()).isEqualTo(409);
        assertThat(response.code()).isEqualTo("email_delivery_unavailable");
    }

    @Test
    void withoutAnOidcProviderNothingOfItIsOffered() {
        Browser browser = signedIn("ada@example.com");

        assertThat(browser.get("/api/session").<Object>read("$.oidc")).isNull();
        assertThat(browser().get("/api/auth/oidc/start").status()).isEqualTo(404);
        assertThat(browser().get("/api/auth/oidc/authorize/oidc").status()).isEqualTo(404);
        assertThat(browser.post("/api/account/oidc/link", null).status()).isEqualTo(404);
    }

    private int accountCount() {
        return this.jdbc.sql("SELECT count(*) FROM accounts").query(Integer.class).single();
    }
}
