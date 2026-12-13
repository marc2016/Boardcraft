package app.boardcraft;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** What only an administrator may do. */
class AdministrationTests extends IntegrationTest {

    @Test
    void administrationIsForAdministratorsOnly() {
        Browser admin = signedIn("admin@example.com");
        Browser user = signedIn("user@example.com");

        assertThat(admin.get("/api/admin/accounts").status()).isEqualTo(200);
        assertThat(user.get("/api/admin/accounts").status()).isEqualTo(403);
        assertThat(user.get("/api/admin/accounts").code()).isEqualTo("forbidden");
        assertThat(user.put("/api/admin/settings", Map.of("registrationOpen", false)).status()).isEqualTo(403);
        assertThat(user.post("/api/admin/accounts/" + idOf("admin@example.com") + "/password-reset-link", null)
            .status()).isEqualTo(403);
        assertThat(browser().get("/api/session").<Boolean>read("$.registrationOpen")).isTrue();
    }

    @Test
    void theServerSearchesFiltersSortsAndPagesTheAccounts() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        signedIn("linus@example.com");
        signedIn("ada@other.org");
        createBoard(grace, "One");
        createBoard(grace, "Two");
        this.jdbc.sql("UPDATE accounts SET last_sign_in_at = NULL WHERE email = 'linus@example.com'").update();
        this.jdbc.sql("UPDATE accounts SET disabled_at = now() WHERE email = 'ada@other.org'").update();

        Browser.Response searched = admin.get("/api/admin/accounts?query=EXAMPLE.COM&limit=2");
        assertThat(searched.<List<String>>read("$.accounts[*].email")).containsExactly("admin@example.com",
                "grace@example.com");
        assertThat(searched.<Integer>read("$.total")).isEqualTo(3);
        assertThat(searched.<Integer>read("$.all")).isEqualTo(4);
        assertThat(admin.get("/api/admin/accounts?query=example.com&limit=2&offset=2")
            .<List<String>>read("$.accounts[*].email")).containsExactly("linus@example.com");

        assertThat(admin.get("/api/admin/accounts?filter=never-signed-in").<List<String>>read("$.accounts[*].email"))
            .containsExactly("linus@example.com");
        assertThat(admin.get("/api/admin/accounts?filter=disabled").<List<String>>read("$.accounts[*].email"))
            .containsExactly("ada@other.org");
        assertThat(admin.get("/api/admin/accounts?filter=admins").<List<String>>read("$.accounts[*].email"))
            .containsExactly("admin@example.com");
        assertThat(admin.get("/api/admin/accounts?filter=signed-in-now&query=grace")
            .<List<String>>read("$.accounts[*].email")).containsExactly("grace@example.com");
        assertThat(admin.get("/api/admin/accounts?order=boards").<String>read("$.accounts[0].email"))
            .isEqualTo("grace@example.com");
        assertThat(admin.get("/api/admin/accounts?order=last-sign-in").<List<String>>read("$.accounts[*].email"))
            .last()
            .isEqualTo("linus@example.com");
        // Wildcards of SQL are plain characters in a search.
        assertThat(admin.get("/api/admin/accounts?query=%25").<Integer>read("$.total")).isZero();
        assertThat(admin.get("/api/admin/accounts?filter=nonsense").code()).isEqualTo("invalid_search");
    }

    @Test
    void allAccountsAreListedWithTheirDetails() {
        Browser admin = signedIn("admin@example.com");
        signedIn("user@example.com");

        Browser.Response response = admin.get("/api/admin/accounts");

        assertThat(response.<List<String>>read("$.accounts[*].email")).containsExactly("admin@example.com",
                "user@example.com");
        assertThat(response.<List<Boolean>>read("$.accounts[*].admin")).containsExactly(true, false);
        assertThat(response.<Integer>read("$.total")).isEqualTo(2);
        Map<String, Object> user = response.read("$.accounts[1]");
        assertThat(user).containsEntry("name", "Name of user@example.com")
            .containsEntry("hasPassword", true)
            .containsEntry("passkeys", 0)
            .containsEntry("oidcConnected", false)
            .containsEntry("emailConfirmed", true);
        assertThat(Instant.parse((String) user.get("createdAt"))).isBetween(Instant.now().minusSeconds(60),
                Instant.now().plusSeconds(60));
        assertThat(user.get("lastSignInAt")).isNotNull();
        assertThat(response.body()).doesNotContain("bcrypt").doesNotContain("passwordHash");
    }

    @Test
    void anAdministratorGeneratesAResetLinkThatWorksOnce() {
        Browser admin = signedIn("admin@example.com");
        Browser user = signedIn("user@example.com");

        Browser.Response link = admin.post("/api/admin/accounts/" + idOf("user@example.com") + "/password-reset-link",
                null);

        assertThat(link.status()).isEqualTo(200);
        String url = link.read("$.url");
        assertThat(url).startsWith("http://localhost:8080/reset-password?token=");
        assertThat(Instant.parse(link.<String>read("$.expiresAt"))).isBetween(
                Instant.now().plus(Duration.ofHours(23)), Instant.now().plus(Duration.ofHours(25)));
        // Generating a link changes nothing yet.
        assertThat(signedInEmail(user)).isEqualTo("user@example.com");
        assertThat(signIn(browser(), "user@example.com", PASSWORD).status()).isEqualTo(200);

        String token = url.substring(url.indexOf("token=") + "token=".length());
        Browser.Response reset = browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen after the reset"));

        assertThat(reset.status()).isEqualTo(204);
        assertThat(signIn(browser(), "user@example.com", "chosen after the reset").status()).isEqualTo(200);
        assertThat(signIn(browser(), "user@example.com", PASSWORD).status()).isEqualTo(401);
        // All sessions of the account have ended.
        assertThat(signedInEmail(user)).isNull();
        Browser.Response again = browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen a second time"));
        assertThat(again.status()).isEqualTo(400);
        assertThat(again.code()).isEqualTo("invalid_link");
    }

    @Test
    void aGeneratedLinkExpiresAfterADay() {
        Browser admin = signedIn("admin@example.com");
        String token = resetToken(admin, "admin@example.com");

        this.clock.advance(Duration.ofHours(24).plusMinutes(1));

        Browser.Response reset = browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen too late"));
        assertThat(reset.code()).isEqualTo("invalid_link");
        assertThat(signIn(browser(), "admin@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void aPasswordThatIsTooShortDoesNotUseTheLinkUp() {
        Browser admin = signedIn("admin@example.com");
        String token = resetToken(admin, "admin@example.com");

        assertThat(browser().post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "short"))
            .code()).isEqualTo("password_too_short");

        assertThat(browser()
            .post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "now long enough"))
            .status()).isEqualTo(204);
    }

    @Test
    void aNewerLinkReplacesAnOlderOne() {
        Browser admin = signedIn("admin@example.com");
        String older = resetToken(admin, "admin@example.com");
        String newer = resetToken(admin, "admin@example.com");

        assertThat(browser().post("/api/auth/password-reset/confirm",
                Map.of("token", older, "password", "through the older link"))
            .code()).isEqualTo("invalid_link");
        assertThat(browser().post("/api/auth/password-reset/confirm",
                Map.of("token", newer, "password", "through the newer link"))
            .status()).isEqualTo(204);
    }

    @Test
    void theDatabaseHoldsNoUsableLink() {
        Browser admin = signedIn("admin@example.com");
        String token = resetToken(admin, "admin@example.com");

        String stored = this.jdbc.sql("SELECT encode(token_hash, 'escape') || ' ' || encode(token_hash, 'base64') "
                + "|| ' ' || encode(token_hash, 'hex') FROM account_tokens").query(String.class).single();

        assertThat(stored).doesNotContain(token);
        assertThat(this.jdbc.sql("SELECT octet_length(token_hash) FROM account_tokens").query(Integer.class).single())
            .isEqualTo(32);
    }

    @Test
    void aLinkForAnUnknownAccountIsNotFound() {
        Browser admin = signedIn("admin@example.com");

        assertThat(admin.post("/api/admin/accounts/00000000-0000-0000-0000-000000000000/password-reset-link", null)
            .status()).isEqualTo(404);
        assertThat(admin.post("/api/admin/accounts/not-an-id/password-reset-link", null).status()).isEqualTo(404);
    }

    @Test
    void registrationCanBeClosedAndReopened() {
        Browser admin = signedIn("admin@example.com");
        assertThat(admin.get("/api/admin/settings").<Boolean>read("$.registrationOpen")).isTrue();

        assertThat(admin.put("/api/admin/settings", Map.of("registrationOpen", false))
            .<Boolean>read("$.registrationOpen")).isFalse();
        assertThat(register(browser(), "late@example.com", "Late").status()).isEqualTo(403);

        admin.put("/api/admin/settings", Map.of("registrationOpen", true));
        assertThat(register(browser(), "late@example.com", "Late").status()).isEqualTo(201);
    }

    @Test
    void theSizeOfNewStickyNotesIsSetForTheInstanceAndComesWithTheBoard() {
        Browser admin = signedIn("admin@example.com");
        Browser user = signedIn("user@example.com");
        String board = user.post("/api/boards", Map.of("name", "Notes")).read("$.id");
        assertThat(admin.get("/api/admin/settings").<Integer>read("$.noteSize")).isEqualTo(144);
        assertThat(user.get("/api/boards/" + board).<Integer>read("$.noteSize")).isEqualTo(144);

        Browser.Response changed = admin.put("/api/admin/settings", Map.of("noteSize", 120));

        assertThat(changed.<Integer>read("$.noteSize")).isEqualTo(120);
        assertThat(changed.<Boolean>read("$.registrationOpen")).isTrue();
        assertThat(user.get("/api/boards/" + board).<Integer>read("$.noteSize")).isEqualTo(120);
        assertThat(user.put("/api/admin/settings", Map.of("noteSize", 192)).status()).isEqualTo(403);
    }

    @Test
    void aSizeOfNewStickyNotesOffTheGridOrOutOfRangeIsRefused() {
        Browser admin = signedIn("admin@example.com");

        for (int size : new int[] { 100, 72, 312 }) {
            Browser.Response refused = admin.put("/api/admin/settings", Map.of("noteSize", size));
            assertThat(refused.status()).isEqualTo(400);
            assertThat(refused.code()).isEqualTo("invalid_note_size");
        }
        assertThat(admin.get("/api/admin/settings").<Integer>read("$.noteSize")).isEqualTo(144);
    }

    private String resetToken(Browser admin, String email) {
        String url = admin.post("/api/admin/accounts/" + idOf(email) + "/password-reset-link", null).read("$.url");
        return url.substring(url.indexOf("token=") + "token=".length());
    }
}
