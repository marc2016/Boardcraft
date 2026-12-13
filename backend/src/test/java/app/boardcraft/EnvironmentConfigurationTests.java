package app.boardcraft;

import java.io.IOException;
import java.net.ServerSocket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
@ExtendWith(OutputCaptureExtension.class)
class EnvironmentConfigurationTests {

    @Container
    static final PostgreSQLContainer postgres = new PostgreSQLContainer(TestcontainersConfiguration.POSTGRES_IMAGE)
        .withDatabaseName("configured_db")
        .withUsername("configured_user");

    @Test
    void usesTheDatabaseGivenByEnvironmentVariables() {
        try (ConfigurableApplicationContext context = TestApplication.start(TestApplication.environmentFor(postgres))) {
            JdbcTemplate jdbc = context.getBean(JdbcTemplate.class);
            assertThat(jdbc.queryForObject("select current_database()", String.class)).isEqualTo("configured_db");
            assertThat(jdbc.queryForObject("select current_user", String.class)).isEqualTo("configured_user");
        }
    }

    @Test
    void servesOnThePortGivenByEnvironmentVariable() throws IOException {
        int freePort = findFreePort();
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("SERVER_PORT", Integer.toString(freePort));
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            assertThat(Http.get(freePort, "/actuator/health").statusCode()).isEqualTo(200);
        }
    }

    @Test
    void failsToStartWhenTheDatabaseIsUnreachable(CapturedOutput output) throws IOException {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("SPRING_DATASOURCE_URL", "jdbc:postgresql://localhost:" + findFreePort() + "/boardcraft");
        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START").contains("could not connect to its database");
    }

    // ---- The public address ---------------------------------------------------

    @Test
    void cookiesAreRestrictedToHttpsWhenThePublicAddressUsesIt() {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_BASE_URL", "https://boards.example.com/");
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            forgetAccounts(context);
            Browser browser = new Browser(TestApplication.port(context));

            List<String> tokenCookie = browser.get("/api/session").setCookies();
            assertThat(tokenCookie).anySatisfy(
                    (cookie) -> assertThat(cookie).startsWith("XSRF-TOKEN=").contains("Secure").contains("SameSite=Lax"));
            // Java's cookie store does not return a "Secure" cookie over http, so the token is repeated by hand.
            String token = tokenCookie.stream()
                .filter((cookie) -> cookie.startsWith("XSRF-TOKEN="))
                .map((cookie) -> cookie.substring("XSRF-TOKEN=".length(), cookie.indexOf(';')))
                .findFirst()
                .orElseThrow();
            Browser.Response registered = browser.postWithoutCsrfToken("/api/auth/register",
                    Map.of("email", "unique-https@example.com", "name", "Ada", "password", "correct horse battery"),
                    "Cookie", "XSRF-TOKEN=" + token, "X-XSRF-TOKEN", token);

            assertThat(registered.status()).isEqualTo(201);
            assertThat(registered.setCookies()).anySatisfy((cookie) -> assertThat(cookie)
                .startsWith("BOARDCRAFT_SESSION=")
                .contains("Secure")
                .contains("HttpOnly")
                .contains("SameSite=Lax"));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = { "boards.example.com", "ftp://boards.example.com", "https://boards.example.com/boardcraft",
            "https://user@boards.example.com", "https://" })
    void failsToStartWithAPublicAddressItCannotUse(String address, CapturedOutput output) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_BASE_URL", address);

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START").contains("BOARDCRAFT_BASE_URL");
    }

    // ---- Sessions and settings live in the database -----------------------------

    @Test
    void aRestartKeepsSessionsAndTheRegistrationSetting() {
        Browser browser;
        String sessionCookie;
        try (ConfigurableApplicationContext context = TestApplication.start(TestApplication.environmentFor(postgres))) {
            forgetAccounts(context);
            browser = new Browser(TestApplication.port(context));
            assertThat(browser
                .post("/api/auth/register",
                        Map.of("email", "admin@example.com", "name", "Admin", "password", "correct horse battery"))
                .status()).isEqualTo(201);
            assertThat(browser.put("/api/admin/settings", Map.of("registrationOpen", false)).status()).isEqualTo(200);
            sessionCookie = browser.cookie("BOARDCRAFT_SESSION").orElseThrow();
        }

        try (ConfigurableApplicationContext context = TestApplication.start(TestApplication.environmentFor(postgres))) {
            Browser afterRestart = new Browser(TestApplication.port(context));
            afterRestart.setCookie("BOARDCRAFT_SESSION", sessionCookie);

            Browser.Response session = afterRestart.get("/api/session");
            assertThat(session.<String>read("$.account.email")).isEqualTo("admin@example.com");
            assertThat(session.<Boolean>read("$.registrationOpen")).isFalse();
            forgetAccounts(context);
        }
    }

    /** The tests of this class share one database; accounts and settings of one must not reach the next. */
    private static void forgetAccounts(ConfigurableApplicationContext context) {
        context.getBean(JdbcTemplate.class).update("TRUNCATE accounts, instance_settings, spring_session CASCADE");
    }

    // ---- Optional parts ---------------------------------------------------------

    @Test
    void withoutOptionalSettingsNeitherOidcNorEmailIsOffered() {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        // As a Compose file passes them on when the operator set nothing.
        for (String name : List.of("BOARDCRAFT_OIDC_ISSUER", "BOARDCRAFT_OIDC_CLIENT_ID",
                "BOARDCRAFT_OIDC_CLIENT_SECRET", "BOARDCRAFT_OIDC_NAME", "BOARDCRAFT_SMTP_HOST",
                "BOARDCRAFT_SMTP_PORT", "BOARDCRAFT_SMTP_USERNAME", "BOARDCRAFT_SMTP_PASSWORD",
                "BOARDCRAFT_SMTP_SECURITY", "BOARDCRAFT_MAIL_FROM", "BOARDCRAFT_FILES_DIR", "BOARDCRAFT_S3_ENDPOINT",
                "BOARDCRAFT_S3_REGION", "BOARDCRAFT_S3_BUCKET", "BOARDCRAFT_S3_ACCESS_KEY", "BOARDCRAFT_S3_SECRET_KEY",
                "BOARDCRAFT_S3_PATH_STYLE", "BOARDCRAFT_S3_PUBLIC_ENDPOINT")) {
            variables.put(name, "");
        }
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            Browser.Response session = new Browser(TestApplication.port(context)).get("/api/session");

            assertThat(session.<Object>read("$.oidc")).isNull();
            assertThat(session.<Boolean>read("$.emailDelivery")).isFalse();
            assertThat(session.<Boolean>read("$.images")).isFalse();
        }
    }

    @Test
    void offersOidcAndEmailWhenBothAreConfiguredByEnvironmentVariables() {
        try (FakeOidcProvider provider = new FakeOidcProvider()) {
            Map<String, Object> variables = TestApplication.environmentFor(postgres);
            variables.put("BOARDCRAFT_OIDC_ISSUER", provider.issuer());
            variables.put("BOARDCRAFT_OIDC_CLIENT_ID", FakeOidcProvider.CLIENT_ID);
            variables.put("BOARDCRAFT_OIDC_CLIENT_SECRET", FakeOidcProvider.CLIENT_SECRET);
            variables.put("BOARDCRAFT_OIDC_NAME", "Example Corp");
            variables.put("BOARDCRAFT_SMTP_HOST", "mail.example.com");
            variables.put("BOARDCRAFT_MAIL_FROM", "Boardcraft <boardcraft@example.com>");
            try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
                Browser.Response session = new Browser(TestApplication.port(context)).get("/api/session");

                assertThat(session.<String>read("$.oidc.name")).isEqualTo("Example Corp");
                assertThat(session.<Boolean>read("$.emailDelivery")).isTrue();
            }
        }
    }

    @Test
    void theButtonOfTheProviderHasADefaultLabel() {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_OIDC_ISSUER", "https://id.example.com");
        variables.put("BOARDCRAFT_OIDC_CLIENT_ID", "boardcraft");
        variables.put("BOARDCRAFT_OIDC_CLIENT_SECRET", "secret");
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            assertThat(new Browser(TestApplication.port(context)).get("/api/session").<String>read("$.oidc.name"))
                .isEqualTo("Single sign-on");
        }
    }

    @Test
    void startsWhileTheOidcProviderIsNotReachableAndSaysSoOnlyWhenItIsUsed() throws IOException {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_OIDC_ISSUER", "http://localhost:" + findFreePort());
        variables.put("BOARDCRAFT_OIDC_CLIENT_ID", "boardcraft");
        variables.put("BOARDCRAFT_OIDC_CLIENT_SECRET", "secret");
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            Browser browser = new Browser(TestApplication.port(context));

            assertThat(browser.get("/api/info").status()).isEqualTo(200);
            Browser.Response start = browser.get("/api/auth/oidc/start");
            assertThat(start.status()).isEqualTo(302);
            assertThat(start.location()).isEqualTo("http://localhost:8080/sign-in?error=oidc_unavailable");
        }
    }

    @Test
    void failsToStartWithAnIncompleteOidcConfiguration(CapturedOutput output) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_OIDC_ISSUER", "https://id.example.com");
        variables.put("BOARDCRAFT_OIDC_CLIENT_SECRET", "");

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START")
            .contains("BOARDCRAFT_OIDC_CLIENT_ID and BOARDCRAFT_OIDC_CLIENT_SECRET");
    }

    @Test
    void failsToStartWithAMailServerButNoSenderAddress(CapturedOutput output) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_SMTP_HOST", "mail.example.com");

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START").contains("BOARDCRAFT_MAIL_FROM");
    }

    @Test
    void failsToStartWithAnUnknownKindOfMailEncryption(CapturedOutput output) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_SMTP_HOST", "mail.example.com");
        variables.put("BOARDCRAFT_MAIL_FROM", "boardcraft@example.com");
        variables.put("BOARDCRAFT_SMTP_SECURITY", "ssl3");

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START").contains("BOARDCRAFT_SMTP_SECURITY");
    }

    // ---- Storage for images -------------------------------------------------------

    @Test
    void keepsImagesInTheFolderGivenByEnvironmentVariable(@TempDir Path folder) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        Path files = folder.resolve("files");
        variables.put("BOARDCRAFT_FILES_DIR", files.toString());
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            forgetAccounts(context);
            Browser ada = new Browser(TestApplication.port(context));
            assertThat(ada.get("/api/session").<Boolean>read("$.images")).isTrue();
            ada.post("/api/auth/register",
                    Map.of("email", "files@example.com", "name", "Ada", "password", "correct horse battery"));
            String board = ada.post("/api/boards", Map.of("name", "Pictures")).read("$.id");

            assertThat(ada.postBytes("/api/boards/" + board + "/images", Images.png(4, 4), "image/png").status())
                .isEqualTo(201);
            assertThat(files.resolve("boards").resolve(board).resolve("images")).isDirectoryContaining(
                    (file) -> !file.getFileName().toString().startsWith("."));
        }
    }

    @Test
    void keepsImagesInTheS3StoreGivenByEnvironmentVariables() {
        try (GenericContainer<?> s3 = S3ImageTests.s3Mock()) {
            s3.start();
            Map<String, Object> variables = TestApplication.environmentFor(postgres);
            variables.put("BOARDCRAFT_FILES_DIR", "");
            variables.put("BOARDCRAFT_S3_ENDPOINT", "http://" + s3.getHost() + ":" + s3.getMappedPort(9090));
            variables.put("BOARDCRAFT_S3_BUCKET", "boardcraft");
            variables.put("BOARDCRAFT_S3_ACCESS_KEY", "key");
            variables.put("BOARDCRAFT_S3_SECRET_KEY", "secret");
            variables.put("BOARDCRAFT_S3_PATH_STYLE", "");
            variables.put("BOARDCRAFT_S3_PUBLIC_ENDPOINT", "");
            try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
                assertThat(new Browser(TestApplication.port(context)).get("/api/session").<Boolean>read("$.images"))
                    .isTrue();
            }
        }
    }

    @Test
    void startsWhileTheS3StoreIsNotReachable() throws IOException {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_S3_ENDPOINT", "http://localhost:" + findFreePort());
        variables.put("BOARDCRAFT_S3_BUCKET", "boardcraft");
        variables.put("BOARDCRAFT_S3_ACCESS_KEY", "key");
        variables.put("BOARDCRAFT_S3_SECRET_KEY", "secret");
        try (ConfigurableApplicationContext context = TestApplication.start(variables)) {
            int port = TestApplication.port(context);
            assertThat(new Browser(port).get("/api/session").<Boolean>read("$.images")).isTrue();
            assertThat(Http.get(port, "/actuator/health").statusCode()).isEqualTo(200);
        }
    }

    @Test
    void failsToStartWithAnIncompleteS3Configuration(CapturedOutput output) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_S3_ENDPOINT", "https://s3.example.com");
        variables.put("BOARDCRAFT_S3_ACCESS_KEY", "key");

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START")
            .contains("BOARDCRAFT_S3_BUCKET and BOARDCRAFT_S3_SECRET_KEY");
    }

    @Test
    void failsToStartWithBothAFolderAndAnS3Store(@TempDir Path folder, CapturedOutput output) {
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_FILES_DIR", folder.toString());
        variables.put("BOARDCRAFT_S3_ENDPOINT", "https://s3.example.com");
        variables.put("BOARDCRAFT_S3_BUCKET", "boardcraft");
        variables.put("BOARDCRAFT_S3_ACCESS_KEY", "key");
        variables.put("BOARDCRAFT_S3_SECRET_KEY", "secret");

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START").contains("only one kind of storage");
    }

    @Test
    void failsToStartWithAFolderItCannotWriteTo(@TempDir Path folder, CapturedOutput output) throws IOException {
        Path file = Files.writeString(folder.resolve("not-a-folder"), "");
        Map<String, Object> variables = TestApplication.environmentFor(postgres);
        variables.put("BOARDCRAFT_FILES_DIR", file.resolve("files").toString());

        assertThatThrownBy(() -> TestApplication.start(variables)).isInstanceOf(Exception.class);
        assertThat(output).contains("APPLICATION FAILED TO START")
            .contains("BOARDCRAFT_FILES_DIR")
            .contains(file.resolve("files").toString());
    }

    private static int findFreePort() throws IOException {
        try (ServerSocket socket = new ServerSocket(0)) {
            return socket.getLocalPort();
        }
    }
}
