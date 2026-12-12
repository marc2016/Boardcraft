package app.boardcraft;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

/** An instance without storage for files offers no images and takes none. */
@TestPropertySource(properties = "boardcraft.files-dir=")
class NoImageStorageTests extends IntegrationTest {

    @Test
    void imagesAreNotAvailable() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");

        assertThat(ada.get("/api/session").<Boolean>read("$.images")).isFalse();
        Browser.Response refused = ada.postBytes("/api/boards/" + board + "/images", Images.png(4, 4), "image/png");
        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("images_unavailable");
        assertThat(ada.getBytes("/api/images/" + UUID.randomUUID()).statusCode()).isEqualTo(404);
    }
}
