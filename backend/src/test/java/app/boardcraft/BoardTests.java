package app.boardcraft;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.boards.Boards;

import static org.assertj.core.api.Assertions.assertThat;

/** Boards as their members see them: the overview, folders, details and the trash. */
class BoardTests extends IntegrationTest {

    private static final String NO_FOLDER = "{\"folderId\":null}";

    private static final String NO_PARENT = "{\"parentId\":null}";

    @Autowired
    Boards boards;

    @Test
    void whoeverCreatesABoardIsItsOwner() {
        Browser ada = signedIn("ada@example.com");

        Browser.Response created = ada.post("/api/boards", Map.of("name", "  Sprint planning  "));

        assertThat(created.status()).isEqualTo(201);
        assertThat(created.<String>read("$.name")).isEqualTo("Sprint planning");
        assertThat(created.<String>read("$.role")).isEqualTo("owner");
        assertThat(created.<String>read("$.owner.name")).isEqualTo("Name of ada@example.com");
        assertThat(created.<Integer>read("$.memberCount")).isEqualTo(1);
        assertThat(created.<Object>read("$.folderId")).isNull();
        assertThat(created.<String>read("$.lastEditedBy.id")).isEqualTo(idOf("ada@example.com"));
        assertThat(Instant.parse(created.<String>read("$.createdAt"))).isBetween(Instant.now().minusSeconds(60),
                Instant.now().plusSeconds(60));
        assertThat(created.<String>read("$.lastEditedAt")).isEqualTo(created.<String>read("$.createdAt"));

        Browser.Response details = ada.get("/api/boards/" + created.<String>read("$.id"));
        assertThat(details.<List<String>>read("$.members[*].role")).containsExactly("owner");
        assertThat(details.<List<String>>read("$.members[*].email")).containsExactly("ada@example.com");
        assertThat(details.<Object>read("$.lastOpenedBy")).isNull();
    }

    @Test
    void aNameHasOneToAHundredCharacters() {
        Browser ada = signedIn("ada@example.com");

        for (String name : List.of("", "   ", "x".repeat(101))) {
            Browser.Response refused = ada.post("/api/boards", Map.of("name", name));
            assertThat(refused.status()).isEqualTo(400);
            assertThat(refused.code()).isEqualTo("invalid_name");
        }
        assertThat(ada.post("/api/boards", Map.of()).code()).isEqualTo("invalid_name");
        assertThat(ada.get("/api/boards").<List<Object>>read("$.boards")).isEmpty();

        assertThat(ada.post("/api/boards", Map.of("name", "x".repeat(100))).status()).isEqualTo(201);
        String id = createBoard(ada, "Named");
        assertThat(ada.patch("/api/boards/" + id, Map.of("name", " ")).code()).isEqualTo("invalid_name");
        assertThat(ada.post("/api/folders", Map.of("name", "")).code()).isEqualTo("invalid_name");
    }

    @Test
    void theOverviewListsTheBoardsOfThePersonNewestWorkFirst() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String first = createBoard(ada, "First");
        this.clock.advance(Duration.ofMinutes(1));
        String second = createBoard(ada, "Second");
        this.clock.advance(Duration.ofMinutes(1));
        createBoard(grace, "Of Grace");

        assertThat(ada.get("/api/boards").<List<String>>read("$.boards[*].name")).containsExactly("Second", "First");
        assertThat(grace.get("/api/boards").<List<String>>read("$.boards[*].name")).containsExactly("Of Grace");

        // Renaming is work on the board.
        this.clock.advance(Duration.ofMinutes(1));
        assertThat(ada.patch("/api/boards/" + first, Map.of("name", "First, renamed")).status()).isEqualTo(200);
        assertThat(ada.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(first, second);
    }

    @Test
    void aBoardDoesNotExistForAnybodyWhoIsNotAMember() {
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Private");
        String unknown = UUID.randomUUID().toString();

        for (String id : List.of(board, unknown, "not-an-id")) {
            String path = "/api/boards/" + id;
            List<Browser.Response> answers = List.of(admin.get(path), admin.patch(path, Map.of("name", "Mine now")),
                    admin.put(path + "/folder", NO_FOLDER), admin.post(path + "/opened", null), admin.delete(path),
                    admin.post(path + "/restore", null), admin.delete("/api/boards/trash/" + id),
                    admin.post(path + "/members", Map.of("email", "admin@example.com", "role", "editor")),
                    admin.delete(path + "/members/" + idOf("ada@example.com")),
                    admin.post(path + "/invite-links", Map.of("role", "editor")),
                    admin.delete(path + "/invite-links/" + unknown));
            assertThat(answers).allSatisfy((answer) -> {
                assertThat(answer.status()).isEqualTo(404);
                assertThat(answer.code()).isEqualTo("not_found");
            });
        }
        assertThat(admin.get("/api/boards").<List<Object>>read("$.boards")).isEmpty();
        assertThat(ada.get("/api/boards/" + board).<String>read("$.name")).isEqualTo("Private");
    }

    @Test
    void ownerAndEditorsRenameAndViewersDoNot() {
        Browser ada = signedIn("ada@example.com");
        Browser editor = signedIn("editor@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = createBoard(ada, "Roadmap");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "editor@example.com", "role", "editor"));
        ada.post("/api/boards/" + board + "/members", Map.of("email", "viewer@example.com", "role", "viewer"));

        Browser.Response refused = viewer.patch("/api/boards/" + board, Map.of("name", "By the viewer"));
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("forbidden");
        assertThat(ada.get("/api/boards/" + board).<String>read("$.name")).isEqualTo("Roadmap");

        Browser.Response renamed = editor.patch("/api/boards/" + board, Map.of("name", "Roadmap 2027"));
        assertThat(renamed.status()).isEqualTo(200);
        assertThat(renamed.<String>read("$.role")).isEqualTo("editor");
        for (Browser member : List.of(ada, editor, viewer)) {
            assertThat(member.get("/api/boards").<List<String>>read("$.boards[*].name")).containsExactly("Roadmap 2027");
        }
        assertThat(ada.get("/api/boards/" + board).<String>read("$.lastEditedBy.name"))
            .isEqualTo("Name of editor@example.com");
    }

    @Test
    void foldersAreAPersonalFilingSystem() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Shared");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        Browser.Response created = grace.post("/api/folders", Map.of("name", " Clients "));
        assertThat(created.status()).isEqualTo(201);
        assertThat(created.<String>read("$.name")).isEqualTo("Clients");
        String folder = created.read("$.id");

        // Viewers file boards as well; it is their own order.
        Browser.Response filed = grace.put("/api/boards/" + board + "/folder", Map.of("folderId", folder));
        assertThat(filed.status()).isEqualTo(200);
        assertThat(filed.<String>read("$.folderId")).isEqualTo(folder);
        assertThat(grace.get("/api/boards").<List<String>>read("$.folders[*].name")).containsExactly("Clients");
        assertThat(ada.get("/api/boards").<List<Object>>read("$.folders")).isEmpty();
        assertThat(ada.get("/api/boards").<List<Object>>read("$.boards[*].folderId")).containsOnlyNulls();

        // A folder of somebody else is as good as none.
        assertThat(ada.put("/api/boards/" + board + "/folder", Map.of("folderId", folder)).status()).isEqualTo(404);
        assertThat(ada.patch("/api/folders/" + folder, Map.of("name", "Taken over")).status()).isEqualTo(404);
        assertThat(ada.delete("/api/folders/" + folder).status()).isEqualTo(404);
        assertThat(ada.post("/api/boards", Map.of("name", "In a foreign folder", "folderId", folder)).status())
            .isEqualTo(404);

        assertThat(grace.patch("/api/folders/" + folder, Map.of("name", "Customers")).<String>read("$.name"))
            .isEqualTo("Customers");
        Browser.Response inside = grace.post("/api/boards", Map.of("name", "Created inside", "folderId", folder));
        assertThat(inside.<String>read("$.folderId")).isEqualTo(folder);

        // Back to the top level, and in again for the next step.
        assertThat(grace.put("/api/boards/" + board + "/folder", NO_FOLDER).<Object>read("$.folderId")).isNull();
        grace.put("/api/boards/" + board + "/folder", Map.of("folderId", folder));

        assertThat(grace.delete("/api/folders/" + folder).status()).isEqualTo(204);
        Browser.Response overview = grace.get("/api/boards");
        assertThat(overview.<List<Object>>read("$.folders")).isEmpty();
        assertThat(overview.<List<String>>read("$.boards[*].name")).containsExactlyInAnyOrder("Shared",
                "Created inside");
        assertThat(overview.<List<Object>>read("$.boards[*].folderId")).containsOnlyNulls();
    }

    @Test
    void foldersLieInsideFoldersAndGiveWhatTheyHoldOneLevelUpWhenDeleted() {
        Browser grace = signedIn("grace@example.com");
        Browser ada = signedIn("ada@example.com");
        String clients = grace.post("/api/folders", Map.of("name", "Clients")).read("$.id");
        Browser.Response created = grace.post("/api/folders", Map.of("name", "Acme", "parentId", clients));
        assertThat(created.status()).isEqualTo(201);
        assertThat(created.<String>read("$.parentId")).isEqualTo(clients);
        String acme = created.read("$.id");
        String offers = grace.post("/api/folders", Map.of("name", "Offers", "parentId", acme)).read("$.id");
        String board = createBoard(grace, "Offer 1");
        grace.put("/api/boards/" + board + "/folder", Map.of("folderId", offers));
        assertThat(grace.get("/api/boards").<List<String>>read("$.folders[?(@.name == 'Offers')].parentId"))
            .containsExactly(acme);

        // Not into itself, not into a folder inside it, not into somebody else's.
        assertThat(grace.put("/api/folders/" + clients + "/parent", Map.of("parentId", clients)).code())
            .isEqualTo("folder_into_itself");
        assertThat(grace.put("/api/folders/" + clients + "/parent", Map.of("parentId", offers)).code())
            .isEqualTo("folder_into_itself");
        String adas = ada.post("/api/folders", Map.of("name", "Ada's")).read("$.id");
        assertThat(grace.put("/api/folders/" + acme + "/parent", Map.of("parentId", adas)).status()).isEqualTo(404);
        assertThat(grace.post("/api/folders", Map.of("name", "Sneaky", "parentId", adas)).status()).isEqualTo(404);
        assertThat(ada.put("/api/folders/" + acme + "/parent", NO_PARENT).status()).isEqualTo(404);

        // Moved to the top level with what is inside it.
        Browser.Response moved = grace.put("/api/folders/" + acme + "/parent", NO_PARENT);
        assertThat(moved.status()).isEqualTo(200);
        assertThat(moved.<Object>read("$.parentId")).isNull();
        grace.put("/api/folders/" + acme + "/parent", Map.of("parentId", clients));

        // Deleting Acme moves Offers and nothing else into Clients; the board stays in Offers.
        assertThat(grace.delete("/api/folders/" + acme).status()).isEqualTo(204);
        Browser.Response overview = grace.get("/api/boards");
        assertThat(overview.<List<String>>read("$.folders[*].name")).containsExactly("Clients", "Offers");
        assertThat(overview.<List<String>>read("$.folders[?(@.name == 'Offers')].parentId")).containsExactly(clients);
        assertThat(overview.<List<String>>read("$.boards[*].folderId")).containsExactly(offers);
        // Deleting Offers files its board in Clients.
        grace.delete("/api/folders/" + offers);
        assertThat(grace.get("/api/boards").<List<String>>read("$.boards[*].folderId")).containsExactly(clients);

        // At most eight levels.
        String parent = null;
        for (int level = 1; level <= 8; level++) {
            Map<String, Object> body = new java.util.HashMap<>();
            body.put("name", "Level " + level);
            body.put("parentId", parent);
            Browser.Response made = grace.post("/api/folders", body);
            assertThat(made.status()).as("level " + level).isEqualTo(201);
            parent = made.read("$.id");
        }
        assertThat(grace.post("/api/folders", Map.of("name", "Level 9", "parentId", parent)).code())
            .isEqualTo("folders_too_deep");
        assertThat(grace.put("/api/folders/" + clients + "/parent", Map.of("parentId", parent)).code())
            .isEqualTo("folders_too_deep");
    }

    @Test
    void openingABoardIsRecordedAndLookingAtItsDetailsIsNot() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Workshop");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        assertThat(grace.get("/api/boards/" + board).<Object>read("$.lastOpenedAt")).isNull();
        assertThat(grace.get("/api/boards").<List<Object>>read("$.boards[*].lastOpenedByMeAt")).containsOnlyNulls();

        assertThat(ada.post("/api/boards/" + board + "/opened", null).status()).isEqualTo(204);
        this.clock.advance(Duration.ofMinutes(5));
        assertThat(grace.post("/api/boards/" + board + "/opened", null).status()).isEqualTo(204);

        Browser.Response details = ada.get("/api/boards/" + board);
        assertThat(details.<String>read("$.lastOpenedBy.name")).isEqualTo("Name of grace@example.com");
        Instant byAnyone = Instant.parse(details.<String>read("$.lastOpenedAt"));
        Instant byAda = Instant.parse(details.<String>read("$.lastOpenedByMeAt"));
        assertThat(Duration.between(byAda, byAnyone)).isBetween(Duration.ofMinutes(4), Duration.ofMinutes(6));
        // Work on the board is something else than having it open.
        assertThat(details.<String>read("$.lastEditedBy.name")).isEqualTo("Name of ada@example.com");
        assertThat(details.<String>read("$.lastEditedAt")).isEqualTo(details.<String>read("$.createdAt"));
    }

    @Test
    void aDeletedBoardWaitsInTheTrashOfItsOwner() {
        Browser ada = signedIn("ada@example.com");
        Browser editor = signedIn("editor@example.com");
        String board = createBoard(ada, "Retrospective");
        createBoard(editor, "Of the editor");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "editor@example.com", "role", "editor"));
        String link = ada.post("/api/boards/" + board + "/invite-links", Map.of("role", "viewer")).read("$.url");

        assertThat(editor.delete("/api/boards/" + board).status()).isEqualTo(403);
        assertThat(ada.delete("/api/boards/" + board).status()).isEqualTo(204);

        assertThat(ada.get("/api/boards").<List<Object>>read("$.boards")).isEmpty();
        assertThat(editor.get("/api/boards").<List<String>>read("$.boards[*].name")).containsExactly("Of the editor");
        for (Browser member : List.of(ada, editor)) {
            assertThat(member.get("/api/boards/" + board).status()).isEqualTo(404);
            assertThat(member.patch("/api/boards/" + board, Map.of("name", "Still here?")).status()).isEqualTo(404);
            assertThat(member.post("/api/boards/" + board + "/opened", null).status()).isEqualTo(404);
        }
        Browser.Response trash = ada.get("/api/boards/trash");
        assertThat(trash.<List<String>>read("$[*].name")).containsExactly("Retrospective");
        Instant deletedAt = Instant.parse(trash.<String>read("$[0].deletedAt"));
        assertThat(Instant.parse(trash.<String>read("$[0].purgeAt"))).isEqualTo(deletedAt.plus(Duration.ofDays(30)));
        // The trash is the owner's.
        assertThat(editor.get("/api/boards/trash").<List<Object>>read("$")).isEmpty();
        assertThat(editor.post("/api/boards/" + board + "/restore", null).status()).isEqualTo(404);
        assertThat(editor.delete("/api/boards/trash/" + board).status()).isEqualTo(404);

        Browser.Response restored = ada.post("/api/boards/" + board + "/restore", null);
        assertThat(restored.status()).isEqualTo(200);
        assertThat(restored.<String>read("$.name")).isEqualTo("Retrospective");
        assertThat(ada.get("/api/boards/trash").<List<Object>>read("$")).isEmpty();
        Browser.Response details = editor.get("/api/boards/" + board);
        assertThat(details.<String>read("$.role")).isEqualTo("editor");
        assertThat(details.<Integer>read("$.memberCount")).isEqualTo(2);
        assertThat(ada.get("/api/boards/" + board).<List<String>>read("$.inviteLinks[*].url")).containsExactly(link);
        // What is not in the trash cannot be restored or deleted for good.
        assertThat(ada.post("/api/boards/" + board + "/restore", null).status()).isEqualTo(404);
        assertThat(ada.delete("/api/boards/trash/" + board).status()).isEqualTo(404);
    }

    @Test
    void deletingForGoodCannotBeUndone() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Gone");
        ada.delete("/api/boards/" + board);

        assertThat(ada.delete("/api/boards/trash/" + board).status()).isEqualTo(204);

        assertThat(ada.get("/api/boards/trash").<List<Object>>read("$")).isEmpty();
        assertThat(ada.post("/api/boards/" + board + "/restore", null).status()).isEqualTo(404);
        assertThat(this.jdbc.sql("SELECT count(*) FROM boards").query(Integer.class).single()).isZero();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_members").query(Integer.class).single()).isZero();
    }

    @Test
    void theTrashIsEmptiedAfterThirtyDays() {
        Browser ada = signedIn("ada@example.com");
        String kept = createBoard(ada, "Kept");
        String deletedEarly = createBoard(ada, "Deleted early");
        String deletedLate = createBoard(ada, "Deleted late");
        ada.delete("/api/boards/" + deletedEarly);
        this.clock.advance(Duration.ofDays(29));
        ada.delete("/api/boards/" + deletedLate);

        assertThat(this.boards.purge()).isZero();
        assertThat(ada.get("/api/boards/trash").<List<String>>read("$[*].name")).containsExactly("Deleted late",
                "Deleted early");

        this.clock.advance(Duration.ofDays(1).plusMinutes(1));
        assertThat(this.boards.purge()).isEqualTo(1);

        assertThat(ada.get("/api/boards/trash").<List<String>>read("$[*].id")).containsExactly(deletedLate);
        assertThat(ada.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(kept);
    }

    @Test
    void ownerAndEditorsDuplicateABoardIntoABoardOfTheirOwn() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String original = createBoard(ada, "Sprint planning");
        ada.post("/api/boards/" + original + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        ada.post("/api/boards/" + original + "/members", Map.of("email", "viewer@example.com", "role", "viewer"));
        ada.post("/api/boards/" + original + "/invite-links", Map.of("role", "viewer"));
        ada.patch("/api/boards/" + original, Map.of("background", "plain"));
        UUID note = UUID.randomUUID();
        insertElement(original, note, false);
        insertElement(original, UUID.randomUUID(), true);
        this.jdbc.sql("""
                INSERT INTO element_reactions (board_id, element_id, emoji, account_id, created_at)
                VALUES (?::uuid, ?, 'heart', ?::uuid, now())
                """).params(original, note, idOf("ada@example.com")).update();
        String folder = grace.post("/api/folders", Map.of("name", "Clients")).read("$.id");
        grace.put("/api/boards/" + original + "/folder", Map.of("folderId", folder));

        Browser.Response copy = grace.post("/api/boards/" + original + "/duplicate", Map.of());

        assertThat(copy.status()).isEqualTo(201);
        String copyId = copy.read("$.id");
        assertThat(copy.<String>read("$.name")).isEqualTo("Copy of Sprint planning");
        assertThat(copy.<String>read("$.role")).isEqualTo("owner");
        assertThat(copy.<Integer>read("$.memberCount")).isEqualTo(1);
        assertThat(copy.<String>read("$.folderId")).isEqualTo(folder);
        assertThat(copy.<String>read("$.background")).isEqualTo("plain");
        // Only the live element is copied, without its reactions; nobody else sees the copy.
        assertThat(this.jdbc.sql("SELECT id FROM board_elements WHERE board_id = ?::uuid").param(copyId)
            .query(UUID.class).list()).containsExactly(note);
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_reactions WHERE board_id = ?::uuid").param(copyId)
            .query(Integer.class).single()).isZero();
        assertThat(grace.get("/api/boards/" + copyId).<List<Object>>read("$.inviteLinks")).isEmpty();
        assertThat(ada.get("/api/boards/" + copyId).status()).isEqualTo(404);
        assertThat(ada.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(original);

        // The copy is independent of the original.
        this.jdbc.sql("DELETE FROM board_elements WHERE board_id = ?::uuid").param(copyId).update();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements WHERE board_id = ?::uuid AND NOT deleted")
            .param(original).query(Integer.class).single()).isEqualTo(1);

        assertThat(viewer.post("/api/boards/" + original + "/duplicate", Map.of()).status()).isEqualTo(403);
        assertThat(signedIn("stranger@example.com").post("/api/boards/" + original + "/duplicate", Map.of())
            .status()).isEqualTo(404);
        assertThat(ada.post("/api/boards/" + original + "/duplicate", Map.of()).status()).isEqualTo(201);
    }

    @Test
    void theNameOfACopyIsShortenedToAHundredCharacters() {
        Browser ada = signedIn("ada@example.com");
        String original = createBoard(ada, "x".repeat(100));

        String name = ada.post("/api/boards/" + original + "/duplicate", Map.of()).read("$.name");

        assertThat(name).startsWith("Copy of ").hasSize(100);
    }

    private void insertElement(String boardId, UUID id, boolean deleted) {
        this.jdbc.sql("""
                INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_at)
                VALUES (?::uuid, ?, 'note', 1, '{"text":"Hi"}'::jsonb, 7, ?, now())
                """).params(boardId, id, deleted).update();
    }
}
