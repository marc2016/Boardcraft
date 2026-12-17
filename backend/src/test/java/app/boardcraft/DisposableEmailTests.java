package app.boardcraft;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DisposableEmailTests extends IntegrationTest {

    private Integer accountCount() {
        return this.jdbc.sql("SELECT count(*) FROM accounts").query(Integer.class).single();
    }

    @Test
    void registeringWithADisposableAddressIsRefused() {
        signedIn("admin@example.com");

        Browser.Response response = register(browser(), "someone@mailinator.com", "Someone");

        assertThat(response.status()).isEqualTo(400);
        assertThat(response.code()).isEqualTo("disposable_email");
        assertThat(register(browser(), "someone@inbox.YOPMAIL.com", "Someone").code()).isEqualTo("disposable_email");
        assertThat(accountCount()).isEqualTo(1);
    }

    @Test
    void theAddressCannotBeChangedToADisposableOne() {
        Browser ada = signedIn("ada@example.com");

        Browser.Response response = ada.post("/api/account/email",
                Map.of("email", "ada@mailinator.com", "currentPassword", PASSWORD));

        assertThat(response.code()).isEqualTo("disposable_email");
        assertThat(signedInEmail(ada)).isEqualTo("ada@example.com");
    }

    @Test
    void administratorsCannotCreateOrMoveAccountsToDisposableAddresses() {
        Browser admin = signedIn("admin@example.com");
        signedIn("grace@example.com");

        assertThat(admin.post("/api/admin/accounts", Map.of("email", "linus@mailinator.com", "name", "Linus")).code())
            .isEqualTo("disposable_email");
        assertThat(admin.patch("/api/admin/accounts/" + idOf("grace@example.com"),
                Map.of("email", "grace@mailinator.com")).code())
            .isEqualTo("disposable_email");
    }

    @Test
    void administratorsAddDomainsAndAllowExceptions() {
        Browser admin = signedIn("admin@example.com");
        Browser.Response settings = admin.get("/api/admin/settings");
        assertThat(settings.<List<String>>read("$.blockedEmailDomains")).isEmpty();
        assertThat(settings.<List<String>>read("$.allowedEmailDomains")).isEmpty();
        assertThat(settings.<Integer>read("$.listedEmailDomains")).isGreaterThan(1000);

        Browser.Response changed = admin.put("/api/admin/settings", Map.of("blockedEmailDomains",
                List.of(" Spam.Example ", "@junk.example"), "allowedEmailDomains", List.of("mailinator.com")));

        assertThat(changed.status()).isEqualTo(200);
        assertThat(changed.<List<String>>read("$.blockedEmailDomains")).containsExactly("spam.example", "junk.example");
        assertThat(changed.<List<String>>read("$.allowedEmailDomains")).containsExactly("mailinator.com");
        assertThat(register(browser(), "someone@team.spam.example", "Someone").code()).isEqualTo("disposable_email");
        assertThat(register(browser(), "someone@mailinator.com", "Someone").status()).isEqualTo(201);
    }

    @Test
    void invalidDomainsAreRefusedAndChangeNothing() {
        Browser admin = signedIn("admin@example.com");

        Browser.Response refused = admin.put("/api/admin/settings",
                Map.of("blockedEmailDomains", List.of("spam.example", "not a domain")));

        assertThat(refused.status()).isEqualTo(400);
        assertThat(refused.code()).isEqualTo("invalid_email_domain");
        assertThat(admin.get("/api/admin/settings").<List<String>>read("$.blockedEmailDomains")).isEmpty();
    }

    @Test
    void accountsThatHaveADisposableAddressKeepIt() {
        Browser admin = signedIn("admin@example.com");
        Browser someone = signedIn("someone@spam.example");

        admin.put("/api/admin/settings", Map.of("blockedEmailDomains", List.of("spam.example")));

        assertThat(signIn(browser(), "someone@spam.example", PASSWORD).status()).isEqualTo(200);
        assertThat(someone.patch("/api/account", Map.of("name", "Still here")).status()).isLessThan(300);
        assertThat(signedInEmail(someone)).isEqualTo("someone@spam.example");
    }

}
