package app.boardcraft;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Boards exported as files and imported again. */
class BoardFileTests extends IntegrationTest {

    private static final String NOTE = """
            {"x": 10, "y": 20, "w": 160, "h": 160, "color": "pink", "text": "Keep me"}""";

    @Test
    void aBoardIsExportedWithItsImagesAndImportedAsANewBoard() throws IOException {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Design review");
        ada.patch("/api/boards/" + board, Map.of("background", "plain"));
        byte[] png = Images.png(8, 6);
        String image = ada.postBytes("/api/boards/" + board + "/images", png, "image/png").read("$.id");
        UUID note = insert(board, "note", 1, NOTE);
        UUID picture = insert(board, "image", 2, """
                {"x": 0, "y": 0, "w": 80, "h": 60, "image": "%s", "name": "dot.png"}""".formatted(image));
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        HttpResponse<byte[]> exported = grace.getBytes("/api/boards/" + board + "/export");

        assertThat(exported.statusCode()).isEqualTo(200);
        assertThat(exported.headers().firstValue("Content-Disposition").orElseThrow())
            .contains("attachment", "Design review.boardcraft");
        Map<String, byte[]> entries = unzip(exported.body());
        assertThat(entries).containsOnlyKeys("board.json", "images/" + image);
        assertThat(entries.get("images/" + image)).isEqualTo(png);
        String json = new String(entries.get("board.json"), StandardCharsets.UTF_8);
        assertThat(JsonPath.<String>read(json, "$.format")).isEqualTo("boardcraft-board");
        assertThat(JsonPath.<Integer>read(json, "$.version")).isEqualTo(1);
        assertThat(JsonPath.<List<String>>read(json, "$.elements[*].type")).containsExactly("note", "image");

        Browser.Response imported = grace.postBytes("/api/boards/import", exported.body(), "application/zip");

        assertThat(imported.status()).isEqualTo(201);
        assertThat(imported.<Integer>read("$.skipped")).isZero();
        assertThat(imported.<String>read("$.board.name")).isEqualTo("Design review");
        assertThat(imported.<String>read("$.board.role")).isEqualTo("owner");
        assertThat(imported.<String>read("$.board.background")).isEqualTo("plain");
        String copy = imported.read("$.board.id");
        assertThat(copy).isNotEqualTo(board);
        List<Map<String, Object>> rows = this.jdbc
            .sql("SELECT id::text, type, data::text FROM board_elements WHERE board_id = ?::uuid ORDER BY z")
            .param(copy)
            .query((rs, row) -> Map.<String, Object>of("id", rs.getString(1), "type", rs.getString(2), "data",
                    rs.getString(3)))
            .list();
        assertThat(rows).extracting((row) -> row.get("id")).containsExactly(note.toString(), picture.toString());
        String newImage = JsonPath.read((String) rows.get(1).get("data"), "$.image");
        assertThat(newImage).isNotEqualTo(image);
        assertThat(grace.getBytes("/api/images/" + newImage).body()).isEqualTo(png);
        assertThat(ada.get("/api/boards/" + copy).status()).isEqualTo(404);
    }

    @Test
    void unknownTypesAreSkippedAndBrokenFilesRefused() throws IOException {
        Browser ada = signedIn("ada@example.com");
        String later = """
                {"format": "boardcraft-board", "version": 1, "name": "Later", "background": "grid",
                 "elements": [
                   {"id": "%s", "type": "note", "z": 1, "data": %s},
                   {"id": "%s", "type": "sparkle", "z": 2, "data": {}}
                 ]}""".formatted(UUID.randomUUID(), NOTE, UUID.randomUUID());

        Browser.Response imported = ada.postBytes("/api/boards/import", zip(later), "application/zip");

        assertThat(imported.status()).isEqualTo(201);
        assertThat(imported.<Integer>read("$.skipped")).isEqualTo(1);
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements WHERE board_id = ?::uuid")
            .param(imported.<String>read("$.board.id"))
            .query(Integer.class)
            .single()).isEqualTo(1);

        Map<String, byte[]> refused = new HashMap<>();
        refused.put("invalid_board_file", "not a zip".getBytes());
        refused.put("invalid_board_file ", zip("""
                {"format": "boardcraft-board", "version": 1, "name": "Bad",
                 "elements": [{"id": "%s", "type": "note", "z": 1, "data": {"text": 5}}]}"""
            .formatted(UUID.randomUUID())));
        refused.put("board_file_too_new", zip("""
                {"format": "boardcraft-board", "version": 2, "name": "Future", "elements": []}"""));
        refused.put("miro_backup_file", miroBackup());
        int before = ada.get("/api/boards").<List<Object>>read("$.boards").size();
        for (Map.Entry<String, byte[]> file : refused.entrySet()) {
            Browser.Response answer = ada.postBytes("/api/boards/import", file.getValue(), "application/zip");
            assertThat(answer.status()).isEqualTo(400);
            assertThat(answer.code()).isEqualTo(file.getKey().strip());
        }
        assertThat(ada.get("/api/boards").<List<Object>>read("$.boards")).hasSize(before);
    }

    @Test
    void onlyMembersExport() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Private");

        assertThat(grace.getBytes("/api/boards/" + board + "/export").statusCode()).isEqualTo(404);
    }

    private UUID insert(String boardId, String type, double z, String data) {
        UUID id = UUID.randomUUID();
        this.jdbc.sql("""
                INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_at)
                VALUES (?::uuid, ?, ?, ?, ?::jsonb, 1, false, now())
                """).params(boardId, id, type, z, data).update();
        return id;
    }

    private static byte[] zip(String boardJson) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            zip.putNextEntry(new ZipEntry("board.json"));
            zip.write(boardJson.getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
        }
        return out.toByteArray();
    }

    /** Shaped like a Miro backup (.rtb): a ZIP whose encrypted board is canvas.json. */
    private static byte[] miroBackup() throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            zip.putNextEntry(new ZipEntry("canvas.json"));
            zip.write(new byte[] { 0x13, 0x7f, 0x00, 0x42 });
            zip.closeEntry();
            zip.putNextEntry(new ZipEntry("resources/picture.svg"));
            zip.write("<svg/>".getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
        }
        return out.toByteArray();
    }

    private static Map<String, byte[]> unzip(byte[] file) throws IOException {
        Map<String, byte[]> entries = new HashMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(file))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                entries.put(entry.getName(), zip.readAllBytes());
            }
        }
        return entries;
    }
}
