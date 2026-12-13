package app.boardcraft;

import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The language a person chooses, kept with the account. */
class LanguageTests extends IntegrationTest {

    @Test
    void theChosenLanguageIsKeptWithTheAccountUntilItIsRemoved() {
        Browser ada = signedIn("ada@example.com");
        assertThat(ada.get("/api/session").<Object>read("$.account.language")).isNull();

        Browser.Response chosen = ada.put("/api/account/language", Map.of("language", "de"));

        assertThat(chosen.status()).isEqualTo(200);
        assertThat(chosen.<String>read("$.language")).isEqualTo("de");
        assertThat(ada.get("/api/session").<String>read("$.account.language")).isEqualTo("de");

        Map<String, Object> none = new HashMap<>();
        none.put("language", null);
        assertThat(ada.put("/api/account/language", none).<Object>read("$.language")).isNull();
        assertThat(ada.get("/api/session").<Object>read("$.account.language")).isNull();
    }

    @Test
    void aLanguageThatIsNotOfferedIsRefused() {
        Browser ada = signedIn("ada@example.com");

        Browser.Response refused = ada.put("/api/account/language", Map.of("language", "xx"));

        assertThat(refused.status()).isEqualTo(400);
        assertThat(refused.code()).isEqualTo("invalid_language");
    }

    @Test
    void registeringKeepsTheLanguageTheWebAppShowed() {
        Browser ada = browser();
        ada.post("/api/auth/register",
                Map.of("email", "ada@example.com", "name", "Ada", "password", PASSWORD, "language", "fr"));
        Browser grace = browser();
        grace.post("/api/auth/register",
                Map.of("email", "grace@example.com", "name", "Grace", "password", PASSWORD, "language", "xx"));

        assertThat(ada.get("/api/session").<String>read("$.account.language")).isEqualTo("fr");
        assertThat(grace.get("/api/session").<Object>read("$.account.language")).isNull();
    }
}
