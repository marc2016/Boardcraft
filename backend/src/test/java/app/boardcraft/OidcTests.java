package app.boardcraft;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import app.boardcraft.FakeOidcProvider.Person;

import static org.assertj.core.api.Assertions.assertThat;

/** An instance with an OIDC provider configured. */
class OidcTests extends IntegrationTest {

    private static final String PUBLIC_ADDRESS = "http://localhost:8080";

    private static final FakeOidcProvider provider = new FakeOidcProvider();

    private static final HttpClient plainClient = HttpClient.newBuilder()
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    @DynamicPropertySource
    static void oidcProvider(DynamicPropertyRegistry registry) {
        registry.add("boardcraft.oidc.issuer", provider::issuer);
        registry.add("boardcraft.oidc.client-id", () -> FakeOidcProvider.CLIENT_ID);
        registry.add("boardcraft.oidc.client-secret", () -> FakeOidcProvider.CLIENT_SECRET);
        registry.add("boardcraft.oidc.name", () -> "Example Corp");
    }

    @AfterAll
    static void stopProvider() {
        provider.close();
    }

    @Test
    void theWebAppLearnsTheNameOfTheProvider() {
        assertThat(browser().get("/api/session").<String>read("$.oidc.name")).isEqualTo("Example Corp");
    }

    @Test
    void theFirstSignInCreatesAnAccountAndSignsIn() {
        provider.personAtTheBrowser(new Person("subject-1", "ada@example.com", "Ada Lovelace"));
        Browser browser = browser();

        String landedOn = signInThroughProvider(browser);

        assertThat(landedOn).isEqualTo(PUBLIC_ADDRESS + "/");
        Browser.Response session = browser.get("/api/session");
        assertThat(session.<String>read("$.account.email")).isEqualTo("ada@example.com");
        assertThat(session.<String>read("$.account.name")).isEqualTo("Ada Lovelace");
        assertThat(session.<Boolean>read("$.account.oidcConnected")).isTrue();
        assertThat(session.<Boolean>read("$.account.hasPassword")).isFalse();
        assertThat(this.jdbc.sql("SELECT email_confirmed_at IS NOT NULL FROM accounts").query(Boolean.class).single())
            .isTrue();
    }

    @Test
    void theProviderIsAskedForTheIdentityTheNameAndTheAddress() {
        String toProvider = browser().get(FakeOidcProvider.pathAndQuery(startAt(browser()))).location();

        assertThat(toProvider).startsWith(provider.issuer() + "/authorize?")
            .contains("scope=openid%20profile%20email")
            .contains("redirect_uri=http://localhost:8080/api/auth/oidc/callback");
    }

    @Test
    void laterSignInsLeadToTheSameAccountEvenWhenTheAddressChanged() {
        provider.personAtTheBrowser(new Person("subject-1", "ada@example.com", "Ada Lovelace"));
        signInThroughProvider(browser());

        provider.personAtTheBrowser(new Person("subject-1", "ada@new-domain.example", "Ada King"));
        Browser later = browser();
        signInThroughProvider(later);

        assertThat(accountCount()).isEqualTo(1);
        // The account keeps what Boardcraft stored; the provider only identifies the person.
        assertThat(signedInEmail(later)).isEqualTo("ada@example.com");
    }

    @Test
    void aDisabledAccountDoesNotGetInThroughTheProvider() {
        Browser admin = signedIn("admin@example.com");
        provider.personAtTheBrowser(new Person("subject-1", "ada@example.com", "Ada Lovelace"));
        signInThroughProvider(browser());
        admin.put("/api/admin/accounts/" + idOf("ada@example.com") + "/disabled", Map.of("disabled", true));
        Browser later = browser();

        String end = signInThroughProvider(later);

        assertThat(end).isEqualTo(PUBLIC_ADDRESS + "/sign-in?error=account_disabled");
        assertThat(signedInEmail(later)).isNull();
    }

    @Test
    void anAddressThatAlreadyHasAnAccountIsNeverTakenOver() {
        Browser owner = signedIn("ada@example.com");
        provider.personAtTheBrowser(new Person("subject-of-someone", "Ada@example.com", "Someone"));
        Browser browser = browser();

        String landedOn = signInThroughProvider(browser);

        assertThat(landedOn).isEqualTo(PUBLIC_ADDRESS + "/sign-in?error=oidc_account_exists");
        assertThat(signedInEmail(browser)).isNull();
        assertThat(accountCount()).isEqualTo(1);
        assertThat(owner.get("/api/session").<Boolean>read("$.account.oidcConnected")).isFalse();
    }

    @Test
    void withoutAnAddressFromTheProviderNoAccountIsCreated() {
        provider.personAtTheBrowser(new Person("subject-1", null, "Ada Lovelace"));
        Browser browser = browser();

        assertThat(signInThroughProvider(browser)).isEqualTo(PUBLIC_ADDRESS + "/sign-in?error=oidc_no_email");
        assertThat(signedInEmail(browser)).isNull();
        assertThat(accountCount()).isZero();
    }

    @Test
    void anAccountIsCreatedEvenWhileRegistrationIsClosed() {
        Browser admin = signedIn("admin@example.com");
        admin.put("/api/admin/settings", Map.of("registrationOpen", false));
        provider.personAtTheBrowser(new Person("subject-1", "ada@example.com", "Ada Lovelace"));
        Browser browser = browser();

        signInThroughProvider(browser);

        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
        assertThat(browser.get("/api/session").<Boolean>read("$.account.admin")).isFalse();
    }

    @Test
    void theProviderCanBeConnectedInTheAccountSettings() {
        Browser owner = signedIn("ada@example.com");
        provider.personAtTheBrowser(new Person("subject-1", "ada@corp.example", "Ada at work"));

        Browser.Response link = owner.post("/api/account/oidc/link", null);
        assertThat(link.status()).isEqualTo(200);
        String landedOn = throughProvider(owner, link.<String>read("$.location"));

        assertThat(landedOn).isEqualTo(PUBLIC_ADDRESS + "/settings?oidc=connected");
        assertThat(owner.get("/api/session").<Boolean>read("$.account.oidcConnected")).isTrue();
        assertThat(signedInEmail(owner)).isEqualTo("ada@example.com");
        assertThat(accountCount()).isEqualTo(1);
        // Later sign-ins through the provider lead to this account.
        Browser later = browser();
        assertThat(signInThroughProvider(later)).isEqualTo(PUBLIC_ADDRESS + "/");
        assertThat(signedInEmail(later)).isEqualTo("ada@example.com");
    }

    @Test
    void anIdentityThatBelongsToAnotherAccountCannotBeConnected() {
        provider.personAtTheBrowser(new Person("subject-1", "first@example.com", "First"));
        signInThroughProvider(browser());
        Browser second = signedIn("second@example.com");

        String landedOn = throughProvider(second, second.post("/api/account/oidc/link", null).read("$.location"));

        assertThat(landedOn).isEqualTo(PUBLIC_ADDRESS + "/settings?oidc=oidc_connected_elsewhere");
        assertThat(second.get("/api/session").<Boolean>read("$.account.oidcConnected")).isFalse();
    }

    @Test
    void anOrdinarySignInAfterABegunConnectionIsNotMistakenForOne() {
        Browser owner = signedIn("ada@example.com");
        owner.post("/api/account/oidc/link", null);
        owner.post("/api/auth/sign-out", null);
        provider.personAtTheBrowser(new Person("subject-1", "bob@example.com", "Bob"));

        String landedOn = signInThroughProvider(owner);

        assertThat(landedOn).isEqualTo(PUBLIC_ADDRESS + "/");
        assertThat(signedInEmail(owner)).isEqualTo("bob@example.com");
        assertThat(this.jdbc.sql("SELECT oidc_subject FROM accounts WHERE email = 'ada@example.com'")
            .query(String.class)
            .optional()).isEmpty();
    }

    @Test
    void theProviderCanBeDisconnectedWhileAnotherWayInRemains() {
        Browser owner = signedIn("ada@example.com");
        provider.personAtTheBrowser(new Person("subject-1", "ada@corp.example", "Ada at work"));
        throughProvider(owner, owner.post("/api/account/oidc/link", null).read("$.location"));

        Browser.Response response = owner.delete("/api/account/oidc");

        assertThat(response.status()).isEqualTo(200);
        assertThat(response.<Boolean>read("$.oidcConnected")).isFalse();
    }

    @Test
    void theLastWayToSignInCannotBeDisconnected() {
        provider.personAtTheBrowser(new Person("subject-1", "ada@example.com", "Ada Lovelace"));
        Browser browser = browser();
        signInThroughProvider(browser);

        Browser.Response refused = browser.delete("/api/account/oidc");
        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("last_sign_in_method");

        // An account without a password can set one, and then disconnect.
        assertThat(browser.post("/api/account/password", Map.of("newPassword", "a password of my own")).status())
            .isEqualTo(200);
        assertThat(browser.delete("/api/account/oidc").status()).isEqualTo(200);
        assertThat(signIn(browser(), "ada@example.com", "a password of my own").status()).isEqualTo(200);
    }

    @Test
    void aReturnWithoutAStartedSignInIsRefused() {
        Browser browser = browser();

        Browser.Response response = browser.get("/api/auth/oidc/callback?code=made-up&state=made-up");

        assertThat(response.status()).isEqualTo(302);
        assertThat(response.location()).isEqualTo(PUBLIC_ADDRESS + "/sign-in?error=oidc_failed");
        assertThat(signedInEmail(browser)).isNull();
    }

    // ---- Helpers ----------------------------------------------------------------

    /** Presses "sign in through the provider" and returns where Boardcraft sends the browser first. */
    private static String startAt(Browser browser) {
        Browser.Response start = browser.get("/api/auth/oidc/start");
        assertThat(start.status()).isEqualTo(302);
        return start.location();
    }

    /** The whole sign-in through the provider. Returns the address the browser ends up on. */
    private static String signInThroughProvider(Browser browser) {
        return throughProvider(browser, startAt(browser));
    }

    /**
     * Follows the redirects from Boardcraft to the provider and back, as a browser
     * would. Boardcraft's addresses name its public address; the test instance
     * listens on another port, so only their path is used.
     */
    private static String throughProvider(Browser browser, String authorizeAddress) {
        Browser.Response toProvider = browser.get(FakeOidcProvider.pathAndQuery(authorizeAddress));
        assertThat(toProvider.status()).isEqualTo(302);
        HttpResponse<String> backFromProvider = fetch(toProvider.location());
        assertThat(backFromProvider.statusCode()).isEqualTo(302);
        String callback = backFromProvider.headers().firstValue("Location").orElseThrow();
        assertThat(callback).startsWith(PUBLIC_ADDRESS + "/api/auth/oidc/callback?");
        Browser.Response result = browser.get(FakeOidcProvider.pathAndQuery(callback));
        assertThat(result.status()).isEqualTo(302);
        return result.location();
    }

    private static HttpResponse<String> fetch(String address) {
        try {
            return plainClient.send(HttpRequest.newBuilder(URI.create(address)).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
        }
        catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private int accountCount() {
        return this.jdbc.sql("SELECT count(*) FROM accounts").query(Integer.class).single();
    }
}
