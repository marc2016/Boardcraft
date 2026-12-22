package app.boardcraft;

import java.net.http.HttpResponse;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import app.boardcraft.boards.GuestJoinLimits;
import app.boardcraft.whiteboard.GuestLimits;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Base class for tests that share one running application and one PostgreSQL
 * instance. Every test starts with an instance that has no accounts.
 */
// Uploaded files go to a folder of their own for each run; see ImageTests for the S3 store.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = { "boardcraft.files-dir=${java.io.tmpdir}/boardcraft-test-files-${random.uuid}",
                // Tests use the bundled list of disposable email domains, never a fresh copy from the network.
                "boardcraft.disposable-emails.source=",
                // 32 bytes for the keys of AI providers; see AssistantTests.
                "boardcraft.encryption-key=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
                // Tests fetch images from a server on this machine; see ImageFetch.
                "boardcraft.assistant.private-images=true" })
@Import(TestcontainersConfiguration.class)
abstract class IntegrationTest {

    static final String PASSWORD = "correct horse battery";

    @Value("${local.server.port}")
    private int port;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    MovableClock clock;

    @Autowired
    GuestLimits guestLimits;

    @Autowired
    GuestJoinLimits guestJoinLimits;

    @BeforeEach
    void emptyInstance() {
        this.clock.reset();
        // Every test sends its notes as guests from the same address.
        this.guestLimits.clear();
        this.guestJoinLimits.clear();
        this.jdbc.sql("TRUNCATE accounts, sign_in_failures, instance_settings, spring_session CASCADE").update();
    }

    @AfterEach
    void closeSockets() {
        Socket.closeAll();
    }

    HttpResponse<String> get(String path) {
        return Http.get(this.port, path);
    }

    /** An MCP client with a bearer token, or without one for null. */
    Assistant assistant(String token) {
        return new Assistant(this.port, token);
    }

    /** A script that calls the public API with a bearer token, or without one for null. */
    Script script(String token) {
        return new Script(this.port, token);
    }

    /** A browser that has not been here before. */
    Browser browser() {
        return new Browser(this.port);
    }

    /** Registers an account without email delivery, which leaves the browser signed in. */
    Browser.Response register(Browser browser, String email, String name) {
        return browser.post("/api/auth/register", Map.of("email", email, "name", name, "password", PASSWORD));
    }

    /** A browser signed in as a newly registered account. The first one in a test is the administrator. */
    Browser signedIn(String email) {
        Browser browser = browser();
        assertThat(register(browser, email, "Name of " + email).status()).isEqualTo(201);
        return browser;
    }

    Browser.Response signIn(Browser browser, String email, String password) {
        return browser.post("/api/auth/sign-in", Map.of("email", email, "password", password));
    }

    /** The email address the browser is signed in as, or null. */
    static String signedInEmail(Browser browser) {
        Map<String, Object> account = browser.get("/api/session").read("$.account");
        return account != null ? (String) account.get("email") : null;
    }

    /** The id of the account with this email address. */
    String idOf(String email) {
        return this.jdbc.sql("SELECT id::text FROM accounts WHERE email = ?").param(email).query(String.class).single();
    }

    /** Creates a board at the top level and returns its id. */
    String createBoard(Browser owner, String name) {
        Browser.Response created = owner.post("/api/boards", Map.of("name", name));
        assertThat(created.status()).isEqualTo(201);
        return created.read("$.id");
    }
}
