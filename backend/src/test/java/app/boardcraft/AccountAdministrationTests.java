package app.boardcraft;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Disabling and deleting accounts, and the administrator role. */
class AccountAdministrationTests extends IntegrationTest {

    @Test
    void aDisabledAccountIsSignedOutAndCannotSignIn() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(grace, "Planning");
        String path = "/api/admin/accounts/" + idOf("grace@example.com");

        Browser.Response disabled = admin.put(path + "/disabled", Map.of("disabled", true));

        assertThat(disabled.status()).isEqualTo(200);
        assertThat(disabled.<Boolean>read("$.disabled")).isTrue();
        assertThat(signedInEmail(grace)).isNull();
        assertThat(grace.get("/api/boards").status()).isEqualTo(401);
        Browser.Response refused = signIn(browser(), "grace@example.com", PASSWORD);
        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("account_disabled");
        // A wrong password tells nothing about the account.
        Browser.Response wrong = signIn(browser(), "grace@example.com", "not the password");
        assertThat(wrong.status()).isEqualTo(401);
        assertThat(wrong.code()).isEqualTo("invalid_credentials");
        assertThat(admin.get("/api/admin/accounts").<List<Boolean>>read("$.accounts[*].disabled")).containsExactly(false, true);

        Browser.Response enabled = admin.put(path + "/disabled", Map.of("disabled", false));

        assertThat(enabled.<Boolean>read("$.disabled")).isFalse();
        Browser again = browser();
        assertThat(signIn(again, "grace@example.com", PASSWORD).status()).isEqualTo(200);
        assertThat(again.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(board);
    }

    @Test
    void anAdministratorSignsSomebodyOutEverywhereAndSeesTheirSessions() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser gracesPhone = browser();
        assertThat(signIn(gracesPhone, "grace@example.com", PASSWORD).status()).isEqualTo(200);
        String path = "/api/admin/accounts/" + idOf("grace@example.com");
        assertThat(admin.get("/api/admin/accounts").<List<Integer>>read("$.accounts[?(@.email == 'grace@example.com')].sessions"))
            .containsExactly(2);

        Browser.Response answer = admin.post(path + "/sign-out", null);

        assertThat(answer.status()).isEqualTo(200);
        assertThat(answer.<Integer>read("$.sessions")).isZero();
        assertThat(signedInEmail(grace)).isNull();
        assertThat(signedInEmail(gracesPhone)).isNull();
        assertThat(signedInEmail(admin)).isEqualTo("admin@example.com");
        assertThat(admin.get("/api/admin/log").<String>read("$[0].action")).isEqualTo("signed_out");
        // The account itself still works.
        assertThat(signIn(browser(), "grace@example.com", PASSWORD).status()).isEqualTo(200);

        // Not the own account, and not for somebody who is no administrator.
        assertThat(admin.post("/api/admin/accounts/" + idOf("admin@example.com") + "/sign-out", null).code())
            .isEqualTo("own_account");
        Browser again = browser();
        signIn(again, "grace@example.com", PASSWORD);
        assertThat(again.post("/api/admin/accounts/" + idOf("admin@example.com") + "/sign-out", null).status())
            .isEqualTo(403);
    }

    @Test
    void aSessionOpenedWhileDisabledDoesNotCount() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        // As if a sign-in had slipped in at the very moment of disabling.
        this.jdbc.sql("UPDATE accounts SET disabled_at = now() WHERE email = 'grace@example.com'").update();

        assertThat(signedInEmail(grace)).isNull();
        assertThat(admin.get("/api/admin/accounts").<List<Boolean>>read("$.accounts[*].disabled")).containsExactly(false, true);
    }

    @Test
    void aResetLinkDoesNotEnableADisabledAccount() {
        Browser admin = signedIn("admin@example.com");
        signedIn("grace@example.com");
        String path = "/api/admin/accounts/" + idOf("grace@example.com");
        admin.put(path + "/disabled", Map.of("disabled", true));
        String url = admin.post(path + "/password-reset-link", null).read("$.url");
        String token = url.substring(url.indexOf("token=") + "token=".length());

        assertThat(browser().post("/api/auth/password-reset/confirm", Map.of("token", token, "password", "chosen after the reset"))
            .status()).isEqualTo(204);

        assertThat(signIn(browser(), "grace@example.com", "chosen after the reset").code()).isEqualTo("account_disabled");
    }

    @Test
    void disablingClosesTheBoardsThePersonHasOpen() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(admin, "Planning");
        admin.post("/api/boards/" + board + "/members", Map.of("email", "grace@example.com", "role", "editor"));
        Socket adminsTab = admin.socket(board);
        adminsTab.next("init");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        adminsTab.next("joined");

        admin.put("/api/admin/accounts/" + idOf("grace@example.com") + "/disabled", Map.of("disabled", true));

        assertThat(gracesTab.closeCode()).isEqualTo(4401);
        assertThat(adminsTab.next("left")).isNotNull();
        // Still a member, for when the account is enabled again.
        assertThat(admin.get("/api/boards/" + board).<List<String>>read("$.members[*].email"))
            .contains("grace@example.com");
    }

    @Test
    void theAdministratorRoleIsGrantedAndRevoked() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String path = "/api/admin/accounts/" + idOf("grace@example.com") + "/admin";
        assertThat(grace.get("/api/admin/accounts").status()).isEqualTo(403);

        Browser.Response granted = admin.put(path, Map.of("admin", true));

        assertThat(granted.status()).isEqualTo(200);
        assertThat(granted.<Boolean>read("$.admin")).isTrue();
        // Without signing in again.
        assertThat(grace.get("/api/admin/accounts").status()).isEqualTo(200);
        assertThat(grace.get("/api/session").<Boolean>read("$.account.admin")).isTrue();

        assertThat(admin.put(path, Map.of("admin", false)).<Boolean>read("$.admin")).isFalse();

        assertThat(grace.get("/api/admin/accounts").status()).isEqualTo(403);
    }

    @Test
    void anAdministratorCannotLockTheInstance() {
        Browser admin = signedIn("admin@example.com");
        String own = "/api/admin/accounts/" + idOf("admin@example.com");

        for (Browser.Response refused : List.of(admin.put(own + "/disabled", Map.of("disabled", true)),
                admin.put(own + "/admin", Map.of("admin", false)), admin.delete(own),
                admin.delete(own + "?boards=delete"))) {
            assertThat(refused.status()).isEqualTo(409);
            assertThat(refused.code()).isEqualTo("own_account");
        }

        assertThat(signedInEmail(admin)).isEqualTo("admin@example.com");
        assertThat(admin.get("/api/admin/accounts").<List<Boolean>>read("$.accounts[*].admin")).containsExactly(true);
    }

    @Test
    void theseActionsAreForAdministratorsAndKnownAccountsOnly() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String adminPath = "/api/admin/accounts/" + idOf("admin@example.com");

        assertThat(grace.put(adminPath + "/disabled", Map.of("disabled", true)).status()).isEqualTo(403);
        assertThat(grace.put(adminPath + "/admin", Map.of("admin", false)).status()).isEqualTo(403);
        assertThat(grace.delete(adminPath).status()).isEqualTo(403);
        assertThat(grace.put("/api/admin/accounts/" + idOf("grace@example.com") + "/admin", Map.of("admin", true))
            .status()).isEqualTo(403);
        for (String unknown : List.of("00000000-0000-0000-0000-000000000000", "not-an-id")) {
            String path = "/api/admin/accounts/" + unknown;
            assertThat(admin.put(path + "/disabled", Map.of("disabled", true)).status()).isEqualTo(404);
            assertThat(admin.put(path + "/admin", Map.of("admin", true)).status()).isEqualTo(404);
            assertThat(admin.delete(path).status()).isEqualTo(404);
        }
        assertThat(signedInEmail(admin)).isEqualTo("admin@example.com");
    }

    @Test
    void anAccountWithoutBoardsIsDeleted() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        grace.post("/api/folders", Map.of("name", "Mine"));

        assertThat(admin.delete("/api/admin/accounts/" + idOf("grace@example.com")).status()).isEqualTo(204);

        assertThat(admin.get("/api/admin/accounts").<List<String>>read("$.accounts[*].email"))
            .containsExactly("admin@example.com");
        assertThat(signedInEmail(grace)).isNull();
        assertThat(signIn(browser(), "grace@example.com", PASSWORD).code()).isEqualTo("invalid_credentials");
        assertThat(this.jdbc.sql("SELECT count(*) FROM folders").query(Integer.class).single()).isZero();
        // The address is free again.
        assertThat(register(browser(), "grace@example.com", "Another Grace").status()).isEqualTo(201);
    }

    @Test
    void theBoardsOfADeletedAccountNeedAChoice() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(grace, "Planning");
        String path = "/api/admin/accounts/" + idOf("grace@example.com");
        assertThat(admin.get("/api/admin/accounts").<List<Integer>>read("$.accounts[*].ownedBoards")).containsExactly(0, 1);

        Browser.Response refused = admin.delete(path);

        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.code()).isEqualTo("boards_choice_required");
        assertThat(admin.delete(path + "?boards=keep").code()).isEqualTo("invalid_boards_choice");
        assertThat(signedInEmail(grace)).isEqualTo("grace@example.com");
        assertThat(grace.get("/api/boards/" + board).status()).isEqualTo(200);
    }

    @Test
    void theAdministratorTakesOverTheBoards() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser bob = signedIn("bob@example.com");
        String alone = createBoard(grace, "Alone");
        String shared = createBoard(grace, "Shared");
        String trashed = createBoard(grace, "Trashed");
        grace.post("/api/boards/" + shared + "/members", Map.of("email", "admin@example.com", "role", "viewer"));
        grace.post("/api/boards/" + shared + "/members", Map.of("email", "bob@example.com", "role", "editor"));
        grace.delete("/api/boards/" + trashed);
        Socket bobsTab = bob.socket(shared);
        bobsTab.next("init");

        Browser.Response deleted = admin.delete("/api/admin/accounts/" + idOf("grace@example.com") + "?boards=transfer");

        assertThat(deleted.status()).isEqualTo(204);
        assertThat(admin.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactlyInAnyOrder(alone,
                shared);
        assertThat(admin.get("/api/boards").<List<String>>read("$.boards[*].role")).containsOnly("owner");
        Browser.Response details = admin.get("/api/boards/" + shared);
        assertThat(details.<List<String>>read("$.members[*].email")).containsExactly("admin@example.com",
                "bob@example.com");
        assertThat(details.<List<String>>read("$.members[*].role")).containsExactly("owner", "editor");
        assertThat(admin.get("/api/boards/trash").<List<String>>read("$[*].id")).containsExactly(trashed);
        // Bob keeps working on the board without interruption.
        bobsTab.send("ping", Map.of());
        assertThat(bobsTab.next("pong")).isNotNull();
        assertThat(JsonPath.<String>read(bob.get("/api/boards/" + shared).body(), "$.owner.name"))
            .isEqualTo("Name of admin@example.com");
    }

    @Test
    void theBoardsAreDeletedWithTheAccount() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser bob = signedIn("bob@example.com");
        String shared = createBoard(grace, "Shared");
        grace.post("/api/boards/" + shared + "/members", Map.of("email", "bob@example.com", "role", "editor"));
        String bobs = createBoard(bob, "Bob's");
        Socket bobsTab = bob.socket(shared);
        bobsTab.next("init");

        Browser.Response deleted = admin.delete("/api/admin/accounts/" + idOf("grace@example.com") + "?boards=delete");

        assertThat(deleted.status()).isEqualTo(204);
        assertThat(bobsTab.closeCode()).isEqualTo(4404);
        assertThat(bob.get("/api/boards/" + shared).status()).isEqualTo(404);
        assertThat(bob.get("/api/boards").<List<String>>read("$.boards[*].id")).containsExactly(bobs);
        assertThat(admin.get("/api/boards").<List<String>>read("$.boards[*].id")).isEmpty();
        assertThat(this.jdbc.sql("SELECT count(*) FROM boards").query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void coOwnedBoardsStayWhenTheAccountIsDeleted() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser bob = signedIn("bob@example.com");
        String together = createBoard(grace, "Together");
        grace.post("/api/boards/" + together + "/members", Map.of("email", "bob@example.com", "role", "editor"));
        grace.put("/api/boards/" + together + "/owner", Map.of("accountId", idOf("bob@example.com")));
        String hers = createBoard(grace, "Hers");

        Browser.Response deleted = admin.delete("/api/admin/accounts/" + idOf("grace@example.com") + "?boards=delete");

        assertThat(deleted.status()).isEqualTo(204);
        assertThat(bob.get("/api/boards/" + together).<List<String>>read("$.members[*].email"))
            .containsExactly("bob@example.com");
        assertThat(this.jdbc.sql("SELECT count(*) FROM boards WHERE id = ?::uuid").param(hers).query(Integer.class)
            .single()).isZero();
    }

    @Test
    void whatADeletedPersonDrewOnOtherBoardsStays() {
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

        // No choice is needed: she owns no board.
        assertThat(admin.delete("/api/admin/accounts/" + idOf("grace@example.com")).status()).isEqualTo(204);

        assertThat(gracesTab.closeCode()).isEqualTo(4401);
        assertThat(adminsTab.next("left")).isNotNull();
        assertThat(admin.get("/api/boards/" + board).<List<String>>read("$.members[*].email"))
            .containsExactly("admin@example.com");
        assertThat(JsonPath.<List<String>>read(admin.socket(board).next("init"), "$.elements[*].id"))
            .containsExactly(note);
    }

    @Test
    void anAdministratorEditsAnotherAccount() {
        Browser admin = signedIn("admin@example.com");
        signedIn("grace@example.com");
        signedIn("bob@example.com");
        String grace = idOf("grace@example.com");

        Browser.Response edited = admin.patch("/api/admin/accounts/" + grace,
                Map.of("name", "Grace B. Hopper", "email", "grace.hopper@example.com", "emailConfirmed", true));
        assertThat(edited.status()).isEqualTo(200);
        assertThat(edited.<String>read("$.name")).isEqualTo("Grace B. Hopper");
        assertThat(edited.<String>read("$.email")).isEqualTo("grace.hopper@example.com");
        assertThat(edited.<Boolean>read("$.emailConfirmed")).isTrue();
        // The person signs in with the new address.
        assertThat(signIn(browser(), "grace.hopper@example.com", PASSWORD).status()).isEqualTo(200);

        // An address of somebody else, a bad name and the own account are refused.
        assertThat(admin.patch("/api/admin/accounts/" + grace, Map.of("email", "bob@example.com")).status())
            .isEqualTo(409);
        assertThat(admin.patch("/api/admin/accounts/" + grace, Map.of("name", " ")).status()).isEqualTo(400);
        assertThat(admin.patch("/api/admin/accounts/" + idOf("admin@example.com"), Map.of("name", "Me")).code())
            .isEqualTo("own_account");
        // Nothing changed is not logged.
        admin.patch("/api/admin/accounts/" + grace, Map.of("name", "Grace B. Hopper"));

        Browser.Response log = admin.get("/api/admin/log");
        assertThat(log.<List<String>>read("$[*].action")).containsExactly("edited");
        assertThat(log.<String>read("$[0].details.email")).isEqualTo("grace.hopper@example.com");
        assertThat(log.<Boolean>read("$[0].details.emailConfirmed")).isTrue();
    }

    @Test
    void anAdministratorRemovesPasskeysAndTheOidcLinkButNotTheLastWayToSignIn() {
        Browser admin = signedIn("admin@example.com");
        signedIn("grace@example.com");
        String grace = idOf("grace@example.com");
        passkey(grace, new byte[] { 1, 2, 3 }, "Phone");
        passkey(grace, new byte[] { 4, 5, 6 }, "Laptop");
        this.jdbc.sql("UPDATE accounts SET password_hash = NULL, oidc_subject = 'sub-grace' WHERE id = ?::uuid")
            .param(grace)
            .update();

        Browser.Response passkeys = admin.get("/api/admin/accounts/" + grace + "/passkeys");
        assertThat(passkeys.<List<String>>read("$[*].name")).containsExactlyInAnyOrder("Phone", "Laptop");
        String phone = JsonPath.<List<String>>read(passkeys.body(), "$[?(@.name == 'Phone')].id").get(0);

        assertThat(admin.delete("/api/admin/accounts/" + grace + "/passkeys/" + phone).status()).isEqualTo(200);
        assertThat(admin.delete("/api/admin/accounts/" + grace + "/oidc").<Boolean>read("$.oidcConnected")).isFalse();
        String laptop = admin.get("/api/admin/accounts/" + grace + "/passkeys").<List<String>>read("$[*].id").get(0);
        // The last passkey is the last way to sign in.
        Browser.Response refused = admin.delete("/api/admin/accounts/" + grace + "/passkeys/" + laptop);
        assertThat(refused.code()).isEqualTo("last_sign_in_method");
        assertThat(admin.get("/api/admin/accounts/" + grace + "/passkeys").<List<String>>read("$[*].name"))
            .containsExactly("Laptop");
        assertThat(admin.get("/api/admin/log").<List<String>>read("$[*].action")).containsExactly(
                "oidc_disconnected", "passkey_removed");
    }

    private void passkey(String accountId, byte[] id, String label) {
        this.jdbc.sql("""
                INSERT INTO passkeys (credential_id, account_id, label, public_key, signature_count, uv_initialized,
                    backup_eligible, backup_state, transports, created_at)
                VALUES (?, ?::uuid, ?, ?, 0, true, false, false, '', now())
                """).params(id, accountId, label, new byte[] { 0 }).update();
    }
}
