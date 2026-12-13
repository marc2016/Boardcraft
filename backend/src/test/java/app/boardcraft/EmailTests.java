package app.boardcraft;

import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.icegreen.greenmail.util.GreenMail;
import com.icegreen.greenmail.util.GreenMailUtil;
import com.icegreen.greenmail.util.ServerSetupTest;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

/** An instance with email delivery: addresses are confirmed, and passwords can be reset by email. */
class EmailTests extends IntegrationTest {

    private static final String PUBLIC_ADDRESS = "http://boards.example.com";

    private static final Pattern LINK = Pattern.compile("https?://\\S+");

    private static final GreenMail mailServer = new GreenMail(ServerSetupTest.SMTP.dynamicPort());

    static {
        mailServer.start();
    }

    @DynamicPropertySource
    static void emailDelivery(DynamicPropertyRegistry registry) {
        registry.add("boardcraft.smtp.host", () -> "localhost");
        registry.add("boardcraft.smtp.port", () -> mailServer.getSmtp().getPort());
        registry.add("boardcraft.smtp.security", () -> "none");
        registry.add("boardcraft.mail-from", () -> "boardcraft@example.com");
        registry.add("boardcraft.base-url", () -> PUBLIC_ADDRESS);
    }

    @AfterAll
    static void stopMailServer() {
        mailServer.stop();
    }

    @BeforeEach
    void emptyMailboxes() throws Exception {
        mailServer.purgeEmailFromAllMailboxes();
    }

    @Test
    void theWebAppLearnsThatEmailDeliveryIsAvailable() {
        assertThat(browser().get("/api/session").<Boolean>read("$.emailDelivery")).isTrue();
    }

    // ---- Confirming the address -------------------------------------------------

    @Test
    void registeringSendsAConfirmationLinkAndDoesNotSignIn() throws Exception {
        Browser browser = browser();

        Browser.Response response = register(browser, "ada@example.com", "Ada");

        assertThat(response.status()).isEqualTo(201);
        assertThat(response.<Boolean>read("$.confirmationRequired")).isTrue();
        assertThat(response.<Object>read("$.account")).isNull();
        assertThat(signedInEmail(browser)).isNull();
        MimeMessage message = onlyMessageTo("ada@example.com");
        assertThat(message.getSubject()).isEqualTo("Confirm your email address for Boardcraft");
        assertThat(message.getFrom()[0].toString()).isEqualTo("boardcraft@example.com");
        assertThat(linkIn(message)).startsWith(PUBLIC_ADDRESS + "/confirm-email?token=");
    }

    @Test
    void signingInIsRefusedUntilTheAddressIsConfirmed() {
        register(browser(), "ada@example.com", "Ada");
        Browser browser = browser();

        Browser.Response refused = signIn(browser, "ada@example.com", PASSWORD);
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("email_unconfirmed");
        assertThat(signedInEmail(browser)).isNull();

        confirm(tokenIn(onlyMessageTo("ada@example.com")));

        assertThat(signIn(browser, "ada@example.com", PASSWORD).status()).isEqualTo(200);
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    @Test
    void anAccountRegisteredWithAPasskeyIsConfirmedBeforeThePasskeySignsIn() throws Exception {
        SoftwareAuthenticator passkey = new SoftwareAuthenticator(PUBLIC_ADDRESS);
        Browser browser = browser();
        Browser.Response options = browser.post("/api/auth/register/passkey/options",
                Map.of("email", "ada@example.com", "name", "Ada"));

        Browser.Response response = browser.post("/api/auth/register/passkey",
                Map.of("name", "Laptop", "credential", passkey.create(options.body())));

        assertThat(response.status()).isEqualTo(201);
        assertThat(response.<Boolean>read("$.confirmationRequired")).isTrue();
        assertThat(response.<Object>read("$.account")).isNull();
        assertThat(signedInEmail(browser)).isNull();
        String token = tokenIn(onlyMessageTo("ada@example.com"));
        Browser.Response refused = passkeySignIn(browser, passkey);
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("email_unconfirmed");

        confirm(token);

        assertThat(passkeySignIn(browser, passkey).status()).isEqualTo(200);
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    private static Browser.Response passkeySignIn(Browser browser, SoftwareAuthenticator passkey) {
        Browser.Response options = browser.post("/api/auth/passkey/options", null);
        return browser.post("/api/auth/passkey/sign-in", passkey.get(options.body()));
    }

    @Test
    void theConfirmationMessageCanBeSentAgainAndTheNewLinkReplacesTheOld() throws Exception {
        register(browser(), "ada@example.com", "Ada");
        String first = tokenIn(onlyMessageTo("ada@example.com"));
        mailServer.purgeEmailFromAllMailboxes();

        assertThat(browser().post("/api/auth/email-confirmation/request", Map.of("email", "ada@example.com"))
            .status()).isEqualTo(202);

        String second = tokenIn(onlyMessageTo("ada@example.com"));
        assertThat(second).isNotEqualTo(first);
        assertThat(confirm(first).code()).isEqualTo("invalid_link");
        assertThat(confirm(second).status()).isEqualTo(204);
    }

    @Test
    void askingAgainForAnUnknownOrConfirmedAddressSendsNothingAndSaysTheSame() {
        confirmedAccount("ada@example.com");

        assertThat(browser().post("/api/auth/email-confirmation/request", Map.of("email", "ada@example.com"))
            .status()).isEqualTo(202);
        assertThat(browser().post("/api/auth/email-confirmation/request", Map.of("email", "nobody@example.com"))
            .status()).isEqualTo(202);

        assertNoMessage();
    }

    @Test
    void aConfirmationLinkWorksOnce() {
        register(browser(), "ada@example.com", "Ada");
        String token = tokenIn(onlyMessageTo("ada@example.com"));

        assertThat(confirm(token).status()).isEqualTo(204);

        Browser.Response again = confirm(token);
        assertThat(again.status()).isEqualTo(400);
        assertThat(again.code()).isEqualTo("invalid_link");
    }

    @Test
    void aConfirmationLinkExpiresAfterADay() {
        register(browser(), "ada@example.com", "Ada");
        String token = tokenIn(onlyMessageTo("ada@example.com"));

        this.clock.advance(Duration.ofHours(24).plusMinutes(1));

        assertThat(confirm(token).code()).isEqualTo("invalid_link");
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).code()).isEqualTo("email_unconfirmed");
    }

    @Test
    void theConfirmationIsInTheLanguageTheWebAppShowedWhenRegistering() throws Exception {
        browser().post("/api/auth/register",
                Map.of("email", "ada@example.com", "name", "Ada", "password", PASSWORD, "language", "de"));

        MimeMessage message = onlyMessageTo("ada@example.com");
        assertThat(message.getSubject()).isEqualTo("Bestätige deine E-Mail-Adresse für Boardcraft");
        assertThat(GreenMailUtil.getBody(message)).contains("Hallo Ada");
    }

    // ---- Resetting the password -------------------------------------------------

    @Test
    void aResetLinkIsSentToTheAddressOfAnAccount() throws Exception {
        confirmedAccount("ada@example.com");

        Browser.Response response = browser().post("/api/auth/password-reset/request",
                Map.of("email", "ADA@example.com"));

        assertThat(response.status()).isEqualTo(202);
        MimeMessage message = onlyMessageTo("ada@example.com");
        assertThat(message.getSubject()).isEqualTo("Reset your Boardcraft password");
        assertThat(linkIn(message)).startsWith(PUBLIC_ADDRESS + "/reset-password?token=");
    }

    @Test
    void aResetLinkIsInTheChosenLanguage() throws Exception {
        Browser ada = confirmedAccount("ada@example.com");
        ada.put("/api/account/language", Map.of("language", "es"));

        browser().post("/api/auth/password-reset/request", Map.of("email", "ada@example.com"));

        assertThat(onlyMessageTo("ada@example.com").getSubject()).isEqualTo("Restablece tu contraseña de Boardcraft");
    }

    @Test
    void forAnUnknownAddressNothingIsSentAndTheAnswerIsTheSame() {
        confirmedAccount("ada@example.com");

        Browser.Response known = browser().post("/api/auth/password-reset/request",
                Map.of("email", "ada@example.com"));
        onlyMessageTo("ada@example.com");
        Browser.Response unknown = browser().post("/api/auth/password-reset/request",
                Map.of("email", "nobody@example.com"));

        assertThat(unknown.status()).isEqualTo(known.status()).isEqualTo(202);
        assertThat(unknown.body()).isEqualTo(known.body());
        assertThat(mailServer.getReceivedMessages()).hasSize(1);
    }

    @Test
    void theLinkSetsANewPasswordOnceAndEndsAllSessions() {
        Browser signedIn = confirmedAccount("ada@example.com");
        browser().post("/api/auth/password-reset/request", Map.of("email", "ada@example.com"));
        String token = tokenIn(onlyMessageTo("ada@example.com"));

        Browser.Response reset = browser().post("/api/auth/password-reset/confirm",
                Map.of("token", token, "password", "chosen after the reset"));

        assertThat(reset.status()).isEqualTo(204);
        assertThat(signedInEmail(signedIn)).isNull();
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(401);
        assertThat(signIn(browser(), "ada@example.com", "chosen after the reset").status()).isEqualTo(200);
        assertThat(browser()
            .post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "chosen a second time"))
            .code()).isEqualTo("invalid_link");
    }

    @Test
    void anEmailedResetLinkExpiresAfterAnHour() {
        confirmedAccount("ada@example.com");
        browser().post("/api/auth/password-reset/request", Map.of("email", "ada@example.com"));
        String token = tokenIn(onlyMessageTo("ada@example.com"));

        this.clock.advance(Duration.ofMinutes(61));

        assertThat(browser()
            .post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "chosen too late"))
            .code()).isEqualTo("invalid_link");
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(200);
    }

    @Test
    void usingAnEmailedResetLinkAlsoConfirmsTheAddress() throws Exception {
        register(browser(), "ada@example.com", "Ada");
        onlyMessageTo("ada@example.com");
        mailServer.purgeEmailFromAllMailboxes();
        browser().post("/api/auth/password-reset/request", Map.of("email", "ada@example.com"));
        String token = tokenIn(onlyMessageTo("ada@example.com"));

        browser().post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "chosen after the reset"));

        assertThat(signIn(browser(), "ada@example.com", "chosen after the reset").status()).isEqualTo(200);
    }

    @Test
    void aResetLinkAlsoLiftsTheLimitOnFailedSignIns() {
        confirmedAccount("ada@example.com");
        for (int attempt = 1; attempt <= 5; attempt++) {
            signIn(browser(), "ada@example.com", "wrong guess " + attempt);
        }
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(429);
        browser().post("/api/auth/password-reset/request", Map.of("email", "ada@example.com"));
        String token = tokenIn(onlyMessageTo("ada@example.com"));

        browser().post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "chosen after the reset"));

        assertThat(signIn(browser(), "ada@example.com", "chosen after the reset").status()).isEqualTo(200);
    }

    // ---- Changing the address ---------------------------------------------------

    @Test
    void aNewAddressTakesEffectOnlyAfterItWasConfirmed() throws Exception {
        Browser browser = confirmedAccount("ada@example.com");

        Browser.Response response = browser.post("/api/account/email",
                Map.of("email", "lovelace@example.com", "currentPassword", PASSWORD));

        assertThat(response.status()).isEqualTo(200);
        assertThat(response.<Boolean>read("$.confirmationRequired")).isTrue();
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
        assertThat(signIn(browser(), "lovelace@example.com", PASSWORD).status()).isEqualTo(401);
        MimeMessage message = onlyMessageTo("lovelace@example.com");

        assertThat(confirm(tokenIn(message)).status()).isEqualTo(204);

        assertThat(signedInEmail(browser)).isEqualTo("lovelace@example.com");
        assertThat(signIn(browser(), "lovelace@example.com", PASSWORD).status()).isEqualTo(200);
        assertThat(signIn(browser(), "ada@example.com", PASSWORD).status()).isEqualTo(401);
    }

    @Test
    void aNewAddressThatWasTakenInTheMeantimeIsNotAssigned() throws Exception {
        Browser browser = confirmedAccount("ada@example.com");
        browser.post("/api/account/email", Map.of("email", "wanted@example.com", "currentPassword", PASSWORD));
        String token = tokenIn(onlyMessageTo("wanted@example.com"));
        mailServer.purgeEmailFromAllMailboxes();
        confirmedAccount("wanted@example.com");

        assertThat(confirm(token).code()).isEqualTo("email_in_use");
        assertThat(signedInEmail(browser)).isEqualTo("ada@example.com");
    }

    // ---- The public address -----------------------------------------------------

    @Test
    void linksUseThePublicAddressNotTheOneOfTheRequest() {
        confirmedAccount("ada@example.com");

        browser().post("/api/auth/password-reset/request", Map.of("email", "ada@example.com"), "X-Forwarded-Host",
                "attacker.example", "X-Forwarded-Proto", "https");

        assertThat(linkIn(onlyMessageTo("ada@example.com"))).startsWith(PUBLIC_ADDRESS + "/reset-password?token=")
            .doesNotContain("attacker.example");
    }

    // ---- Being added to a board -------------------------------------------------

    @Test
    void peopleAddedToABoardAreToldByEmailWithALinkToIt() throws Exception {
        Browser ada = confirmedAccount("ada@example.com");
        confirmedAccount("grace@example.com");
        String board = createBoard(ada, "Design review");

        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));

        MimeMessage message = onlyMessageTo("grace@example.com");
        assertThat(message.getSubject()).isEqualTo("Name of ada@example.com added you to the board \"Design review\"");
        assertThat(GreenMailUtil.getBody(message)).contains("as an editor");
        assertThat(linkIn(message)).isEqualTo(PUBLIC_ADDRESS + "/b/" + board);
    }

    @Test
    void peopleAFolderIsSharedWithAreToldOnceWithALinkToIt() throws Exception {
        Browser ada = confirmedAccount("ada@example.com");
        confirmedAccount("grace@example.com");
        String folder = ada.post("/api/folders", Map.of("name", "Workshops")).read("$.id");
        Map<String, Object> board = new java.util.HashMap<>();
        board.put("name", "Kickoff");
        board.put("folderId", folder);
        assertThat(ada.post("/api/boards", board).status()).isEqualTo(201);

        ada.post("/api/folders/" + folder + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        // One message for the folder, none for the board that comes with it.
        MimeMessage message = onlyMessageTo("grace@example.com");
        assertThat(message.getSubject())
            .isEqualTo("Name of ada@example.com shared the folder \"Workshops\" with you");
        assertThat(GreenMailUtil.getBody(message)).contains("as a viewer");
        assertThat(linkIn(message)).isEqualTo(PUBLIC_ADDRESS + "/folders/" + folder);
    }

    @Test
    void unconfirmedAddressesGetNoMessageAboutBoards() {
        Browser ada = confirmedAccount("ada@example.com");
        register(browser(), "grace@example.com", "Grace");
        onlyMessageTo("grace@example.com");
        try {
            mailServer.purgeEmailFromAllMailboxes();
        }
        catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
        String board = createBoard(ada, "Design review");

        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        assertNoMessage();
    }

    @Test
    void peopleAddedToABoardAreToldInTheirLanguage() throws Exception {
        Browser ada = confirmedAccount("ada@example.com");
        Browser grace = confirmedAccount("grace@example.com");
        grace.put("/api/account/language", Map.of("language", "de"));
        String board = createBoard(ada, "Design review");

        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        MimeMessage message = onlyMessageTo("grace@example.com");
        assertThat(message.getSubject())
            .isEqualTo("Name of ada@example.com hat dich zum Board „Design review“ hinzugefügt");
        assertThat(GreenMailUtil.getBody(message)).contains("als Betrachter");
    }

    // ---- Helpers ----------------------------------------------------------------

    /** Registers an account, confirms its address and returns a browser signed in as it. */
    private Browser confirmedAccount(String email) {
        register(browser(), email, "Name of " + email);
        confirm(tokenIn(onlyMessageTo(email)));
        try {
            mailServer.purgeEmailFromAllMailboxes();
        }
        catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
        Browser browser = browser();
        assertThat(signIn(browser, email, PASSWORD).status()).isEqualTo(200);
        return browser;
    }

    @Test
    void anAccountAnAdministratorCreatedGetsTheLinkByEmailAndUsingItConfirmsTheAddress() throws Exception {
        Browser admin = confirmedAccount("admin@example.com");

        Browser.Response created = admin.post("/api/admin/accounts",
                Map.of("email", "grace@example.com", "name", "Grace Hopper"));

        assertThat(created.status()).isEqualTo(201);
        assertThat(created.<Boolean>read("$.emailed")).isTrue();
        assertThat(created.<Object>read("$.link")).isNull();
        MimeMessage message = onlyMessageTo("grace@example.com");
        assertThat(message.getSubject()).contains("Name of admin@example.com");
        assertThat(linkIn(message)).startsWith(PUBLIC_ADDRESS + "/reset-password?welcome=1&token=");
        browser().post("/api/auth/password-reset/confirm",
                Map.of("token", tokenIn(message), "password", "chosen by grace"));
        assertThat(signIn(browser(), "grace@example.com", "chosen by grace").status()).isEqualTo(200);
    }

    private Browser.Response confirm(String token) {
        return browser().post("/api/auth/email-confirmation/confirm", Map.of("token", token));
    }

    /** Messages are sent in the background, so the test waits for the one it expects. */
    private static MimeMessage onlyMessageTo(String address) {
        assertThat(mailServer.waitForIncomingEmail(5000, 1)).as("a message arrives").isTrue();
        MimeMessage[] messages = mailServer.getReceivedMessages();
        assertThat(messages).hasSize(1);
        try {
            assertThat(Arrays.stream(messages[0].getRecipients(Message.RecipientType.TO)).map(Object::toString))
                .containsExactly(address);
        }
        catch (MessagingException ex) {
            throw new IllegalStateException(ex);
        }
        return messages[0];
    }

    private static void assertNoMessage() {
        assertThat(mailServer.waitForIncomingEmail(700, 1)).as("no message arrives").isFalse();
    }

    private static String linkIn(MimeMessage message) {
        Matcher matcher = LINK.matcher(GreenMailUtil.getBody(message));
        assertThat(matcher.find()).as("the message contains a link").isTrue();
        return matcher.group();
    }

    private static String tokenIn(MimeMessage message) {
        String link = linkIn(message);
        return link.substring(link.indexOf("token=") + "token=".length());
    }
}
