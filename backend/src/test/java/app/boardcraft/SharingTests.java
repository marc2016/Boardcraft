package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Roles, members and invite links. */
class SharingTests extends IntegrationTest {

    @Test
    void theOwnerAddsMembersByTheirEmailAddress() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Design review");
        String members = "/api/boards/" + board + "/members";

        Browser.Response added = ada.post(members, Map.of("email", " Grace@Example.com ", "role", "editor"));

        assertThat(added.status()).isEqualTo(201);
        assertThat(added.<String>read("$.id")).isEqualTo(idOf("grace@example.com"));
        assertThat(added.<String>read("$.role")).isEqualTo("editor");
        Browser.Response details = ada.get("/api/boards/" + board);
        assertThat(details.<List<String>>read("$.members[*].email")).containsExactly("ada@example.com",
                "grace@example.com");
        assertThat(details.<List<String>>read("$.members[*].role")).containsExactly("owner", "editor");
        Browser.Response overview = grace.get("/api/boards");
        assertThat(overview.<List<String>>read("$.boards[*].name")).containsExactly("Design review");
        assertThat(overview.<List<String>>read("$.boards[*].role")).containsExactly("editor");
        assertThat(overview.<List<String>>read("$.boards[*].owner.name")).containsExactly("Name of ada@example.com");
        assertThat(overview.<List<Integer>>read("$.boards[*].memberCount")).containsExactly(2);

        Browser.Response unknown = ada.post(members, Map.of("email", "nobody@example.com", "role", "viewer"));
        assertThat(unknown.status()).isEqualTo(404);
        assertThat(unknown.code()).isEqualTo("no_such_account");
        Browser.Response again = ada.post(members, Map.of("email", "grace@example.com", "role", "viewer"));
        assertThat(again.status()).isEqualTo(409);
        assertThat(again.code()).isEqualTo("already_member");
        assertThat(ada.post(members, Map.of("email", "ada@example.com", "role", "viewer")).code())
            .isEqualTo("already_member");
        for (String role : List.of("owner", "admin", "")) {
            assertThat(ada.post(members, Map.of("email", "grace@example.com", "role", role)).code())
                .isEqualTo("invalid_role");
        }
        assertThat(ada.get("/api/boards/" + board).<List<String>>read("$.members[*].role")).containsExactly("owner",
                "editor");
    }

    @Test
    void theOwnerFindsRegisteredPeopleByNameOrAddress() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        signedIn("gracie@sample.org");
        signedIn("hopper@example.com");
        signedIn("disabled.grace@example.com");
        this.jdbc.sql("UPDATE accounts SET disabled_at = now() WHERE email = 'disabled.grace@example.com'").update();
        String board = createBoard(ada, "Design review");
        String path = "/api/boards/" + board;
        ada.post(path + "/members", Map.of("email", "grace@example.com", "role", "editor"));

        Browser.Response found = ada.get(path + "/member-candidates?query=GRAC");

        assertThat(found.status()).isEqualTo(200);
        assertThat(found.<List<String>>read("$[*].email")).containsExactly("grace@example.com", "gracie@sample.org");
        assertThat(found.<List<Boolean>>read("$[*].member")).containsExactly(true, false);
        assertThat(found.<List<String>>read("$[*].name")).containsExactly("Name of grace@example.com",
                "Name of gracie@sample.org");
        assertThat(ada.get(path + "/member-candidates?query=gr").<List<Object>>read("$")).isEmpty();
        assertThat(ada.get(path + "/member-candidates?query=ada@").<List<Object>>read("$")).isEmpty();
        assertThat(ada.get(path + "/member-candidates?query=%25%25%25").<List<Object>>read("$")).isEmpty();
        assertThat(ada.get(path + "/member-candidates?query=sample.org").<List<String>>read("$[*].email"))
            .containsExactly("gracie@sample.org");
        Browser.Response refused = grace.get(path + "/member-candidates?query=hopper");
        assertThat(refused.status()).isEqualTo(403);
    }

    @Test
    void onlyTheOwnerManagesMembersAndLinks() {
        Browser ada = signedIn("ada@example.com");
        Browser editor = signedIn("editor@example.com");
        Browser viewer = signedIn("viewer@example.com");
        signedIn("third@example.com");
        String board = createBoard(ada, "Budget");
        String path = "/api/boards/" + board;
        ada.post(path + "/members", Map.of("email", "editor@example.com", "role", "editor"));
        ada.post(path + "/members", Map.of("email", "viewer@example.com", "role", "viewer"));
        String link = ada.post(path + "/invite-links", Map.of("role", "viewer")).read("$.id");

        for (Browser member : List.of(editor, viewer)) {
            List<Browser.Response> refused = List.of(
                    member.post(path + "/members", Map.of("email", "third@example.com", "role", "viewer")),
                    member.patch(path + "/members/" + idOf("viewer@example.com"), Map.of("role", "editor")),
                    member.delete(path + "/members/" + idOf("ada@example.com")),
                    member.post(path + "/invite-links", Map.of("role", "editor")),
                    member.delete(path + "/invite-links/" + link), member.delete(path));
            assertThat(refused).allSatisfy((answer) -> {
                assertThat(answer.status()).isEqualTo(403);
                assertThat(answer.code()).isEqualTo("forbidden");
            });
            // They see who is on the board, without addresses and without the links.
            Browser.Response details = member.get(path);
            assertThat(details.<List<String>>read("$.members[*].name")).containsExactly("Name of ada@example.com",
                    "Name of editor@example.com", "Name of viewer@example.com");
            assertThat(details.<List<Object>>read("$.members[*].email")).containsOnlyNulls();
            assertThat(details.<Object>read("$.inviteLinks")).isNull();
            assertThat(details.body()).doesNotContain("\"email\":\"").doesNotContain("/join/");
        }
        assertThat(editor.delete(path + "/members/" + idOf("viewer@example.com")).status()).isEqualTo(403);
        assertThat(ada.get(path).<Integer>read("$.memberCount")).isEqualTo(3);
        assertThat(ada.get(path).<List<Object>>read("$.inviteLinks")).hasSize(1);
    }

    @Test
    void theOwnerChangesRolesAndRemovesMembers() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Offsite");
        String path = "/api/boards/" + board;
        String graceId = idOf("grace@example.com");
        ada.post(path + "/members", Map.of("email", "grace@example.com", "role", "editor"));

        Browser.Response changed = ada.patch(path + "/members/" + graceId, Map.of("role", "viewer"));
        assertThat(changed.status()).isEqualTo(200);
        assertThat(changed.<String>read("$.role")).isEqualTo("viewer");
        assertThat(grace.patch(path, Map.of("name", "Renamed by a viewer")).status()).isEqualTo(403);
        assertThat(ada.patch(path + "/members/" + graceId, Map.of("role", "owner")).code()).isEqualTo("invalid_role");

        assertThat(ada.delete(path + "/members/" + graceId).status()).isEqualTo(204);
        assertThat(grace.get(path).status()).isEqualTo(404);
        assertThat(grace.get("/api/boards").<List<Object>>read("$.boards")).isEmpty();
        assertThat(ada.get(path).<List<String>>read("$.members[*].role")).containsExactly("owner");
        // Somebody who is not on the board cannot be changed or removed.
        assertThat(ada.patch(path + "/members/" + graceId, Map.of("role", "editor")).status()).isEqualTo(404);
        assertThat(ada.delete(path + "/members/" + graceId).status()).isEqualTo(404);
    }

    @Test
    void theLastOwnerStaysTheOwner() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Mine");
        String self = "/api/boards/" + board + "/members/" + idOf("ada@example.com");

        Browser.Response demoted = ada.patch(self, Map.of("role", "viewer"));
        assertThat(demoted.status()).isEqualTo(409);
        assertThat(demoted.code()).isEqualTo("last_owner");
        Browser.Response left = ada.delete(self);
        assertThat(left.status()).isEqualTo(409);
        assertThat(left.code()).isEqualTo("last_owner");

        assertThat(ada.get("/api/boards/" + board).<List<String>>read("$.members[*].role")).containsExactly("owner");
    }

    @Test
    void theOwnerMakesAnotherMemberAnOwnerToo() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = createBoard(ada, "Roadmap");
        String path = "/api/boards/" + board;
        ada.post(path + "/members", Map.of("email", "grace@example.com", "role", "viewer"));
        ada.post(path + "/members", Map.of("email", "bob@example.com", "role", "editor"));
        ada.post(path + "/invite-links", Map.of("role", "viewer"));
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");

        Browser.Response made = ada.put(path + "/owner", Map.of("accountId", idOf("grace@example.com")));

        assertThat(made.status()).isEqualTo(200);
        // Ada stays owner.
        assertThat(made.<String>read("$.role")).isEqualTo("owner");
        assertThat(made.<String>read("$.owner.name")).isEqualTo("Name of ada@example.com");
        assertThat(JsonPath.<String>read(gracesTab.next("role"), "$.role")).isEqualTo("owner");
        Browser.Response details = grace.get(path);
        assertThat(details.<String>read("$.role")).isEqualTo("owner");
        // Each owner is named as the owner to themself.
        assertThat(details.<String>read("$.owner.name")).isEqualTo("Name of grace@example.com");
        assertThat(bob.get(path).<String>read("$.owner.name")).isEqualTo("Name of ada@example.com");
        assertThat(details.<List<String>>read("$.members[*].email")).containsExactly("ada@example.com",
                "grace@example.com", "bob@example.com");
        assertThat(details.<List<String>>read("$.members[*].role")).containsExactly("owner", "owner", "editor");
        assertThat(details.<List<Object>>read("$.inviteLinks")).hasSize(1);
        // The board is listed once for everybody.
        assertThat(grace.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(board);
        assertThat(bob.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(board);
        // Grace can do what owners do.
        assertThat(grace.patch(path + "/members/" + idOf("bob@example.com"), Map.of("role", "viewer")).status())
            .isEqualTo(200);
    }

    @Test
    void ownersTakeTheRoleFromEachOtherButNeverFromTheLastOne() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Plan");
        String path = "/api/boards/" + board;
        String adaId = idOf("ada@example.com");
        String graceId = idOf("grace@example.com");
        ada.post(path + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        ada.put(path + "/owner", Map.of("accountId", graceId));

        // Grace takes the owner role from Ada, who then cannot take it from Grace.
        Browser.Response demoted = grace.patch(path + "/members/" + adaId, Map.of("role", "editor"));
        assertThat(demoted.status()).isEqualTo(200);
        assertThat(demoted.<String>read("$.role")).isEqualTo("editor");
        assertThat(ada.patch(path + "/members/" + graceId, Map.of("role", "viewer")).status()).isEqualTo(403);
        assertThat(grace.patch(path + "/members/" + graceId, Map.of("role", "viewer")).code()).isEqualTo("last_owner");
        assertThat(grace.delete(path + "/members/" + graceId).code()).isEqualTo("last_owner");

        // Made owner again, Ada leaves; Grace stays the only owner.
        grace.put(path + "/owner", Map.of("accountId", adaId));
        assertThat(ada.delete(path + "/members/" + adaId).status()).isEqualTo(204);
        assertThat(ada.get(path).status()).isEqualTo(404);
        assertThat(grace.get(path).<List<String>>read("$.members[*].role")).containsExactly("owner");

        // An owner removes another owner.
        grace.post(path + "/members", Map.of("email", "ada@example.com", "role", "viewer"));
        grace.put(path + "/owner", Map.of("accountId", adaId));
        assertThat(ada.delete(path + "/members/" + graceId).status()).isEqualTo(204);
        assertThat(grace.get(path).status()).isEqualTo(404);
        assertThat(ada.get(path).<List<String>>read("$.members[*].role")).containsExactly("owner");
    }

    @Test
    void aBoardInTheTrashIsInTheTrashOfEveryOwner() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Retro");
        String path = "/api/boards/" + board;
        ada.post(path + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        ada.put(path + "/owner", Map.of("accountId", idOf("grace@example.com")));

        assertThat(grace.delete(path).status()).isEqualTo(204);

        assertThat(ada.get("/api/boards/trash").<List<String>>read("$[*].id")).containsExactly(board);
        assertThat(grace.get("/api/boards/trash").<List<String>>read("$[*].id")).containsExactly(board);
        assertThat(ada.post(path + "/restore", Map.of()).status()).isEqualTo(200);
        assertThat(grace.get(path).status()).isEqualTo(200);
    }

    @Test
    void ownershipGoesToUsableMembersOnlyAndOnlyFromTheOwner() {
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        signedIn("stranger@example.com");
        String board = createBoard(ada, "Roadmap");
        String path = "/api/boards/" + board;
        ada.post(path + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        ada.post(path + "/members", Map.of("email", "admin@example.com", "role", "viewer"));

        assertThat(grace.put(path + "/owner", Map.of("accountId", idOf("grace@example.com"))).status()).isEqualTo(403);
        Browser.Response stranger = ada.put(path + "/owner", Map.of("accountId", idOf("stranger@example.com")));
        assertThat(stranger.status()).isEqualTo(404);
        assertThat(stranger.code()).isEqualTo("no_such_member");
        assertThat(ada.put(path + "/owner", Map.of()).code()).isEqualTo("invalid_account");
        admin.put("/api/admin/accounts/" + idOf("grace@example.com") + "/disabled", Map.of("disabled", true));
        Browser.Response disabled = ada.put(path + "/owner", Map.of("accountId", idOf("grace@example.com")));
        assertThat(disabled.status()).isEqualTo(409);
        assertThat(disabled.code()).isEqualTo("account_disabled");
        // To an owner: nothing changes.
        assertThat(ada.put(path + "/owner", Map.of("accountId", idOf("ada@example.com"))).status()).isEqualTo(200);
        // The role of a member still never makes an owner.
        assertThat(ada.patch(path + "/members/" + idOf("admin@example.com"), Map.of("role", "owner")).code())
            .isEqualTo("invalid_role");

        assertThat(ada.get(path).<List<String>>read("$.members[*].role")).containsExactly("owner", "viewer",
                "editor");
        assertThat(ada.put("/api/boards/00000000-0000-0000-0000-000000000000/owner",
                Map.of("accountId", idOf("grace@example.com")))
            .status()).isEqualTo(404);
    }

    @Test
    void membersLeaveABoardThemselves() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Reading group");
        ada.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "viewer"));

        assertThat(grace.delete("/api/boards/" + board + "/members/" + idOf("grace@example.com")).status())
            .isEqualTo(204);

        assertThat(grace.get("/api/boards").<List<Object>>read("$.boards")).isEmpty();
        assertThat(grace.get("/api/boards/" + board).status()).isEqualTo(404);
        assertThat(ada.get("/api/boards/" + board).<List<String>>read("$.members[*].name"))
            .containsExactly("Name of ada@example.com");
    }

    @Test
    void aBoardHasOneInviteLinkPerRole() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Kick-off");
        String links = "/api/boards/" + board + "/invite-links";

        Browser.Response created = ada.post(links, Map.of("role", "editor"));

        assertThat(created.status()).isEqualTo(200);
        assertThat(created.<String>read("$.role")).isEqualTo("editor");
        String url = created.read("$.url");
        assertThat(url).startsWith("http://localhost:8080/join/");
        assertThat(token(url)).hasSizeGreaterThanOrEqualTo(43);
        // Asking again yields the link that exists.
        assertThat(ada.post(links, Map.of("role", "editor")).<String>read("$.url")).isEqualTo(url);
        String viewerUrl = ada.post(links, Map.of("role", "viewer")).read("$.url");
        assertThat(viewerUrl).isNotEqualTo(url);
        assertThat(ada.post(links, Map.of("role", "owner")).code()).isEqualTo("invalid_role");

        // The owner finds the links again later.
        Browser.Response details = ada.get("/api/boards/" + board);
        assertThat(details.<List<String>>read("$.inviteLinks[*].role")).containsExactly("editor", "viewer");
        assertThat(details.<List<String>>read("$.inviteLinks[*].url")).containsExactly(url, viewerUrl);
        assertThat(details.<List<String>>read("$.inviteLinks[*].createdAt")).doesNotContainNull();
    }

    @Test
    void openingAnInviteLinkChangesNothingAndJoiningMakesAMember() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Kick-off");
        String token = token(ada.post("/api/boards/" + board + "/invite-links", Map.of("role", "editor")).read("$.url"));

        Browser.Response invitation = grace.get("/api/invitations/" + token);

        assertThat(invitation.status()).isEqualTo(200);
        assertThat(invitation.<String>read("$.boardId")).isEqualTo(board);
        assertThat(invitation.<String>read("$.boardName")).isEqualTo("Kick-off");
        assertThat(invitation.<String>read("$.ownerName")).isEqualTo("Name of ada@example.com");
        assertThat(invitation.<String>read("$.role")).isEqualTo("editor");
        assertThat(invitation.<Object>read("$.currentRole")).isNull();
        assertThat(grace.get("/api/boards/" + board).status()).isEqualTo(404);
        assertThat(ada.get("/api/boards/" + board).<Integer>read("$.memberCount")).isEqualTo(1);

        Browser.Response joined = grace.post("/api/invitations/" + token + "/accept", null);

        assertThat(joined.status()).isEqualTo(200);
        assertThat(joined.<String>read("$.boardId")).isEqualTo(board);
        assertThat(joined.<String>read("$.role")).isEqualTo("editor");
        assertThat(grace.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("editor");
        assertThat(grace.patch("/api/boards/" + board, Map.of("name", "Kick-off, day 1")).status()).isEqualTo(200);
        assertThat(grace.get("/api/invitations/" + token).<String>read("$.currentRole")).isEqualTo("editor");
        // The link keeps working for the next person, and joining twice is harmless.
        assertThat(grace.post("/api/invitations/" + token + "/accept", null).<String>read("$.role"))
            .isEqualTo("editor");
        assertThat(ada.get("/api/boards/" + board).<Integer>read("$.memberCount")).isEqualTo(2);
    }

    @Test
    void anInviteLinkNeedsASignedInPerson() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Kick-off");
        String token = token(ada.post("/api/boards/" + board + "/invite-links", Map.of("role", "viewer")).read("$.url"));

        Browser stranger = browser();
        assertThat(stranger.get("/api/invitations/" + token).code()).isEqualTo("not_signed_in");
        assertThat(stranger.post("/api/invitations/" + token + "/accept", null).code()).isEqualTo("not_signed_in");
        assertThat(ada.get("/api/boards/" + board).<Integer>read("$.memberCount")).isEqualTo(1);
    }

    @Test
    void joiningNeverLowersARole() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Kick-off");
        String links = "/api/boards/" + board + "/invite-links";
        String viewerToken = token(ada.post(links, Map.of("role", "viewer")).read("$.url"));
        String editorToken = token(ada.post(links, Map.of("role", "editor")).read("$.url"));

        assertThat(grace.post("/api/invitations/" + viewerToken + "/accept", null).<String>read("$.role"))
            .isEqualTo("viewer");
        // A link with a higher role raises it.
        assertThat(grace.post("/api/invitations/" + editorToken + "/accept", null).<String>read("$.role"))
            .isEqualTo("editor");
        // A link with a lower role leaves it.
        assertThat(grace.post("/api/invitations/" + viewerToken + "/accept", null).<String>read("$.role"))
            .isEqualTo("editor");
        assertThat(grace.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("editor");

        assertThat(ada.get("/api/invitations/" + viewerToken).<String>read("$.currentRole")).isEqualTo("owner");
        assertThat(ada.post("/api/invitations/" + viewerToken + "/accept", null).<String>read("$.role"))
            .isEqualTo("owner");
        assertThat(ada.get("/api/boards/" + board).<List<String>>read("$.members[*].role")).containsExactly("owner",
                "editor");
    }

    @Test
    void aRevokedLinkStopsWorkingAndEarlierJoinersStay() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser late = signedIn("late@example.com");
        String board = createBoard(ada, "Kick-off");
        String links = "/api/boards/" + board + "/invite-links";
        Browser.Response link = ada.post(links, Map.of("role", "viewer"));
        String token = token(link.read("$.url"));
        grace.post("/api/invitations/" + token + "/accept", null);

        assertThat(ada.delete(links + "/" + link.<String>read("$.id")).status()).isEqualTo(204);

        for (Browser.Response answer : List.of(late.get("/api/invitations/" + token),
                late.post("/api/invitations/" + token + "/accept", null),
                late.get("/api/invitations/never-issued"))) {
            assertThat(answer.status()).isEqualTo(404);
            assertThat(answer.code()).isEqualTo("invitation_invalid");
        }
        assertThat(late.get("/api/boards/" + board).status()).isEqualTo(404);
        assertThat(grace.get("/api/boards/" + board).<String>read("$.role")).isEqualTo("viewer");
        assertThat(ada.get("/api/boards/" + board).<List<Object>>read("$.inviteLinks")).isEmpty();
        assertThat(ada.delete(links + "/" + link.<String>read("$.id")).status()).isEqualTo(404);
        // A new link for the role is a different one.
        assertThat(token(ada.post(links, Map.of("role", "viewer")).read("$.url"))).isNotEqualTo(token);
    }

    @Test
    void theLinkOfABoardInTheTrashDoesNotWork() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Kick-off");
        String token = token(ada.post("/api/boards/" + board + "/invite-links", Map.of("role", "viewer")).read("$.url"));

        ada.delete("/api/boards/" + board);

        assertThat(grace.get("/api/invitations/" + token).code()).isEqualTo("invitation_invalid");
        assertThat(grace.post("/api/invitations/" + token + "/accept", null).code()).isEqualTo("invitation_invalid");

        ada.post("/api/boards/" + board + "/restore", null);
        assertThat(grace.get("/api/boards/" + board).status()).isEqualTo(404);
        assertThat(grace.post("/api/invitations/" + token + "/accept", null).status()).isEqualTo(200);
    }

    @Test
    void boardsNeedASessionAndChangesNeedTheCsrfToken() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Guarded");
        String path = "/api/boards/" + board;
        Browser stranger = browser();

        List<Browser.Response> withoutSession = List.of(stranger.get("/api/boards"), stranger.get("/api/boards/trash"),
                stranger.get(path), stranger.post("/api/boards", Map.of("name", "Of nobody")),
                stranger.patch(path, Map.of("name", "Taken")), stranger.delete(path),
                stranger.post(path + "/opened", null), stranger.post(path + "/invite-links", Map.of("role", "editor")),
                stranger.post(path + "/members", Map.of("email", "ada@example.com", "role", "editor")),
                stranger.post("/api/folders", Map.of("name", "Of nobody")));
        assertThat(withoutSession).allSatisfy((answer) -> {
            assertThat(answer.status()).isEqualTo(401);
            assertThat(answer.code()).isEqualTo("not_signed_in");
        });

        assertThat(ada.postWithoutCsrfToken("/api/boards", Map.of("name", "Forged")).status()).isEqualTo(403);
        assertThat(ada.postWithoutCsrfToken("/api/folders", Map.of("name", "Forged")).status()).isEqualTo(403);
        assertThat(ada.postWithoutCsrfToken(path + "/invite-links", Map.of("role", "editor")).status()).isEqualTo(403);
        Browser.Response overview = ada.get("/api/boards");
        assertThat(overview.<List<String>>read("$.boards[*].name")).containsExactly("Guarded");
        assertThat(overview.<List<Object>>read("$.folders")).isEmpty();
        assertThat(ada.get(path).<List<Object>>read("$.inviteLinks")).isEmpty();
    }

    private static String token(String url) {
        return url.substring(url.indexOf("/join/") + "/join/".length());
    }
}
