package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import app.boardcraft.accounts.AccountPictures;

import static org.assertj.core.api.Assertions.assertThat;

/** Profile pictures: set, shown wherever the person appears, and removed. */
class PictureTests extends IntegrationTest {

    @Test
    void aPictureIsShownWhereverThePersonAppears() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Faces");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        assertThat(ada.get("/api/session").<Object>read("$.account.picture")).isNull();
        byte[] png = Images.png(256, 256);

        Browser.Response set = ada.putBytes("/api/account/picture", png, "image/png");

        assertThat(set.status()).isEqualTo(200);
        String address = set.read("$.picture");
        assertThat(address).startsWith("/api/accounts/" + idOf("ada@example.com") + "/picture?v=");
        assertThat(ada.get("/api/session").<String>read("$.account.picture")).isEqualTo(address);
        var picture = grace.getBytes(address);
        assertThat(picture.statusCode()).isEqualTo(200);
        assertThat(picture.body()).isEqualTo(png);
        assertThat(picture.headers().firstValue("Content-Type")).contains("image/png");
        assertThat(browser().getBytes(address).statusCode()).isEqualTo(401);
        assertThat(grace.get("/api/boards/" + board).<List<Object>>read("$.members[*].picture"))
            .containsExactly(address, null);
        try (Socket tab = grace.socket(board)) {
            String init = tab.next("init");
            assertThat(JsonPath.<Object>read(init, "$.you.picture")).isNull();
        }
        try (Socket tab = ada.socket(board)) {
            assertThat(JsonPath.<String>read(tab.next("init"), "$.you.picture")).isEqualTo(address);
        }

        Browser.Response removed = ada.delete("/api/account/picture");
        assertThat(removed.<Object>read("$.picture")).isNull();
        assertThat(grace.getBytes(address).statusCode()).isEqualTo(404);
    }

    @Test
    void onlySmallRasterPicturesAreTaken() {
        Browser ada = signedIn("ada@example.com");

        Browser.Response svg = ada.putBytes("/api/account/picture",
                "<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes(), "image/svg+xml");
        Browser.Response huge = ada.putBytes("/api/account/picture", Images.png(2000, 10), "image/png");
        Browser.Response large = ada.putBytes("/api/account/picture", new byte[AccountPictures.MAX_SIZE + 1],
                "image/png");

        assertThat(svg.code()).isEqualTo("unsupported_picture");
        assertThat(huge.code()).isEqualTo("unsupported_picture");
        assertThat(large.status()).isEqualTo(413);
        assertThat(ada.get("/api/session").<Object>read("$.account.picture")).isNull();
    }
}
