package app.boardcraft;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import app.boardcraft.images.BoardImages;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Videos of YouTube and Vimeo: turning a link into a video, its preview picture,
 * playing for everybody and the switch of the instance. The providers are a
 * small server of the test.
 */
class VideoTests extends IntegrationTest {

    private static final String PUBLIC = "dQw4w9WgXcQ";

    private static final String PRIVATE = "privateVid1";

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private static final HttpServer PROVIDER = provider();

    /** What the provider answers about any video: 200 as usual, or an error such as 500. */
    private static volatile int answer = 200;

    @Autowired
    BoardImages images;

    @DynamicPropertySource
    static void providers(DynamicPropertyRegistry registry) {
        String base = "http://localhost:" + PROVIDER.getAddress().getPort();
        registry.add("boardcraft.videos.youtube-oembed", () -> base + "/youtube/oembed");
        registry.add("boardcraft.videos.vimeo-oembed", () -> base + "/vimeo/oembed");
        registry.add("boardcraft.videos.picture-hosts", () -> "localhost");
    }

    @BeforeEach
    void providerAnswers() {
        answer = 200;
    }

    @Test
    void anEditorTurnsALinkIntoAVideoWithItsPreviewKeptOnTheBoard() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "grace@example.com", "viewer");

        Browser.Response resolved = ada.post("/api/boards/" + board + "/videos",
                Map.of("url", "https://youtu.be/" + PUBLIC + "?t=43"));

        assertThat(resolved.status()).isEqualTo(200);
        assertThat(resolved.<String>read("$.provider")).isEqualTo("youtube");
        assertThat(resolved.<String>read("$.video")).isEqualTo(PUBLIC);
        assertThat(resolved.<Integer>read("$.start")).isEqualTo(43);
        assertThat(resolved.<String>read("$.title")).isEqualTo("A song");
        assertThat(resolved.<Integer>read("$.width")).isEqualTo(48);
        String image = resolved.read("$.image");
        // Members get the picture from Boardcraft, not from the provider.
        assertThat(grace.getBytes("/api/images/" + image).statusCode()).isEqualTo(200);

        // A viewer cannot add videos.
        assertThat(grace.post("/api/boards/" + board + "/videos", Map.of("url", "https://youtu.be/" + PUBLIC))
            .status()).isEqualTo(403);
    }

    @Test
    void linksToNoVideoAndPrivateVideosAreRefused() {
        Browser ada = signedIn("ada@example.com");
        String path = "/api/boards/" + createBoard(ada, "Videos") + "/videos";

        Browser.Response other = ada.post(path, Map.of("url", "https://example.com/watch?v=" + PUBLIC));
        assertThat(other.status()).isEqualTo(400);
        assertThat(other.<String>read("$.code")).isEqualTo("not_a_video");

        Browser.Response hidden = ada.post(path, Map.of("url", "https://www.youtube.com/watch?v=" + PRIVATE));
        assertThat(hidden.status()).isEqualTo(422);
        assertThat(hidden.<String>read("$.code")).isEqualTo("video_unavailable");
    }

    @Test
    void aProviderThatCannotBeReachedLeavesAVideoWithoutPicture() {
        Browser ada = signedIn("ada@example.com");
        answer = 500;

        Browser.Response resolved = ada.post("/api/boards/" + createBoard(ada, "Videos") + "/videos",
                Map.of("url", "https://vimeo.com/76979871/8272103f6e"));

        assertThat(resolved.status()).isEqualTo(200);
        assertThat(resolved.<String>read("$.provider")).isEqualTo("vimeo");
        assertThat(resolved.<String>read("$.hash")).isEqualTo("8272103f6e");
        assertThat(resolved.<String>read("$.title")).isEmpty();
        assertThat(resolved.<Object>read("$.image")).isNull();
    }

    @Test
    void thePreviewPictureStaysWhileTheVideoIsOnTheBoard() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        String image = ada.post("/api/boards/" + board + "/videos", Map.of("url", "https://youtu.be/" + PUBLIC))
            .read("$.image");
        Socket tab = ada.socket(board);
        tab.next("init");
        put(tab, null, video(UUID.randomUUID().toString(), image, false));

        this.clock.advance(Duration.ofDays(3));

        assertThat(this.images.purge()).isZero();
        assertThat(ada.getBytes("/api/images/" + image).statusCode()).isEqualTo(200);
    }

    @Test
    void aDuplicatedBoardShowsItsOwnCopyOfThePreview() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        String image = ada.post("/api/boards/" + board + "/videos", Map.of("url", "https://youtu.be/" + PUBLIC))
            .read("$.image");
        Socket tab = ada.socket(board);
        tab.next("init");
        String video = put(tab, null, video(UUID.randomUUID().toString(), image, true));

        String copy = ada.post("/api/boards/" + board + "/duplicate", Map.of()).read("$.id");

        String copied = this.jdbc.sql("SELECT data ->> 'image' FROM board_elements WHERE board_id = ? AND id = ?")
            .params(UUID.fromString(copy), UUID.fromString(video))
            .query(String.class)
            .single();
        assertThat(copied).isNotEqualTo(image);
        assertThat(ada.getBytes("/api/images/" + copied).statusCode()).isEqualTo(200);
    }

    @Test
    void editorsPlayAVideoForEverybodyAndViewersFollow() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket viewersTab = viewer.socket(board);
        assertThat(JsonPath.<List<Object>>read(viewersTab.next("init"), "$.elementVideos")).isEmpty();
        String video = put(adasTab, viewersTab, video(UUID.randomUUID().toString(), null, true));

        long seq = adasTab.send("video", command(video, "play", 0));

        for (Socket tab : List.of(adasTab, viewersTab)) {
            String message = tab.next("elementVideo");
            assertThat(JsonPath.<String>read(message, "$.element")).isEqualTo(video);
            assertThat(JsonPath.<Integer>read(message, "$.seq")).isEqualTo((int) seq);
            assertThat(JsonPath.<String>read(message, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<String>read(message, "$.playback.state")).isEqualTo("playing");
            assertThat(JsonPath.<Integer>read(message, "$.playback.positionMs")).isZero();
            assertThat(JsonPath.<Long>read(message, "$.playback.since")).isEqualTo(JsonPath.<Long>read(message, "$.now"));
        }

        // A viewer controls nothing.
        viewersTab.send("video", command(video, "pause", 5000));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("elementVideo", A_MOMENT)).isFalse();

        // Somebody who comes 40 seconds later starts at about 0:40.
        this.clock.advance(Duration.ofSeconds(40));
        String late = ada.socket(board).next("init");
        assertThat(JsonPath.<String>read(late, "$.elementVideos[0].element")).isEqualTo(video);
        long since = JsonPath.<Long>read(late, "$.elementVideos[0].playback.since");
        assertThat(JsonPath.<Long>read(late, "$.now") - since).isBetween(40_000L, 41_000L);

        // Jumping and pausing reach everybody.
        adasTab.send("video", command(video, "seek", 150_000));
        assertThat(JsonPath.<Integer>read(viewersTab.next("elementVideo"), "$.playback.positionMs"))
            .isEqualTo(150_000);
        adasTab.next("elementVideo");
        adasTab.send("video", command(video, "pause", 151_000));
        String paused = viewersTab.next("elementVideo");
        assertThat(JsonPath.<String>read(paused, "$.playback.state")).isEqualTo("paused");
        assertThat(JsonPath.<Integer>read(paused, "$.playback.positionMs")).isEqualTo(151_000);
        adasTab.next("elementVideo");

        // Switching "Play for everybody" off stops it for everybody.
        put(adasTab, viewersTab, video(video, null, false));
        assertThat(JsonPath.<Object>read(viewersTab.next("elementVideo"), "$.playback")).isNull();
        adasTab.send("video", command(video, "play", 0));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_video");
    }

    @Test
    void playingIsNoChangeOfTheBoardAndCopiesDoNotPlay() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        Socket tab = ada.socket(board);
        tab.next("init");
        String video = put(tab, null, video(UUID.randomUUID().toString(), null, true));
        String note = UUID.randomUUID().toString();
        put(tab, null, Map.of("id", note, "type", "note", "z", 2, "data",
                Map.of("x", 0, "y", 0, "w", 160, "h", 160, "color", "yellow", "text", "")));

        tab.send("video", command(video, "play", 0));
        tab.next("elementVideo");
        // Moving it does not stop it.
        Map<String, Object> moved = video(video, null, true);
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) moved.get("data");
        data.put("x", 400);
        put(tab, null, moved);
        assertThat(tab.receives("elementVideo", A_MOMENT)).isFalse();

        // Commands for something that is no video change nothing.
        tab.send("video", command(note, "play", 0));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_video");

        // A deleted video brought back does not play.
        tab.send("delete", Map.of("ids", List.of(video)));
        tab.next("elements");
        String after = ada.socket(board).next("init");
        assertThat(JsonPath.<List<Object>>read(after, "$.elementVideos")).isEmpty();
    }

    @Test
    void administratorsSwitchVideosOff() {
        Browser admin = signedIn("admin@example.com");
        String board = createBoard(admin, "Videos");
        Socket tab = admin.socket(board);
        tab.next("init");
        String video = put(tab, null, video(UUID.randomUUID().toString(), null, true));
        assertThat(browser().get("/api/session").<Boolean>read("$.videos")).isTrue();
        assertThat(admin.get("/api/admin/settings").<Boolean>read("$.videosEnabled")).isTrue();

        Browser.Response off = admin.put("/api/admin/settings", Map.of("videosEnabled", false));

        assertThat(off.<Boolean>read("$.videosEnabled")).isFalse();
        // Registration was left as it was.
        assertThat(off.<Boolean>read("$.registrationOpen")).isTrue();
        assertThat(browser().get("/api/session").<Boolean>read("$.videos")).isFalse();
        Browser.Response lookup = admin.post("/api/boards/" + board + "/videos",
                Map.of("url", "https://youtu.be/" + PUBLIC));
        assertThat(lookup.status()).isEqualTo(409);
        assertThat(lookup.<String>read("$.code")).isEqualTo("videos_off");
        tab.send("put", Map.of("elements", List.of(video(UUID.randomUUID().toString(), null, false))));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("videos_off");
        tab.send("video", command(video, "play", 0));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_video");
        // The video on the board can still be changed.
        put(tab, null, video(video, null, false));

        admin.put("/api/admin/settings", Map.of("videosEnabled", true));
        assertThat(browser().get("/api/session").<Boolean>read("$.videos")).isTrue();
    }

    private static Map<String, Object> video(String id, String image, boolean together) {
        Map<String, Object> data = new HashMap<>();
        data.put("x", 100);
        data.put("y", 80);
        data.put("w", 480);
        data.put("h", 270);
        data.put("provider", "youtube");
        data.put("video", PUBLIC);
        data.put("hash", null);
        data.put("start", 0);
        data.put("title", "A song");
        data.put("image", image);
        data.put("together", together);
        Map<String, Object> element = new HashMap<>();
        element.put("id", id);
        element.put("type", "video");
        element.put("z", 1);
        element.put("data", data);
        return element;
    }

    private static Map<String, Object> command(String element, String action, long at) {
        return Map.of("element", element, "action", action, "at", at);
    }

    /** Puts an element on the board and waits until the tabs have it. @return its id */
    private static String put(Socket tab, Socket other, Map<String, Object> element) {
        tab.send("put", Map.of("elements", List.of(element)));
        tab.next("elements");
        if (other != null) {
            other.next("elements");
        }
        return (String) element.get("id");
    }

    private String sharedBoard(Browser owner, String email, String role) {
        String board = createBoard(owner, "Videos");
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    /** YouTube's and Vimeo's oEmbed and picture servers, as far as Boardcraft uses them. */
    private static HttpServer provider() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/youtube/oembed", VideoTests::oembed);
            server.createContext("/vimeo/oembed", VideoTests::oembed);
            server.createContext("/picture.png", (exchange) -> {
                byte[] png = Images.png(48, 36);
                exchange.getResponseHeaders().add("Content-Type", "image/png");
                exchange.sendResponseHeaders(200, png.length);
                try (OutputStream body = exchange.getResponseBody()) {
                    body.write(png);
                }
            });
            server.start();
            return server;
        }
        catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static void oembed(HttpExchange exchange) throws IOException {
        String query = exchange.getRequestURI().getQuery();
        int status = query.contains(PRIVATE) ? 403 : answer;
        String base = "http://localhost:" + PROVIDER.getAddress().getPort();
        byte[] body = (status == 200 ? "{\"title\":\"A song\",\"thumbnail_url\":\"" + base + "/picture.png\"}" : "{}")
            .getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, body.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(body);
        }
    }
}
