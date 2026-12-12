package app.boardcraft;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Each person's choice of tools in the toolbar of boards. */
class ToolbarTests extends IntegrationTest {

    @Test
    void theToolbarIsKeptPerPersonUntilItIsReset() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");

        assertThat(ada.get("/api/account/toolbar").status()).isEqualTo(204);
        Browser.Response saved = ada.put("/api/account/toolbar",
                Map.of("order", List.of("select", "hand", "pen", "note"), "hidden", List.of("note", "note")));

        assertThat(saved.status()).isEqualTo(200);
        Browser.Response read = ada.get("/api/account/toolbar");
        assertThat(read.<List<String>>read("$.order")).containsExactly("select", "hand", "pen", "note");
        assertThat(read.<List<String>>read("$.hidden")).containsExactly("note");
        assertThat(grace.get("/api/account/toolbar").status()).isEqualTo(204);

        assertThat(ada.delete("/api/account/toolbar").status()).isEqualTo(204);
        assertThat(ada.get("/api/account/toolbar").status()).isEqualTo(204);
    }

    @Test
    void anInvalidLayoutIsRefused() {
        Browser ada = signedIn("ada@example.com");

        for (Map<String, Object> layout : List.<Map<String, Object>>of(
                Map.of("order", List.of("pen", "pen"), "hidden", List.of()),
                Map.of("order", List.of("Pen!"), "hidden", List.of()),
                Map.of("order", List.of("pen"), "hidden", List.of("note")), Map.of("order", List.of("pen")))) {
            Browser.Response refused = ada.put("/api/account/toolbar", layout);
            assertThat(refused.status()).as(layout.toString()).isEqualTo(400);
        }
        assertThat(ada.get("/api/account/toolbar").status()).isEqualTo(204);
        assertThat(browser().get("/api/account/toolbar").status()).isEqualTo(401);
    }
}
