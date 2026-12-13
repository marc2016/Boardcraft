package app.boardcraft;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The overview a page at a time: views, search and counts on the server (#26). */
class BoardPagingTests extends IntegrationTest {

    /** Creates boards "Board 1" to "Board n", the last one worked on last. */
    private List<String> boards(Browser browser, int n) {
        List<String> ids = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            this.clock.advance(Duration.ofSeconds(1));
            ids.add(createBoard(browser, "Board " + i));
        }
        return ids;
    }

    @Test
    void aViewIsAnsweredAPageAtATimeNewestWorkFirst() {
        Browser ada = signedIn("ada@example.com");
        boards(ada, 60);

        Browser.Response first = ada.get("/api/boards?view=all");
        assertThat(first.status()).isEqualTo(200);
        assertThat(first.<Integer>read("$.total")).isEqualTo(60);
        List<String> names = first.read("$.boards[*].name");
        assertThat(names).hasSize(48);
        assertThat(names.getFirst()).isEqualTo("Board 60");

        Browser.Response rest = ada.get("/api/boards?view=all&offset=48&limit=48");
        assertThat(rest.<List<String>>read("$.boards[*].name")).hasSize(12).endsWith("Board 1");
        assertThat(ada.get("/api/boards?view=all&limit=1000").<List<Object>>read("$.boards")).hasSize(60);
    }

    @Test
    void searchingAllBoardsLooksIntoFoldersAndIgnoresCase() {
        Browser ada = signedIn("ada@example.com");
        List<String> ids = boards(ada, 3);
        String folder = ada.post("/api/folders", Map.of("name", "Clients")).read("$.id");
        ada.put("/api/boards/" + ids.get(0) + "/folder", "{\"folderId\":\"" + folder + "\"}");

        assertThat(ada.get("/api/boards?view=all").<List<String>>read("$.boards[*].name"))
            .containsExactly("Board 3", "Board 2");
        assertThat(ada.get("/api/boards?view=all&query=BOARD%201").<List<String>>read("$.boards[*].name"))
            .containsExactly("Board 1");
        assertThat(ada.get("/api/boards?view=folder&folder=" + folder).<List<String>>read("$.boards[*].name"))
            .containsExactly("Board 1");
        assertThat(ada.get("/api/boards?view=folder&folder=" + folder + "&query=2").<Integer>read("$.total"))
            .isZero();
        // Wildcards of SQL are plain characters.
        assertThat(ada.get("/api/boards?view=all&query=%25").<Integer>read("$.total")).isZero();
    }

    @Test
    void sharedAndRecentAreViewsOnTheServerToo() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        List<String> own = boards(ada, 14);
        String hers = createBoard(grace, "Of Grace");
        grace.post("/api/boards/" + hers + "/members", Map.of("email", "ada@example.com", "role", "viewer"));

        assertThat(ada.get("/api/boards?view=shared").<List<String>>read("$.boards[*].name"))
            .containsExactly("Of Grace");
        for (String id : own) {
            this.clock.advance(Duration.ofSeconds(1));
            ada.post("/api/boards/" + id + "/opened", null);
        }
        Browser.Response recent = ada.get("/api/boards?view=recent");
        assertThat(recent.<Integer>read("$.total")).isEqualTo(12);
        assertThat(recent.<List<String>>read("$.boards[*].name")).hasSize(12).startsWith("Board 14");
        assertThat(ada.get("/api/boards?view=recent&offset=6&limit=48").<List<Object>>read("$.boards")).hasSize(6);
    }

    @Test
    void unknownViewsAreRefused() {
        Browser ada = signedIn("ada@example.com");

        for (String query : List.of("view=nonsense", "view=folder", "view=all&folder=" + java.util.UUID.randomUUID())) {
            Browser.Response refused = ada.get("/api/boards?" + query);
            assertThat(refused.status()).isEqualTo(400);
            assertThat(refused.code()).isEqualTo("invalid_view");
        }
    }

    @Test
    void theFolderListCountsBoardsAndTheTrashDoesNotCount() {
        Browser ada = signedIn("ada@example.com");
        List<String> ids = boards(ada, 4);
        String folder = ada.post("/api/folders", Map.of("name", "Clients")).read("$.id");
        ada.post("/api/folders", Map.of("name", "Empty"));
        for (String id : ids.subList(0, 3)) {
            ada.put("/api/boards/" + id + "/folder", "{\"folderId\":\"" + folder + "\"}");
        }
        ada.delete("/api/boards/" + ids.get(0));

        Browser.Response folders = ada.get("/api/folders");
        assertThat(folders.status()).isEqualTo(200);
        assertThat(folders.<Integer>read("$.boards")).isEqualTo(3);
        assertThat(folders.<List<String>>read("$.folders[*].name")).containsExactlyInAnyOrder("Clients", "Empty");
        assertThat(folders.<List<Integer>>read("$.folders[?(@.name == 'Clients')].boards")).containsExactly(2);
        assertThat(folders.<List<Integer>>read("$.folders[?(@.name == 'Empty')].boards")).containsExactly(0);
        assertThat(ada.get("/api/boards?view=all").<Integer>read("$.total")).isEqualTo(1);
    }

}
