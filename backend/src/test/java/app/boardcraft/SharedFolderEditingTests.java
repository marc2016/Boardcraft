package app.boardcraft;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Editors of a shared folder organise what lies in it (#194). */
class SharedFolderEditingTests extends IntegrationTest {

    private static Browser.Response folder(Browser browser, String name, String parentId) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("parentId", parentId);
        return browser.post("/api/folders", body);
    }

    private static Browser.Response board(Browser browser, String name, String folderId) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("folderId", folderId);
        return browser.post("/api/boards", body);
    }

    private static Browser.Response file(Browser browser, String board, String folderId) {
        Map<String, Object> body = new HashMap<>();
        body.put("folderId", folderId);
        return browser.put("/api/boards/" + board + "/folder", body);
    }

    private static Browser.Response move(Browser browser, String folder, String parentId) {
        Map<String, Object> body = new HashMap<>();
        body.put("parentId", parentId);
        return browser.put("/api/folders/" + folder + "/parent", body);
    }

    @Test
    void editorsCreateBoardsAndFoldersThatBelongToTheOwner() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser alan = signedIn("alan@example.com");
        String clients = folder(ada, "Clients", null).read("$.id");
        ada.post("/api/folders/" + clients + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        ada.post("/api/folders/" + clients + "/members", Map.of("email", "alan@example.com", "role", "viewer"));

        Browser.Response overview = grace.get("/api/boards");
        assertThat(overview.<List<String>>read("$.folders[?(@.name == 'Clients')].role")).containsExactly("editor");
        assertThat(alan.get("/api/boards").<List<String>>read("$.folders[?(@.name == 'Clients')].role"))
            .containsExactly("viewer");

        Browser.Response acme = folder(grace, "Acme", clients);
        assertThat(acme.status()).isEqualTo(201);
        String acmeId = acme.read("$.id");
        Browser.Response kickoff = board(grace, "Kickoff", acmeId);
        assertThat(kickoff.status()).isEqualTo(201);
        assertThat(kickoff.<String>read("$.role")).isEqualTo("editor");
        assertThat(kickoff.<String>read("$.viaFolder")).isEqualTo(clients);
        String kickoffId = kickoff.read("$.id");

        // Ada owns both, and Alan sees them through the folder.
        Browser.Response adas = ada.get("/api/boards");
        assertThat(adas.<List<String>>read("$.folders[?(@.name == 'Acme')].parentId")).containsExactly(clients);
        assertThat(adas.<List<String>>read("$.boards[?(@.name == 'Kickoff')].role")).containsExactly("owner");
        assertThat(adas.<List<String>>read("$.boards[?(@.name == 'Kickoff')].folderId")).containsExactly(acmeId);
        assertThat(alan.get("/api/boards/" + kickoffId).<String>read("$.role")).isEqualTo("viewer");

        // Viewers organise nothing; outsiders learn nothing.
        assertThat(folder(alan, "Mine", clients).status()).isEqualTo(403);
        assertThat(board(alan, "Mine", clients).status()).isEqualTo(403);
        Browser hedy = signedIn("hedy@example.com");
        assertThat(board(hedy, "Mine", clients).status()).isEqualTo(404);
    }

    @Test
    void editorsRenameAndMoveWhatLiesInsideButNotTheSharedFolder() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String clients = folder(ada, "Clients", null).read("$.id");
        String acme = folder(ada, "Acme", clients).read("$.id");
        String globex = folder(ada, "Globex", clients).read("$.id");
        String roadmap = board(ada, "Roadmap", acme).read("$.id");
        String outside = folder(ada, "Outside", null).read("$.id");
        ada.post("/api/folders/" + clients + "/members", Map.of("email", "grace@example.com", "role", "editor"));

        assertThat(grace.patch("/api/folders/" + acme, Map.of("name", "Acme Inc")).status()).isEqualTo(200);
        assertThat(grace.patch("/api/folders/" + clients, Map.of("name", "Mine")).status()).isEqualTo(403);
        assertThat(move(grace, acme, globex).status()).isEqualTo(200);
        assertThat(move(grace, acme, null).status()).isEqualTo(403);
        assertThat(move(grace, acme, outside).status()).isEqualTo(404);
        assertThat(move(grace, clients, globex).status()).isEqualTo(403);

        assertThat(file(grace, roadmap, clients).status()).isEqualTo(200);
        assertThat(file(grace, roadmap, null).status()).isEqualTo(409);
        assertThat(file(grace, roadmap, outside).status()).isEqualTo(404);
        Browser.Response adas = ada.get("/api/boards");
        assertThat(adas.<List<String>>read("$.boards[?(@.name == 'Roadmap')].folderId")).containsExactly(clients);
        assertThat(adas.<List<String>>read("$.folders[?(@.name == 'Acme Inc')].parentId")).containsExactly(globex);

        // A board of Grace's own does not go into Ada's folder.
        String own = board(grace, "Own", null).read("$.id");
        assertThat(file(grace, own, clients).status()).isEqualTo(404);
    }
}
