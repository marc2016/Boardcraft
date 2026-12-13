package app.boardcraft;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Invite links for shared folders: joining through one shares the folder and so its boards. */
class FolderInviteLinkTests extends IntegrationTest {

    private static String folder(Browser browser, String name) {
        return browser.post("/api/folders", Map.of("name", name)).read("$.id");
    }

    private static String board(Browser browser, String name, String folderId) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("folderId", folderId);
        return browser.post("/api/boards", body).read("$.id");
    }

    private static String tokenOf(String url) {
        return url.substring(url.lastIndexOf('/') + 1);
    }

    @Test
    void joiningThroughALinkSharesTheFolderAndItsBoards() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String workshops = folder(ada, "Workshops");
        String kickoff = board(ada, "Kickoff", workshops);

        Browser.Response link = ada.post("/api/folders/" + workshops + "/invite-links", Map.of("role", "viewer"));
        assertThat(link.status()).isEqualTo(200);
        String url = link.read("$.url");
        assertThat(url).contains("/join/");
        // The same link again for the same role.
        assertThat(ada.post("/api/folders/" + workshops + "/invite-links", Map.of("role", "viewer"))
            .<String>read("$.url")).isEqualTo(url);
        assertThat(ada.get("/api/folders/" + workshops + "/invite-links").<List<String>>read("$[*].role"))
            .containsExactly("viewer");
        String token = tokenOf(url);

        Browser.Response invitation = grace.get("/api/invitations/" + token);
        assertThat(invitation.<String>read("$.kind")).isEqualTo("folder");
        assertThat(invitation.<String>read("$.folderId")).isEqualTo(workshops);
        assertThat(invitation.<String>read("$.folderName")).isEqualTo("Workshops");
        assertThat(invitation.<String>read("$.ownerName")).isEqualTo("Name of ada@example.com");
        assertThat(invitation.<String>read("$.role")).isEqualTo("viewer");
        assertThat(invitation.<Object>read("$.currentRole")).isNull();
        // Reading it changed nothing.
        assertThat(grace.get("/api/boards/" + kickoff).status()).isEqualTo(404);

        Browser.Response joined = grace.post("/api/invitations/" + token + "/accept", null);
        assertThat(joined.status()).isEqualTo(200);
        assertThat(joined.<String>read("$.folderId")).isEqualTo(workshops);
        assertThat(joined.<String>read("$.role")).isEqualTo("viewer");
        assertThat(grace.get("/api/boards/" + kickoff).<String>read("$.role")).isEqualTo("viewer");
        assertThat(ada.get("/api/folders/" + workshops + "/members").<List<String>>read("$[*].role"))
            .containsExactly("owner", "viewer");

        // An editor link raises the role; a viewer link never lowers it again.
        String editors = tokenOf(
                ada.post("/api/folders/" + workshops + "/invite-links", Map.of("role", "editor")).read("$.url"));
        assertThat(grace.post("/api/invitations/" + editors + "/accept", null).<String>read("$.role"))
            .isEqualTo("editor");
        assertThat(grace.post("/api/invitations/" + token + "/accept", null).<String>read("$.role"))
            .isEqualTo("editor");
        assertThat(grace.get("/api/boards/" + kickoff).<String>read("$.role")).isEqualTo("editor");
        // The owner stays owner.
        assertThat(ada.get("/api/invitations/" + token).<String>read("$.currentRole")).isEqualTo("owner");
        assertThat(ada.post("/api/invitations/" + token + "/accept", null).<String>read("$.role"))
            .isEqualTo("owner");
    }

    @Test
    void onlyTheOwnerManagesTheLinksAndARevokedLinkNoLongerWorks() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser linus = signedIn("linus@example.com");
        String workshops = folder(ada, "Workshops");
        Browser.Response link = ada.post("/api/folders/" + workshops + "/invite-links", Map.of("role", "editor"));
        String token = tokenOf(link.read("$.url"));
        assertThat(grace.post("/api/invitations/" + token + "/accept", null).status()).isEqualTo(200);

        assertThat(grace.get("/api/folders/" + workshops + "/invite-links").status()).isEqualTo(403);
        assertThat(grace.post("/api/folders/" + workshops + "/invite-links", Map.of("role", "viewer")).status())
            .isEqualTo(403);
        assertThat(linus.get("/api/folders/" + workshops + "/invite-links").status()).isEqualTo(404);
        assertThat(ada.post("/api/folders/" + workshops + "/invite-links", Map.of("role", "owner")).status())
            .isEqualTo(400);

        assertThat(ada.delete("/api/folders/" + workshops + "/invite-links/" + link.<String>read("$.id")).status())
            .isEqualTo(204);
        assertThat(linus.get("/api/invitations/" + token).code()).isEqualTo("invitation_invalid");
        assertThat(linus.post("/api/invitations/" + token + "/accept", null).code()).isEqualTo("invitation_invalid");
    }

}
