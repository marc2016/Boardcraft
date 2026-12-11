package app.boardcraft;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

/** Who may call what, and how the signed-in state is kept. */
class SecurityTests extends IntegrationTest {

    @ParameterizedTest
    @ValueSource(strings = { "/api/account/passkeys", "/api/admin/accounts", "/api/does-not-exist", "/api" })
    void theApiRequiresASignedInUser(String path) {
        Browser.Response response = browser().get(path);

        assertThat(response.status()).isEqualTo(401);
        assertThat(response.code()).isEqualTo("not_signed_in");
    }

    @ParameterizedTest
    @ValueSource(strings = { "/api/info", "/api/session", "/actuator/health" })
    void whatIsNeededBeforeSigningInIsPublic(String path) {
        assertThat(browser().get(path).status()).isEqualTo(200);
    }

    @Test
    void anUnknownApiPathIsNotFoundForASignedInUser() {
        assertThat(signedIn("ada@example.com").get("/api/does-not-exist").status()).isEqualTo(404);
    }

    @Test
    void aChangingRequestWithoutTheTokenHeaderIsRefused() {
        Browser browser = signedIn("ada@example.com");

        Browser.Response forged = browser.postWithoutCsrfToken("/api/account/password",
                Map.of("currentPassword", PASSWORD, "newPassword", "a password from elsewhere"));

        assertThat(forged.status()).isEqualTo(403);
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void signingInItselfNeedsTheTokenHeader() {
        signedIn("ada@example.com");
        Browser other = browser();
        other.get("/api/session");

        Browser.Response forged = other.postWithoutCsrfToken("/api/auth/sign-in",
                Map.of("email", "ada@example.com", "password", PASSWORD));

        assertThat(forged.status()).isEqualTo(403);
        assertThat(signedInEmail(other)).isNull();
    }

    @Test
    void theSessionCookieIsHiddenFromScriptsAndNotSentAlongByOtherSites() {
        Browser browser = browser();

        Browser.Response response = register(browser, "ada@example.com", "Ada");

        String cookie = response.setCookies()
            .stream()
            .filter((value) -> value.startsWith("BOARDCRAFT_SESSION="))
            .findFirst()
            .orElseThrow();
        assertThat(cookie).contains("HttpOnly").contains("SameSite=Lax").contains("Path=/");
        // The public address of this test instance is plain http.
        assertThat(cookie).doesNotContain("Secure");
    }

    @Test
    void aReloadKeepsTheSession() {
        Browser browser = signedIn("ada@example.com");

        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    @Test
    void signingOutEndsTheSession() {
        Browser browser = signedIn("ada@example.com");
        String sessionCookie = browser.cookie("BOARDCRAFT_SESSION").orElseThrow();

        assertThat(browser.post("/api/auth/sign-out", null).status()).isEqualTo(204);

        assertThat(signedInEmail(browser)).isNull();
        Browser withOldCookie = browser();
        withOldCookie.setCookie("BOARDCRAFT_SESSION", sessionCookie);
        assertThat(signedInEmail(withOldCookie)).isNull();
        assertThat(withOldCookie.get("/api/account/passkeys").status()).isEqualTo(401);
    }

    @Test
    void theSessionIdChangesOnSignIn() {
        signedIn("ada@example.com");
        Browser browser = browser();
        browser.post("/api/auth/passkey/options", null);
        String before = browser.cookie("BOARDCRAFT_SESSION").orElseThrow();

        assertThat(signIn(browser, "ada@example.com", PASSWORD).status()).isEqualTo(200);

        assertThat(browser.cookie("BOARDCRAFT_SESSION").orElseThrow()).isNotEqualTo(before);
    }
}
