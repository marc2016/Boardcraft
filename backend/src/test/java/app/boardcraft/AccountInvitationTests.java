package app.boardcraft;

import java.time.Duration;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Administrators create accounts for other people; without email, the link to choose a password is shown. */
class AccountInvitationTests extends IntegrationTest {

    @Test
    void anAdministratorCreatesAnAccountWhileRegistrationIsClosedAndHandsOverTheLink() {
        Browser admin = signedIn("admin@example.com");
        assertThat(admin.put("/api/admin/settings", Map.of("registrationOpen", false)).status()).isEqualTo(200);

        Browser.Response created = admin.post("/api/admin/accounts",
                Map.of("email", " Grace@Example.com ", "name", "Grace Hopper", "language", "de"));

        assertThat(created.status()).isEqualTo(201);
        assertThat(created.<String>read("$.account.email")).isEqualTo("Grace@Example.com");
        assertThat(created.<Boolean>read("$.account.hasPassword")).isFalse();
        assertThat(created.<Boolean>read("$.emailed")).isFalse();
        String url = created.read("$.link.url");
        assertThat(url).contains("/reset-password?welcome=1&token=");
        assertThat(admin.get("/api/admin/log").<String>read("$[0].action")).isEqualTo("created");
        assertThat(admin.get("/api/admin/log").<Boolean>read("$[0].details.emailed")).isFalse();
        // No password yet, so no way in until the link was used.
        assertThat(signIn(browser(), "grace@example.com", "").status()).isNotEqualTo(200);

        String token = url.substring(url.indexOf("token=") + "token=".length());
        assertThat(browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen by grace")).status()).isEqualTo(204);
        Browser grace = browser();
        assertThat(signIn(grace, "grace@example.com", "chosen by grace").status()).isEqualTo(200);
        assertThat(grace.get("/api/session").<String>read("$.account.language")).isEqualTo("de");
    }

    @Test
    void theLinkWorksForSevenDays() {
        Browser admin = signedIn("admin@example.com");
        String url = admin.post("/api/admin/accounts", Map.of("email", "grace@example.com", "name", "Grace"))
            .read("$.link.url");
        String token = url.substring(url.indexOf("token=") + "token=".length());

        this.clock.advance(Duration.ofDays(7).plusMinutes(1));

        assertThat(browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen too late")).code()).isEqualTo("invalid_link");
    }

    @Test
    void addressesInUseAndPeopleWithoutTheRoleAreRefused() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");

        assertThat(admin.post("/api/admin/accounts", Map.of("email", "GRACE@example.com", "name", "Grace")).status())
            .isEqualTo(409);
        assertThat(admin.post("/api/admin/accounts", Map.of("email", "not an address", "name", "Somebody")).status())
            .isEqualTo(400);
        assertThat(grace.post("/api/admin/accounts", Map.of("email", "linus@example.com", "name", "Linus")).status())
            .isEqualTo(403);
    }

}
