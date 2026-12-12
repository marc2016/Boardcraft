package app.boardcraft;

import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.images.BoardImages;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Images for boards: upload, delivery, image elements and the cleanup. The
 * same tests run with files in a folder (this class) and in an S3 store
 * ({@link S3ImageTests}).
 */
class ImageTests extends IntegrationTest {

    @Autowired
    BoardImages images;

    @Test
    void theSessionSaysThatImagesAreAvailable() {
        assertThat(browser().get("/api/session").<Boolean>read("$.images")).isTrue();
    }

    @Test
    void anEditorUploadsAnImageAndMembersGetItBack() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = shared(ada, "grace@example.com", "editor");
        byte[] png = Images.png(64, 48);

        Browser.Response uploaded = grace.postBytes("/api/boards/" + board + "/images", png, "image/png");

        assertThat(uploaded.status()).isEqualTo(201);
        assertThat(uploaded.<Integer>read("$.width")).isEqualTo(64);
        assertThat(uploaded.<Integer>read("$.height")).isEqualTo(48);
        assertThat(uploaded.<String>read("$.contentType")).isEqualTo("image/png");
        String id = uploaded.read("$.id");
        for (Browser member : List.of(ada, grace)) {
            HttpResponse<byte[]> image = member.getBytes("/api/images/" + id);
            assertThat(image.statusCode()).isEqualTo(200);
            assertThat(image.body()).isEqualTo(png);
            assertThat(image.headers().firstValue("Content-Type")).contains("image/png");
            assertThat(image.headers().firstValue("X-Content-Type-Options")).contains("nosniff");
            assertThat(image.headers().firstValue("Content-Security-Policy")).hasValueSatisfying(
                    (policy) -> assertThat(policy).contains("sandbox").contains("default-src 'none'"));
            assertThat(image.headers().firstValue("Cache-Control"))
                .hasValueSatisfying((cache) -> assertThat(cache).contains("private").contains("immutable"));
        }
    }

    @Test
    void theFormatComesFromTheBytes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");

        Browser.Response jpeg = ada.postBytes("/api/boards/" + board + "/images", Images.jpeg(20, 10), "image/png");

        assertThat(jpeg.status()).isEqualTo(201);
        assertThat(jpeg.<String>read("$.contentType")).isEqualTo("image/jpeg");
        assertThat(ada.getBytes("/api/images/" + jpeg.read("$.id")).headers().firstValue("Content-Type"))
            .contains("image/jpeg");
        assertThat(ada.postBytes("/api/boards/" + board + "/images", Images.gif(5, 5), "").status()).isEqualTo(201);
        assertThat(ada.postBytes("/api/boards/" + board + "/images", Images.webp(5, 5), "image/webp").status())
            .isEqualTo(201);
    }

    @Test
    void svgImagesAreCleanedAndDeliveredSoThatNothingInThemRuns() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");

        Browser.Response svg = ada.postBytes("/api/boards/" + board + "/images", """
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20" onload="alert(1)">
                  <script>alert(2)</script><rect width="40" height="20" fill="teal"/>
                </svg>
                """.getBytes(), "image/svg+xml");

        assertThat(svg.status()).isEqualTo(201);
        assertThat(svg.<String>read("$.contentType")).isEqualTo("image/svg+xml");
        assertThat(svg.<Integer>read("$.width")).isEqualTo(40);
        assertThat(svg.<Integer>read("$.height")).isEqualTo(20);
        var delivered = ada.getBytes("/api/images/" + svg.read("$.id"));
        String body = new String(delivered.body());
        assertThat(body).contains("<rect", "teal").doesNotContain("alert", "script", "onload");
        assertThat(delivered.headers().firstValue("Content-Type")).contains("image/svg+xml");
        assertThat(delivered.headers().firstValue("Content-Security-Policy").orElseThrow()).contains("sandbox",
                "default-src 'none'");
    }

    @Test
    void filesThatAreNotAcceptedImagesAreRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        String path = "/api/boards/" + board + "/images";

        Browser.Response svg = ada.postBytes(path, "<svg><script>alert(1)</script></svg>".getBytes(),
                "image/svg+xml");
        Browser.Response text = ada.postBytes(path, "not a picture".getBytes(), "image/png");
        Browser.Response pdf = ada.postBytes(path, "%PDF-1.7".getBytes(), "application/pdf");

        for (Browser.Response refused : List.of(svg, text, pdf)) {
            assertThat(refused.status()).isEqualTo(400);
            assertThat(refused.code()).isEqualTo("unsupported_image");
        }
        assertThat(storedImages()).isZero();
    }

    @Test
    void anImageOfMoreThanTenMegabytesIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        byte[] large = new byte[BoardImages.MAX_SIZE + 1];
        System.arraycopy(Images.png(1, 1), 0, large, 0, 30);

        Browser.Response refused = ada.postBytes("/api/boards/" + board + "/images", large, "image/png");

        assertThat(refused.status()).isEqualTo(413);
        assertThat(refused.code()).isEqualTo("image_too_large");
        assertThat(storedImages()).isZero();
    }

    @Test
    void viewersAndStrangersCannotUpload() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        Browser stranger = signedIn("stranger@example.com");
        String board = shared(ada, "viewer@example.com", "viewer");
        String path = "/api/boards/" + board + "/images";

        assertThat(viewer.postBytes(path, Images.png(2, 2), "image/png").status()).isEqualTo(403);
        assertThat(stranger.postBytes(path, Images.png(2, 2), "image/png").status()).isEqualTo(404);
        assertThat(storedImages()).isZero();
    }

    @Test
    void onlyMembersGetAnImage() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        Browser stranger = signedIn("stranger@example.com");
        String board = shared(ada, "viewer@example.com", "viewer");
        String id = upload(ada, board);

        assertThat(viewer.getBytes("/api/images/" + id).statusCode()).isEqualTo(200);
        assertThat(stranger.getBytes("/api/images/" + id).statusCode()).isEqualTo(404);
        assertThat(browser().getBytes("/api/images/" + id).statusCode()).isEqualTo(401);
        assertThat(ada.getBytes("/api/images/" + UUID.randomUUID()).statusCode()).isEqualTo(404);

        assertThat(ada.delete("/api/boards/" + board).status()).isEqualTo(204);
        assertThat(ada.getBytes("/api/images/" + id).statusCode()).isEqualTo(404);
    }

    @Test
    void anImageElementIsKeptWithItsPlaceAndSize() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        String image = upload(ada, board);
        String element = UUID.randomUUID().toString();
        Socket tab = ada.socket(board);
        tab.next("init");

        tab.put(imageElement(element, image, "photo.png"));
        tab.next("elements");
        tab.close();

        String init = ada.socket(board).next("init");
        String stored = "$.elements[?(@.id == '" + element + "')]";
        assertThat(JsonPath.<List<String>>read(init, stored + ".type")).containsExactly("image");
        assertThat(JsonPath.<List<String>>read(init, stored + ".data.image")).containsExactly(image);
        assertThat(JsonPath.<List<String>>read(init, stored + ".data.name")).containsExactly("photo.png");
        assertThat(JsonPath.<List<Double>>read(init, stored + ".data.w")).containsExactly(320.0);
        assertThat(JsonPath.<List<Double>>read(init, stored + ".data.h")).containsExactly(240.0);
    }

    @Test
    void anImageElementMustShowAnImageOfItsBoard() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        String other = createBoard(ada, "Other");
        String foreign = upload(ada, other);
        Socket tab = ada.socket(board);
        tab.next("init");

        for (Map<String, Object> element : List.of(imageElement(UUID.randomUUID().toString(), foreign, "a.png"),
                imageElement(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "b.png"),
                imageElement(UUID.randomUUID().toString(), upload(ada, board), "x".repeat(256)))) {
            long seq = tab.put(element);
            String refused = tab.next("refused");
            assertThat(JsonPath.<String>read(refused, "$.code")).isEqualTo("invalid_element");
            assertThat(JsonPath.<Integer>read(refused, "$.seq")).isEqualTo((int) seq);
        }
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.elements")).isEmpty();
    }

    @Test
    void imagesOfOtherBoardsAreCopiedForPasting() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String from = createBoard(ada, "From");
        String to = shared(ada, "grace@example.com", "editor");
        String mine = upload(ada, from);
        String already = upload(ada, to);

        Browser.Response copied = ada.post("/api/boards/" + to + "/images/copies",
                Map.of("images", List.of(mine, already)));

        assertThat(copied.status()).isEqualTo(200);
        String copy = copied.read("$.images['" + mine + "']");
        assertThat(copy).isNotEqualTo(mine);
        assertThat(copied.<String>read("$.images['" + already + "']")).isEqualTo(already);
        assertThat(grace.getBytes("/api/images/" + copy).body()).isEqualTo(ada.getBytes("/api/images/" + mine).body());
        Socket tab = ada.socket(to);
        tab.next("init");
        tab.put(imageElement(UUID.randomUUID().toString(), copy, "pasted.png"));
        assertThat(tab.next("elements")).isNotNull();

        // Grace may edit the target, but cannot see Ada's other board.
        Browser.Response refused = grace.post("/api/boards/" + to + "/images/copies",
                Map.of("images", List.of(mine)));
        assertThat(refused.status()).isEqualTo(404);
        // Nobody copies onto a board they cannot edit.
        assertThat(grace.post("/api/boards/" + from + "/images/copies", Map.of("images", List.of(already)))
            .status()).isEqualTo(404);
    }

    @Test
    void anImageNeverPlacedIsRemovedAfterADay() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        String id = upload(ada, board);

        assertThat(this.images.purge()).isZero();
        this.clock.advance(Duration.ofHours(25));
        assertThat(this.images.purge()).isEqualTo(1);

        assertThat(storedImages()).isZero();
        this.clock.reset();
        assertThat(ada.getBytes("/api/images/" + id).statusCode()).isEqualTo(404);
    }

    @Test
    void anImageIsKeptWhileAnElementShowsIt() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        String id = upload(ada, board);
        String element = UUID.randomUUID().toString();
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(imageElement(element, id, "photo.png"));
        tab.next("elements");
        // Deleted, but its tombstone still shows the image, so that undo brings it back.
        tab.delete(element);
        tab.next("elements");

        this.clock.advance(Duration.ofDays(3));
        assertThat(this.images.purge()).isZero();
        this.clock.reset();

        assertThat(ada.getBytes("/api/images/" + id).statusCode()).isEqualTo(200);
    }

    @Test
    void theImagesOfABoardDeletedForGoodAreRemoved() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        String id = upload(ada, board);
        String element = UUID.randomUUID().toString();
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(imageElement(element, id, "photo.png"));
        tab.next("elements");
        tab.close();

        assertThat(ada.delete("/api/boards/" + board).status()).isEqualTo(204);
        assertThat(ada.delete("/api/boards/trash/" + board).status()).isEqualTo(204);

        assertThat(this.images.purge()).isEqualTo(1);
        assertThat(storedImages()).isZero();
    }

    @Test
    void aDuplicatedBoardShowsCopiesOfItsImages() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String original = shared(ada, "grace@example.com", "editor");
        String id = upload(ada, original);
        String element = placed(ada, original, id);

        Browser.Response copy = grace.post("/api/boards/" + original + "/duplicate", Map.of());

        assertThat(copy.status()).isEqualTo(201);
        String copied = shownImage(copy.read("$.id"), element);
        assertThat(copied).isNotEqualTo(id);
        assertThat(grace.getBytes("/api/images/" + copied).body()).isEqualTo(Images.png(32, 24));
        // The copy belongs to grace alone, and outlives the original board.
        assertThat(ada.getBytes("/api/images/" + copied).statusCode()).isEqualTo(404);
        assertThat(ada.delete("/api/boards/" + original).status()).isEqualTo(204);
        assertThat(ada.delete("/api/boards/trash/" + original).status()).isEqualTo(204);
        this.clock.advance(Duration.ofDays(3));
        assertThat(this.images.purge()).isEqualTo(1);
        this.clock.reset();
        assertThat(grace.getBytes("/api/images/" + copied).statusCode()).isEqualTo(200);
    }

    @Test
    void aBoardStartedFromATemplateShowsItsImages() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        String id = upload(ada, board);
        String element = placed(ada, board, id);
        Browser.Response template = ada.post("/api/templates", Map.of("boardId", board, "name", "Retro"));
        assertThat(template.status()).isEqualTo(201);

        Browser.Response started = grace.post("/api/templates/" + template.read("$.id") + "/boards", Map.of());

        assertThat(started.status()).isEqualTo(201);
        String shown = shownImage(started.read("$.id"), element);
        assertThat(shown).isNotEqualTo(id);
        assertThat(grace.getBytes("/api/images/" + shown).body()).isEqualTo(Images.png(32, 24));
        this.clock.advance(Duration.ofDays(3));
        assertThat(this.images.purge()).isZero();
        this.clock.reset();
    }

    String placed(Browser browser, String board, String image) {
        String element = UUID.randomUUID().toString();
        Socket tab = browser.socket(board);
        tab.next("init");
        tab.put(imageElement(element, image, "photo.png"));
        tab.next("elements");
        tab.close();
        return element;
    }

    String shownImage(String board, String element) {
        return this.jdbc.sql("SELECT data ->> 'image' FROM board_elements WHERE board_id = ?::uuid AND id = ?::uuid")
            .params(board, element)
            .query(String.class)
            .single();
    }

    String upload(Browser browser, String board) {
        Browser.Response uploaded = browser.postBytes("/api/boards/" + board + "/images", Images.png(32, 24),
                "image/png");
        assertThat(uploaded.status()).isEqualTo(201);
        return uploaded.read("$.id");
    }

    static Map<String, Object> imageElement(String id, String image, String name) {
        return Map.of("id", id, "type", "image", "z", 1, "data",
                Map.of("x", 10, "y", 20, "w", 320, "h", 240, "image", image, "name", name));
    }

    long storedImages() {
        return this.jdbc.sql("SELECT count(*) FROM board_images").query(Long.class).single();
    }

    private String shared(Browser owner, String email, String role) {
        String board = createBoard(owner, "Pictures");
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
