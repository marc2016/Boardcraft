package app.boardcraft;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The page of one account in the administration: data, owned boards with counts, recent sign-ins. */
class AccountPageTests extends IntegrationTest {

    private static final String FIREFOX_ON_LINUX = "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0";

    @Test
    void anAdministratorSeesAnAccountItsBoardsAndItsSignIns() {
        Browser admin = signedIn("admin@example.com");
        Browser grace = signedIn("grace@example.com");
        String planning = createBoard(grace, "Planning");
        createBoard(grace, "Archive");
        String trashed = createBoard(grace, "Old");
        assertThat(grace.post("/api/boards/" + planning + "/members",
                Map.of("email", "admin@example.com", "role", "viewer")).status()).isEqualTo(201);
        assertThat(grace.delete("/api/boards/" + trashed).status()).isEqualTo(204);
        Browser laptop = browser();
        assertThat(laptop.post("/api/auth/sign-in", Map.of("email", "grace@example.com", "password", PASSWORD),
                "User-Agent", FIREFOX_ON_LINUX).status()).isEqualTo(200);

        Browser.Response page = admin.get("/api/admin/accounts/" + idOf("grace@example.com"));

        assertThat(page.status()).isEqualTo(200);
        assertThat(page.<String>read("$.account.email")).isEqualTo("grace@example.com");
        assertThat(page.<Integer>read("$.account.ownedBoards")).isEqualTo(3);
        assertThat(page.<List<String>>read("$.boards[*].name")).containsExactly("Archive", "Old", "Planning");
        assertThat(page.<List<Integer>>read("$.boards[*].members")).containsExactly(1, 1, 2);
        assertThat(page.<List<Integer>>read("$.boards[*].elements")).containsExactly(0, 0, 0);
        assertThat(page.<List<Boolean>>read("$.boards[*].inBin")).containsExactly(false, true, false);
        // Names and counts only: nothing that leads to a board.
        assertThat(page.body()).doesNotContain(planning);
        assertThat(page.<List<String>>read("$.signIns[*].method")).containsExactly("password", "registration");
        assertThat(page.<String>read("$.signIns[0].device")).isEqualTo("Firefox on Linux");
        assertThat(page.body()).doesNotContain("127.0.0.1");

        // Unknown accounts and people who are no administrator get nothing.
        assertThat(admin.get("/api/admin/accounts/00000000-0000-0000-0000-000000000000").status()).isEqualTo(404);
        assertThat(admin.get("/api/admin/accounts/nonsense").status()).isEqualTo(404);
        assertThat(grace.get("/api/admin/accounts/" + idOf("admin@example.com")).status()).isEqualTo(403);
    }

    @Test
    void onlyTheLastTwentySignInsAreKept() {
        Browser admin = signedIn("admin@example.com");
        signedIn("grace@example.com");
        for (int i = 0; i < 22; i++) {
            assertThat(signIn(browser(), "grace@example.com", PASSWORD).status()).isEqualTo(200);
        }

        Browser.Response page = admin.get("/api/admin/accounts/" + idOf("grace@example.com"));

        assertThat(page.<List<String>>read("$.signIns[*].method")).hasSize(20).containsOnly("password");
    }

}
