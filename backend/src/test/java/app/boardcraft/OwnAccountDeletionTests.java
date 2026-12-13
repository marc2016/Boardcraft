package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** People who delete their own account. */
class OwnAccountDeletionTests extends IntegrationTest {

    @Test
    void anAccountIsDeletedAndSignedOutEverywhere() {
        signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser gracesPhone = browser();
        signIn(gracesPhone, "grace@example.com", PASSWORD);

        Browser.Response preview = grace.get("/api/account/deletion");
        assertThat(preview.<Integer>read("$.handedOver")).isZero();
        assertThat(preview.<Integer>read("$.deleted")).isZero();
        assertThat(preview.<Boolean>read("$.lastAdministrator")).isFalse();

        Browser.Response deleted = grace.post("/api/account/delete", Map.of("email", " Grace@Example.com "));

        assertThat(deleted.status()).isEqualTo(204);
        assertThat(signedInEmail(grace)).isNull();
        assertThat(signedInEmail(gracesPhone)).isNull();
        assertThat(signIn(browser(), "grace@example.com", PASSWORD).status()).isEqualTo(401);
        assertThat(this.jdbc.sql("SELECT count(*) FROM accounts WHERE email = 'grace@example.com'")
            .query(Integer.class)
            .single()).isZero();
    }

    @Test
    void aWrongConfirmationChangesNothing() {
        signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");

        Browser.Response refused = grace.post("/api/account/delete", Map.of("email", "bob@example.com"));

        assertThat(refused.status()).isEqualTo(400);
        assertThat(refused.code()).isEqualTo("confirmation_mismatch");
        assertThat(signedInEmail(grace)).isEqualTo("grace@example.com");
    }

    @Test
    void sharedBoardsGoToTheFirstEditorAndTheRestIsDeleted() {
        signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser bob = signedIn("bob@example.com");
        Browser carol = signedIn("carol@example.com");
        Browser dave = signedIn("dave@example.com");
        String alone = createBoard(grace, "Alone");
        String shared = createBoard(grace, "Shared");
        String viewed = createBoard(grace, "Viewed");
        String trashed = createBoard(grace, "Trashed");
        grace.post("/api/boards/" + shared + "/members", Map.of("email", "carol@example.com", "role", "viewer"));
        grace.post("/api/boards/" + shared + "/members", Map.of("email", "bob@example.com", "role", "editor"));
        grace.post("/api/boards/" + shared + "/members", Map.of("email", "dave@example.com", "role", "editor"));
        grace.post("/api/boards/" + viewed + "/members", Map.of("email", "carol@example.com", "role", "viewer"));
        grace.post("/api/boards/" + trashed + "/members", Map.of("email", "bob@example.com", "role", "editor"));
        grace.delete("/api/boards/" + trashed);

        Browser.Response preview = grace.get("/api/account/deletion");
        assertThat(preview.<Integer>read("$.handedOver")).isEqualTo(2);
        assertThat(preview.<Integer>read("$.deleted")).isEqualTo(2);

        assertThat(grace.post("/api/account/delete", Map.of("email", "grace@example.com")).status()).isEqualTo(204);

        Browser.Response details = bob.get("/api/boards/" + shared);
        assertThat(details.<List<String>>read("$.members[*].email")).containsExactly("bob@example.com",
                "carol@example.com", "dave@example.com");
        assertThat(details.<List<String>>read("$.members[*].role")).containsExactly("owner", "viewer", "editor");
        assertThat(JsonPath.<String>read(carol.get("/api/boards/" + viewed).body(), "$.owner.name"))
            .isEqualTo("Name of carol@example.com");
        assertThat(dave.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(shared);
        assertThat(this.jdbc.sql("SELECT count(*) FROM boards WHERE id IN (?::uuid, ?::uuid)")
            .params(alone, trashed)
            .query(Integer.class)
            .single()).isZero();
    }

    @Test
    void coOwnedBoardsStayWithTheOtherOwners() {
        signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser bob = signedIn("bob@example.com");
        String together = createBoard(grace, "Together");
        String trashed = createBoard(grace, "Trashed together");
        for (String board : List.of(together, trashed)) {
            grace.post("/api/boards/" + board + "/members", Map.of("email", "bob@example.com", "role", "viewer"));
            grace.put("/api/boards/" + board + "/owner", Map.of("accountId", idOf("bob@example.com")));
        }
        grace.delete("/api/boards/" + trashed);

        Browser.Response preview = grace.get("/api/account/deletion");
        assertThat(preview.<Integer>read("$.handedOver")).isEqualTo(2);
        assertThat(preview.<Integer>read("$.deleted")).isZero();

        assertThat(grace.post("/api/account/delete", Map.of("email", "grace@example.com")).status()).isEqualTo(204);

        assertThat(bob.get("/api/boards/" + together).<List<String>>read("$.members[*].role"))
            .containsExactly("owner");
        assertThat(bob.get("/api/boards/trash").<List<String>>read("$[*].id")).containsExactly(trashed);
    }

    @Test
    void theLastAdministratorCannotLeave() {
        Browser admin = signedIn("admin@example.com");
        signedIn("grace@example.com");

        assertThat(admin.get("/api/account/deletion").<Boolean>read("$.lastAdministrator")).isTrue();
        Browser.Response refused = admin.post("/api/account/delete", Map.of("email", "admin@example.com"));
        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("last_administrator");

        admin.put("/api/admin/accounts/" + idOf("grace@example.com") + "/admin", Map.of("admin", true));

        assertThat(admin.get("/api/account/deletion").<Boolean>read("$.lastAdministrator")).isFalse();
        assertThat(admin.post("/api/account/delete", Map.of("email", "admin@example.com")).status()).isEqualTo(204);
    }

    @Test
    void whatThePersonDrewOnOtherBoardsStays() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(admin, "Planning");
        admin.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        Socket adminsTab = admin.socket(board);
        adminsTab.next("init");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String note = "11111111-1111-4111-8111-111111111111";
        gracesTab.put(Map.of("id", note, "type", "note", "z", 1.0, "data",
                Map.of("x", 100, "y", 80, "w", 160, "h", 160, "color", "yellow", "text", "From Grace")));
        assertThat(JsonPath.<List<String>>read(adminsTab.next("elements"), "$.elements[*].id")).containsExactly(note);

        assertThat(grace.post("/api/account/delete", Map.of("email", "grace@example.com")).status()).isEqualTo(204);

        assertThat(admin.get("/api/boards/" + board).<List<String>>read("$.members[*].email"))
            .containsExactly("admin@example.com");
        assertThat(JsonPath.<List<String>>read(admin.socket(board).next("init"), "$.elements[*].id"))
            .containsExactly(note);
    }
}
