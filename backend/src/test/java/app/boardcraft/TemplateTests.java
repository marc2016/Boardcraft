package app.boardcraft;

import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.boards.Boards;

import static org.assertj.core.api.Assertions.assertThat;

/** Templates: publishing, the list, using, rating and removing them. */
class TemplateTests extends IntegrationTest {

    private static final byte[] PNG = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n', 1, 2, 3 };

    @Autowired
    Boards boards;

    @Test
    void theOwnerPublishesASnapshotThatEverybodySees() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        UUID note = insertElement(board);
        ada.putBytes("/api/boards/" + board + "/preview", PNG, "image/png");

        Browser.Response published = ada.post("/api/templates",
                Map.of("boardId", board, "name", " Team retrospective ", "description", " Start, stop, keep "));

        assertThat(published.status()).isEqualTo(201);
        String id = published.read("$.id");
        assertThat(published.<String>read("$.name")).isEqualTo("Team retrospective");
        assertThat(published.<String>read("$.description")).isEqualTo("Start, stop, keep");
        assertThat(published.<Boolean>read("$.mine")).isTrue();
        assertThat(published.<String>read("$.sourceBoardId")).isEqualTo(board);
        assertThat(published.<Object>read("$.average")).isNull();
        assertThat(published.<Integer>read("$.ratingCount")).isZero();
        assertThat(ada.get("/api/boards").<List<String>>read("$.boards[*].templateId")).containsExactly(id);

        Browser.Response list = grace.get("/api/templates");
        assertThat(list.<List<String>>read("$[*].id")).containsExactly(id);
        assertThat(list.<String>read("$[0].author.name")).isEqualTo("Name of ada@example.com");
        assertThat(list.<Boolean>read("$[0].mine")).isFalse();
        assertThat(list.<Object>read("$[0].sourceBoardId")).isNull();
        assertThat(list.<Object>read("$[0].previewVersion")).isNotNull();
        HttpResponse<byte[]> preview = grace.getBytes("/api/templates/" + id + "/preview");
        assertThat(preview.statusCode()).isEqualTo(200);
        assertThat(preview.body()).isEqualTo(PNG);
        assertThat(browser().getBytes("/api/templates/" + id + "/preview").statusCode()).isEqualTo(401);

        // The snapshot is no board anybody gets to.
        String snapshot = this.jdbc.sql("SELECT board_id::text FROM templates WHERE id = ?::uuid").param(id)
            .query(String.class).single();
        assertThat(ada.get("/api/boards/" + snapshot).status()).isEqualTo(404);
        assertThat(ada.get("/api/boards/" + snapshot + "/preview").status()).isEqualTo(404);
        assertThat(ada.socketStatus(snapshot, Socket.OWN_ORIGIN)).isNotEqualTo(101);
        assertThat(grace.get("/api/boards").<List<Object>>read("$.boards")).isEmpty();

        // Later work on the board does not change the template.
        insertElement(board);
        Browser.Response started = grace.post("/api/templates/" + id + "/boards", Map.of());
        assertThat(started.status()).isEqualTo(201);
        assertThat(elementsOf(started.read("$.id"))).containsExactly(note);
    }

    @Test
    void onlyTheOwnerPublishesAndOnlyOnce() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = createBoard(ada, "Retro");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        ada.post("/api/boards/" + board + "/members", Map.of("email", "viewer@example.com", "role", "viewer"));

        assertThat(grace.post("/api/templates", Map.of("boardId", board, "name", "T")).status()).isEqualTo(403);
        assertThat(viewer.post("/api/templates", Map.of("boardId", board, "name", "T")).status()).isEqualTo(403);
        assertThat(signedIn("x@example.com").post("/api/templates", Map.of("boardId", board, "name", "T"))
            .status()).isEqualTo(404);
        assertThat(ada.post("/api/templates", Map.of("boardId", board, "name", "")).code())
            .isEqualTo("invalid_name");
        assertThat(ada.post("/api/templates", Map.of("boardId", board, "name", "x".repeat(101))).code())
            .isEqualTo("invalid_name");
        assertThat(ada.post("/api/templates", Map.of("boardId", board, "name", "T", "description", "x".repeat(501)))
            .code()).isEqualTo("invalid_description");
        assertThat(ada.get("/api/templates").<List<Object>>read("$")).isEmpty();

        assertThat(ada.post("/api/templates", Map.of("boardId", board, "name", "T", "description", "x".repeat(500)))
            .status()).isEqualTo(201);
        Browser.Response again = ada.post("/api/templates", Map.of("boardId", board, "name", "T2"));
        assertThat(again.status()).isEqualTo(409);
        assertThat(again.code()).isEqualTo("template_exists");
    }

    @Test
    void theAuthorUpdatesTheSnapshotAndTheDetailsAndRatingsStay() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        UUID first = insertElement(board);
        String id = ada.post("/api/templates", Map.of("boardId", board, "name", "Retro")).read("$.id");
        grace.put("/api/templates/" + id + "/rating", Map.of("stars", 4));
        UUID second = insertElement(board);

        assertThat(grace.put("/api/templates/" + id + "/snapshot", Map.of()).status()).isEqualTo(403);
        Browser.Response updated = ada.put("/api/templates/" + id + "/snapshot", Map.of());

        assertThat(updated.status()).isEqualTo(200);
        assertThat(updated.<Integer>read("$.ratingCount")).isEqualTo(1);
        String started = grace.post("/api/templates/" + id + "/boards", Map.of("name", "Retro March")).read("$.id");
        assertThat(elementsOf(started)).containsExactlyInAnyOrder(first, second);
        assertThat(grace.get("/api/boards/" + started).<String>read("$.name")).isEqualTo("Retro March");

        assertThat(grace.patch("/api/templates/" + id, Map.of("name", "Mine now")).status()).isEqualTo(403);
        Browser.Response changed = ada.patch("/api/templates/" + id, Map.of("name", "Retro 2", "description", "New"));
        assertThat(changed.<String>read("$.name")).isEqualTo("Retro 2");
        assertThat(grace.get("/api/templates").<String>read("$[0].description")).isEqualTo("New");
    }

    @Test
    void aTemplateOutlivesItsBoardAndItsAuthor() {
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        UUID note = insertElement(board);
        String id = ada.post("/api/templates", Map.of("boardId", board, "name", "Retro")).read("$.id");

        ada.delete("/api/boards/" + board);
        this.clock.advance(Boards.TRASH_RETENTION.plus(Duration.ofDays(1)));
        assertThat(this.boards.purge()).isEqualTo(1);

        Browser.Response list = ada.get("/api/templates");
        assertThat(list.<List<String>>read("$[*].id")).containsExactly(id);
        assertThat(list.<Object>read("$[0].sourceBoardId")).isNull();
        assertThat(ada.put("/api/templates/" + id + "/snapshot", Map.of()).code()).isEqualTo("source_gone");
        assertThat(ada.patch("/api/templates/" + id, Map.of("name", "Still mine")).status()).isEqualTo(200);

        assertThat(admin.delete("/api/admin/accounts/" + idOf("ada@example.com")).status()).isEqualTo(204);
        list = admin.get("/api/templates");
        assertThat(list.<List<String>>read("$[*].id")).containsExactly(id);
        assertThat(list.<Object>read("$[0].author")).isNull();
        String started = admin.post("/api/templates/" + id + "/boards", Map.of()).read("$.id");
        assertThat(elementsOf(started)).containsExactly(note);
    }

    @Test
    void ratingsAreOnePerPersonFromOneToFiveStars() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser alan = signedIn("alan@example.com");
        String id = ada.post("/api/templates", Map.of("boardId", createBoard(ada, "Retro"), "name", "Retro"))
            .read("$.id");
        String rating = "/api/templates/" + id + "/rating";

        assertThat(ada.put(rating, Map.of("stars", 5)).code()).isEqualTo("own_template");
        for (Object stars : List.of(0, 6, 3.5)) {
            assertThat(grace.put(rating, Map.of("stars", stars)).code()).isEqualTo("invalid_rating");
        }
        assertThat(grace.put(rating, Map.of()).code()).isEqualTo("invalid_rating");

        assertThat(grace.put(rating, Map.of("stars", 4)).<Integer>read("$.myStars")).isEqualTo(4);
        Browser.Response both = alan.put(rating, Map.of("stars", 5));
        assertThat(both.<Double>read("$.average")).isEqualTo(4.5);
        assertThat(both.<Integer>read("$.ratingCount")).isEqualTo(2);

        Browser.Response changed = grace.put(rating, Map.of("stars", 2));
        assertThat(changed.<Integer>read("$.ratingCount")).isEqualTo(2);
        assertThat(changed.<Double>read("$.average")).isEqualTo(3.5);
        assertThat(ada.get("/api/templates").<Object>read("$[0].myStars")).isNull();

        Browser.Response taken = grace.delete(rating);
        assertThat(taken.<Integer>read("$.ratingCount")).isEqualTo(1);
        assertThat(taken.<Double>read("$.average")).isEqualTo(5.0);
        assertThat(taken.<Object>read("$.myStars")).isNull();
    }

    @Test
    void theAuthorAndAdministratorsRemoveTemplates() {
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String first = ada.post("/api/templates", Map.of("boardId", createBoard(ada, "One"), "name", "One"))
            .read("$.id");
        String second = ada.post("/api/templates", Map.of("boardId", createBoard(ada, "Two"), "name", "Two"))
            .read("$.id");
        grace.put("/api/templates/" + first + "/rating", Map.of("stars", 3));
        String started = grace.post("/api/templates/" + first + "/boards", Map.of()).read("$.id");

        assertThat(grace.delete("/api/templates/" + first).status()).isEqualTo(403);
        assertThat(ada.delete("/api/templates/" + first).status()).isEqualTo(204);
        assertThat(admin.delete("/api/templates/" + second).status()).isEqualTo(204);

        assertThat(grace.get("/api/templates").<List<Object>>read("$")).isEmpty();
        assertThat(this.jdbc.sql("SELECT count(*) FROM template_ratings").query(Integer.class).single()).isZero();
        assertThat(this.jdbc.sql("SELECT count(*) FROM boards WHERE kind = 'template'").query(Integer.class)
            .single()).isZero();
        assertThat(grace.get("/api/boards/" + started).status()).isEqualTo(200);
        Browser.Response gone = grace.post("/api/templates/" + first + "/boards", Map.of());
        assertThat(gone.status()).isEqualTo(404);
        assertThat(gone.code()).isEqualTo("template_gone");
        assertThat(ada.get("/api/boards").<List<Object>>read("$.boards[*].templateId")).containsOnlyNulls();
    }

    private UUID insertElement(String boardId) {
        UUID id = UUID.randomUUID();
        this.jdbc.sql("""
                INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_at)
                VALUES (?::uuid, ?, 'note', 1, '{"text":"Hi"}'::jsonb, 3, false, now())
                """).params(boardId, id).update();
        return id;
    }

    private List<UUID> elementsOf(String boardId) {
        return this.jdbc.sql("SELECT id FROM board_elements WHERE board_id = ?::uuid AND NOT deleted")
            .param(boardId)
            .query(UUID.class)
            .list();
    }
}
