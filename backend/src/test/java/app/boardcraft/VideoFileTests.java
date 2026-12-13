package app.boardcraft;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.images.BoardVideos;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Own video files on boards (#120): upload, delivery with seeking, elements,
 * copies, cleanup and board files. The same tests run with files in a folder
 * (this class) and in an S3 store ({@link S3VideoFileTests}).
 */
class VideoFileTests extends IntegrationTest {

    @Autowired
    BoardVideos videos;

    @Test
    void theSessionNamesTheLimit() {
        assertThat(browser().get("/api/session").<Number>read("$.videoUploadLimit").longValue())
            .isEqualTo(200L * 1024 * 1024);
    }

    @Test
    void anEditorUploadsAVideoAndMembersPlayItWithSeeking() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = shared(ada, "grace@example.com", "viewer");
        byte[] mp4 = mp4(300_000);

        Browser.Response uploaded = ada.postBytes("/api/boards/" + board + "/video-files", mp4, "video/mp4");

        assertThat(uploaded.status()).isEqualTo(201);
        assertThat(uploaded.<String>read("$.contentType")).isEqualTo("video/mp4");
        assertThat(uploaded.<Integer>read("$.size")).isEqualTo(mp4.length);
        String id = uploaded.read("$.id");
        for (Browser member : List.of(ada, grace)) {
            HttpResponse<byte[]> whole = fetch(member, id);
            assertThat(whole.statusCode()).isEqualTo(200);
            assertThat(whole.body()).isEqualTo(mp4);
            HttpResponse<byte[]> part = fetch(member, id, "Range", "bytes=1000-1999");
            assertThat(part.statusCode()).isEqualTo(206);
            assertThat(part.body()).isEqualTo(Arrays.copyOfRange(mp4, 1000, 2000));
        }
    }

    @Test
    void webmIsAcceptedAndOtherFilesAreRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        String path = "/api/boards/" + board + "/video-files";

        Browser.Response webm = ada.postBytes(path, webm(5_000), "video/webm");
        assertThat(webm.status()).isEqualTo(201);
        assertThat(webm.<String>read("$.contentType")).isEqualTo("video/webm");

        byte[] quickTime = mp4(5_000);
        System.arraycopy("qt  ".getBytes(), 0, quickTime, 8, 4);
        for (byte[] refused : List.of("PK\u0003\u0004 not a video".getBytes(), quickTime, new byte[0])) {
            Browser.Response answer = ada.postBytes(path, refused, "video/mp4");
            assertThat(answer.status()).isEqualTo(400);
            assertThat(answer.code()).isEqualTo("unsupported_video");
        }
        assertThat(storedVideos()).isEqualTo(1);
    }

    @Test
    void viewersAndStrangersCannotUploadAndStrangersGetNothing() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser eve = signedIn("eve@example.com");
        String board = shared(ada, "grace@example.com", "viewer");
        String id = upload(ada, board);

        assertThat(grace.postBytes("/api/boards/" + board + "/video-files", mp4(100), "video/mp4").status())
            .isEqualTo(403);
        assertThat(eve.postBytes("/api/boards/" + board + "/video-files", mp4(100), "video/mp4").status())
            .isEqualTo(404);
        assertThat(eve.getBytes("/api/video-files/" + id).statusCode()).isEqualTo(404);
        assertThat(storedVideos()).isEqualTo(1);
    }

    @Test
    void theLimitIsSetByAdministratorsAndZeroSwitchesUploadsOff() {
        Browser admin = signedIn("admin@example.com");
        String board = createBoard(admin, "Videos");
        String path = "/api/boards/" + board + "/video-files";

        assertThat(admin.get("/api/admin/settings").<Integer>read("$.videoUploadMb")).isEqualTo(200);
        assertThat(admin.put("/api/admin/settings", Map.of("videoUploadMb", 1)).status()).isEqualTo(200);
        Browser.Response tooLarge = admin.postBytes(path, mp4(1024 * 1024 + 1), "video/mp4");
        assertThat(tooLarge.status()).isEqualTo(413);
        assertThat(tooLarge.code()).isEqualTo("video_too_large");
        assertThat(admin.postBytes(path, mp4(1024 * 1024), "video/mp4").status()).isEqualTo(201);

        assertThat(admin.put("/api/admin/settings", Map.of("videoUploadMb", 0)).status()).isEqualTo(200);
        assertThat(browser().get("/api/session").<Integer>read("$.videoUploadLimit")).isZero();
        Browser.Response off = admin.postBytes(path, mp4(100), "video/mp4");
        assertThat(off.status()).isEqualTo(409);
        assertThat(off.code()).isEqualTo("video_uploads_off");
        assertThat(admin.put("/api/admin/settings", Map.of("videoUploadMb", 5000)).status()).isEqualTo(400);
        assertThat(storedVideos()).isEqualTo(1);
    }

    @Test
    void aVideoElementPlaysOnlyAFileOfItsBoard() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        String other = createBoard(ada, "Other");
        String mine = upload(ada, board);
        String foreign = upload(ada, other);
        Socket tab = ada.socket(board);
        tab.next("init");

        tab.put(fileVideo(UUID.randomUUID().toString(), mine, 270, 480));
        assertThat(tab.next("elements")).isNotNull();
        for (Map<String, Object> element : List.of(fileVideo(UUID.randomUUID().toString(), foreign, 480, 270),
                fileVideo(UUID.randomUUID().toString(), UUID.randomUUID().toString(), 480, 270),
                fileVideo(UUID.randomUUID().toString(), mine, 1000, 200))) {
            tab.put(element);
            assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_element");
        }
    }

    @Test
    void anUnplacedVideoIsRemovedAfterADayAndAPlacedOneIsKept() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Videos");
        String unplaced = upload(ada, board);
        String placed = upload(ada, board);
        place(ada, board, placed);

        this.clock.advance(Duration.ofHours(25));
        assertThat(this.videos.purge()).isEqualTo(1);
        this.clock.reset();

        assertThat(ada.getBytes("/api/video-files/" + unplaced).statusCode()).isEqualTo(404);
        assertThat(fetch(ada, placed).statusCode()).isEqualTo(200);
    }

    @Test
    void videosAreCopiedWithBoardsAndForPasting() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String original = shared(ada, "grace@example.com", "editor");
        String id = upload(ada, original);
        String element = place(ada, original, id);

        Browser.Response duplicate = grace.post("/api/boards/" + original + "/duplicate", Map.of());
        assertThat(duplicate.status()).isEqualTo(201);
        String copied = playedFile(duplicate.read("$.id"), element);
        assertThat(copied).isNotEqualTo(id);
        assertThat(fetch(grace, copied).body()).isEqualTo(mp4(20_000));
        assertThat(ada.getBytes("/api/video-files/" + copied).statusCode()).isEqualTo(404);

        String to = createBoard(grace, "Pasted");
        Browser.Response pasted = grace.post("/api/boards/" + to + "/video-files/copies",
                Map.of("videos", List.of(id)));
        assertThat(pasted.status()).isEqualTo(200);
        String copy = pasted.read("$.videos['" + id + "']");
        assertThat(fetch(grace, copy).body()).isEqualTo(mp4(20_000));
        Browser eve = signedIn("eve@example.com");
        String evesBoard = createBoard(eve, "Mine");
        assertThat(eve.post("/api/boards/" + evesBoard + "/video-files/copies", Map.of("videos", List.of(id)))
            .status()).isEqualTo(404);
    }

    @Test
    void boardFilesHoldTheVideos() throws IOException {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Demo");
        String id = upload(ada, board);
        String element = place(ada, board, id);

        HttpResponse<byte[]> exported = ada.getBytes("/api/boards/" + board + "/export");

        assertThat(exported.statusCode()).isEqualTo(200);
        Map<String, byte[]> entries = unzip(exported.body());
        assertThat(entries).containsKeys("board.json", "videos/" + id);
        assertThat(entries.get("videos/" + id)).isEqualTo(mp4(20_000));
        assertThat(JsonPath.<List<String>>read(new String(entries.get("board.json")), "$.videos[*].id"))
            .containsExactly(id);

        Browser.Response imported = ada.postBytes("/api/boards/import", exported.body(), "application/zip");
        assertThat(imported.status()).isEqualTo(201);
        String copy = playedFile(imported.read("$.board.id"), element);
        assertThat(copy).isNotEqualTo(id);
        assertThat(fetch(ada, copy).body()).isEqualTo(mp4(20_000));

        // Without uploads the element stays, with a file that cannot be played.
        setLimit(0);
        Browser.Response withoutUploads = ada.postBytes("/api/boards/import", exported.body(), "application/zip");
        assertThat(withoutUploads.status()).isEqualTo(201);
        String missing = playedFile(withoutUploads.read("$.board.id"), element);
        assertThat(ada.getBytes("/api/video-files/" + missing).statusCode()).isEqualTo(404);
        // It can still be moved.
        Socket tab = ada.socket(withoutUploads.read("$.board.id"));
        tab.next("init");
        tab.put(fileVideo(element, missing, 480, 270));
        assertThat(tab.next("elements")).isNotNull();
    }

    @Test
    void aBoardFileWithAVideoAboveTheLimitIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Demo");
        place(ada, board, upload(ada, board, mp4(1024 * 1024 + 1)));
        byte[] file = ada.getBytes("/api/boards/" + board + "/export").body();
        setLimit(1);

        Browser.Response refused = ada.postBytes("/api/boards/import", file, "application/zip");

        assertThat(refused.status()).isEqualTo(413);
        assertThat(refused.code()).isEqualTo("board_file_video_too_large");
    }

    void setLimit(int megabytes) {
        this.jdbc.sql("""
                INSERT INTO instance_settings (key, value) VALUES ('video_upload_mb', ?)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
                """).param(Integer.toString(megabytes)).update();
    }

    /** The video's bytes, following a redirect to the store as a browser does. */
    HttpResponse<byte[]> fetch(Browser browser, String id, String... headers) {
        HttpResponse<byte[]> answer = browser.getBytes("/api/video-files/" + id, headers);
        if (answer.statusCode() != 302) {
            return answer;
        }
        String location = answer.headers().firstValue("Location").orElseThrow();
        assertThat(answer.headers().firstValue("Cache-Control").orElseThrow()).contains("no-store");
        try (HttpClient store = HttpClient.newHttpClient()) {
            HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(location)).GET();
            if (headers.length > 0) {
                request.headers(headers);
            }
            return store.send(request.build(), HttpResponse.BodyHandlers.ofByteArray());
        }
        catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(ex);
        }
    }

    String upload(Browser browser, String board) {
        return upload(browser, board, mp4(20_000));
    }

    String upload(Browser browser, String board, byte[] bytes) {
        Browser.Response uploaded = browser.postBytes("/api/boards/" + board + "/video-files", bytes, "video/mp4");
        assertThat(uploaded.status()).isEqualTo(201);
        return uploaded.read("$.id");
    }

    String place(Browser browser, String board, String file) {
        String element = UUID.randomUUID().toString();
        Socket tab = browser.socket(board);
        tab.next("init");
        tab.put(fileVideo(element, file, 480, 270));
        tab.next("elements");
        tab.close();
        return element;
    }

    String playedFile(String board, String element) {
        return this.jdbc.sql("SELECT data ->> 'video' FROM board_elements WHERE board_id = ?::uuid AND id = ?::uuid")
            .params(board, element)
            .query(String.class)
            .single();
    }

    long storedVideos() {
        return this.jdbc.sql("SELECT count(*) FROM board_videos").query(Long.class).single();
    }

    static Map<String, Object> fileVideo(String id, String file, int w, int h) {
        Map<String, Object> data = new HashMap<>();
        data.put("x", 0);
        data.put("y", 0);
        data.put("w", w);
        data.put("h", h);
        data.put("provider", "file");
        data.put("video", file);
        data.put("hash", null);
        data.put("start", 0);
        data.put("title", "Demo");
        data.put("image", null);
        data.put("together", false);
        return Map.of("id", id, "type", "video", "z", 1, "data", data);
    }

    /** An MP4 file as far as its first bytes go, then a pattern. */
    static byte[] mp4(int size) {
        byte[] bytes = pattern(size);
        byte[] head = { 0, 0, 0, 0x18, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm' };
        System.arraycopy(head, 0, bytes, 0, Math.min(head.length, size));
        return bytes;
    }

    static byte[] webm(int size) {
        byte[] bytes = pattern(size);
        byte[] head = { 0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, (byte) 0x9F, 0x42, (byte) 0x82, (byte) 0x84, 'w', 'e',
                'b', 'm' };
        System.arraycopy(head, 0, bytes, 0, head.length);
        return bytes;
    }

    private static byte[] pattern(int size) {
        byte[] bytes = new byte[size];
        for (int i = 0; i < size; i++) {
            bytes[i] = (byte) (i * 31 + 7);
        }
        return bytes;
    }

    private static Map<String, byte[]> unzip(byte[] file) throws IOException {
        Map<String, byte[]> entries = new HashMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(file))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                zip.transferTo(out);
                entries.put(entry.getName(), out.toByteArray());
            }
        }
        return entries;
    }

    private String shared(Browser owner, String email, String role) {
        String board = createBoard(owner, "Videos");
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
