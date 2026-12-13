package app.boardcraft;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Folders that their owner shares, and the board memberships that follow from them. */
class FolderSharingTests extends IntegrationTest {

    private static String folder(Browser browser, String name, String parentId) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("parentId", parentId);
        return browser.post("/api/folders", body).read("$.id");
    }

    private static String board(Browser browser, String name, String folderId) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("folderId", folderId);
        return browser.post("/api/boards", body).read("$.id");
    }

    private static Browser.Response share(Browser owner, String folder, String email, String role) {
        return owner.post("/api/folders/" + folder + "/members", Map.of("email", email, "role", role));
    }

    private static Browser.Response file(Browser browser, String board, String folderId) {
        Map<String, Object> body = new HashMap<>();
        body.put("folderId", folderId);
        return browser.put("/api/boards/" + board + "/folder", body);
    }

    private static String roleOn(Browser browser, String board) {
        Browser.Response details = browser.get("/api/boards/" + board);
        return details.status() == 200 ? details.read("$.role") : null;
    }

    @Test
    void sharingAFolderSharesTheBoardsInItAtAnyDepth() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String clients = folder(ada, "Clients", null);
        String acme = folder(ada, "Acme", clients);
        String roadmap = board(ada, "Roadmap", clients);
        String offer = board(ada, "Offer", acme);
        String outside = board(ada, "Outside", null);

        Browser.Response added = share(ada, clients, "grace@example.com", "viewer");

        assertThat(added.status()).isEqualTo(201);
        assertThat(added.<String>read("$.role")).isEqualTo("viewer");
        assertThat(roleOn(grace, roadmap)).isEqualTo("viewer");
        assertThat(roleOn(grace, offer)).isEqualTo("viewer");
        assertThat(roleOn(grace, outside)).isNull();
        Browser.Response overview = grace.get("/api/boards");
        assertThat(overview.<List<String>>read("$.boards[*].name")).containsExactlyInAnyOrder("Roadmap", "Offer");
        assertThat(overview.<List<String>>read("$.boards[?(@.name == 'Offer')].folderId")).containsExactly(acme);
        assertThat(overview.<List<String>>read("$.boards[*].viaFolder")).containsOnly(clients);
        assertThat(overview.<List<String>>read("$.folders[*].name")).containsExactly("Acme", "Clients");
        assertThat(overview.<List<Object>>read("$.folders[?(@.name == 'Clients')].parentId")).containsOnlyNulls();
        assertThat(overview.<List<String>>read("$.folders[?(@.name == 'Acme')].parentId")).containsExactly(clients);
        assertThat(overview.<List<String>>read("$.folders[*].owner.name")).containsOnly("Name of ada@example.com");
        assertThat(ada.get("/api/boards").<List<Integer>>read("$.folders[?(@.name == 'Clients')].sharedWith"))
            .containsExactly(1);
        Browser.Response members = ada.get("/api/boards/" + roadmap);
        assertThat(members.<List<String>>read("$.members[*].viaFolder.name")).containsExactly("Clients");

        // Boards filed in and out follow, and so does a folder moved out of the shared one.
        String budget = board(ada, "Budget", null);
        file(ada, budget, acme);
        assertThat(roleOn(grace, budget)).isEqualTo("viewer");
        file(ada, roadmap, null);
        assertThat(roleOn(grace, roadmap)).isNull();
        ada.put("/api/folders/" + acme + "/parent", Map.of());
        assertThat(roleOn(grace, offer)).isNull();
        assertThat(grace.get("/api/boards").<List<String>>read("$.folders[*].name")).containsExactly("Clients");
    }

    @Test
    void theHighestRoleWinsAndDirectMembershipComesFirst() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String clients = folder(ada, "Clients", null);
        String acme = folder(ada, "Acme", clients);
        String roadmap = board(ada, "Roadmap", clients);
        String offer = board(ada, "Offer", acme);
        String direct = board(ada, "Direct", clients);
        ada.post("/api/boards/" + direct + "/members", Map.of("email", "grace@example.com", "role", "editor"));

        share(ada, clients, "grace@example.com", "viewer");
        share(ada, acme, "grace@example.com", "editor");

        assertThat(roleOn(grace, roadmap)).isEqualTo("viewer");
        assertThat(roleOn(grace, offer)).isEqualTo("editor");
        assertThat(roleOn(grace, direct)).isEqualTo("editor");
        assertThat(ada.get("/api/boards/" + direct).<List<Object>>read("$.members[*].viaFolder")).containsOnlyNulls();

        // Adding directly turns a membership through a folder into one of its own.
        Browser.Response added = ada.post("/api/boards/" + roadmap + "/members",
                Map.of("email", "grace@example.com", "role", "editor"));
        assertThat(added.status()).isEqualTo(201);
        ada.delete("/api/folders/" + clients + "/members/" + idOf("grace@example.com"));
        assertThat(roleOn(grace, roadmap)).isEqualTo("editor");
        assertThat(roleOn(grace, direct)).isEqualTo("editor");
        assertThat(roleOn(grace, offer)).isEqualTo("editor");
    }

    @Test
    void membershipsThroughAFolderAreChangedOnTheFolder() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String clients = folder(ada, "Clients", null);
        String roadmap = board(ada, "Roadmap", clients);
        String own = folder(grace, "Mine", null);
        share(ada, clients, "grace@example.com", "editor");
        String graceId = idOf("grace@example.com");

        assertThat(ada.delete("/api/boards/" + roadmap + "/members/" + graceId).code()).isEqualTo("managed_by_folder");
        assertThat(ada.patch("/api/boards/" + roadmap + "/members/" + graceId, Map.of("role", "viewer")).code())
            .isEqualTo("managed_by_folder");
        assertThat(grace.delete("/api/boards/" + roadmap + "/members/" + graceId).code())
            .isEqualTo("managed_by_folder");
        assertThat(file(grace, roadmap, own).code()).isEqualTo("managed_by_folder");
        // The shared folder itself stays the owner's to rename and delete.
        assertThat(grace.patch("/api/folders/" + clients, Map.of("name", "Taken")).status()).isEqualTo(403);
        assertThat(grace.delete("/api/folders/" + clients).status()).isEqualTo(404);
        assertThat(share(grace, clients, "ada@example.com", "viewer").status()).isEqualTo(403);
        assertThat(grace.get("/api/folders/" + clients + "/members").<List<String>>read("$[*].role"))
            .containsExactly("owner", "editor");
        assertThat(grace.get("/api/folders/" + clients + "/members").<List<Object>>read("$[*].email"))
            .containsOnlyNulls();

        // A change of role on the folder reaches the board; leaving the folder ends it.
        ada.patch("/api/folders/" + clients + "/members/" + graceId, Map.of("role", "viewer"));
        assertThat(roleOn(grace, roadmap)).isEqualTo("viewer");
        assertThat(grace.delete("/api/folders/" + clients + "/members/" + graceId).status()).isEqualTo(204);
        assertThat(roleOn(grace, roadmap)).isNull();
        assertThat(grace.get("/api/boards").<List<String>>read("$.folders[*].name")).containsExactly("Mine");
        assertThat(grace.get("/api/folders/" + clients + "/members").status()).isEqualTo(404);
    }

    @Test
    void onlyBoardsTheFolderOwnerOwnsAreShared() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser hopper = signedIn("hopper@example.com");
        String clients = folder(ada, "Clients", null);
        String hoppers = board(hopper, "Hopper's board", null);
        hopper.post("/api/boards/" + hoppers + "/members", Map.of("email", "ada@example.com", "role", "editor"));
        file(ada, hoppers, clients);

        share(ada, clients, "grace@example.com", "editor");

        assertThat(roleOn(grace, hoppers)).isNull();
    }

    @Test
    void deletingASharedFolderEndsTheShareAndAnOwnerThroughItBecomesDirect() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser hopper = signedIn("hopper@example.com");
        String clients = folder(ada, "Clients", null);
        String acme = folder(ada, "Acme", clients);
        String offer = board(ada, "Offer", acme);
        String roadmap = board(ada, "Roadmap", clients);
        share(ada, acme, "grace@example.com", "editor");
        share(ada, clients, "hopper@example.com", "viewer");

        // Deleting the inner folder moves the board up, where the outer share still holds.
        ada.delete("/api/folders/" + acme);
        assertThat(roleOn(grace, offer)).isNull();
        assertThat(roleOn(hopper, offer)).isEqualTo("viewer");
        assertThat(hopper.get("/api/boards").<List<String>>read("$.boards[?(@.name == 'Offer')].folderId"))
            .containsExactly(clients);

        // A member through the folder who is made an owner too becomes a direct member; Ada stays owner,
        // so her folder still shares the board.
        share(ada, clients, "grace@example.com", "editor");
        Browser.Response made = ada.put("/api/boards/" + roadmap + "/owner",
                Map.of("accountId", idOf("grace@example.com")));
        assertThat(made.status()).isEqualTo(200);
        assertThat(roleOn(grace, roadmap)).isEqualTo("owner");
        assertThat(roleOn(hopper, roadmap)).isEqualTo("viewer");
        assertThat(grace.get("/api/boards").<List<Object>>read("$.boards[?(@.name == 'Roadmap')].folderId"))
            .containsOnlyNulls();
        assertThat(roleOn(ada, roadmap)).isEqualTo("owner");

        // When Ada leaves, the board is no longer in her folder.
        assertThat(ada.delete("/api/boards/" + roadmap + "/members/" + idOf("ada@example.com")).status())
            .isEqualTo(204);
        assertThat(roleOn(hopper, roadmap)).isNull();

        ada.delete("/api/folders/" + clients);
        assertThat(roleOn(hopper, offer)).isNull();
        assertThat(roleOn(grace, offer)).isNull();
        assertThat(hopper.get("/api/boards").<List<Object>>read("$.folders")).isEmpty();
    }
}
