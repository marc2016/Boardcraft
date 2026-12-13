package app.boardcraft;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The chat of a board on its live connection (#241). */
class ChatTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Test
    void everybodyOnTheBoardChatsAndOnlyWritersAndTheOwnerDelete() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        Browser editor = signedIn("editor@example.com");
        String board = createBoard(ada, "Talk");
        share(ada, board, "viewer@example.com", "viewer");
        share(ada, board, "editor@example.com", "editor");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");
        Socket editorsTab = editor.socket(board);
        editorsTab.next("init");

        String first = UUID.randomUUID().toString();
        long seq = adasTab.send("chat", Map.of("id", first, "text", "  Let's vote in five minutes  "));
        for (Socket tab : List.of(adasTab, viewersTab, editorsTab)) {
            String chat = tab.next("chat");
            assertThat(JsonPath.<String>read(chat, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].id")).containsExactly(first);
            assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].text"))
                .containsExactly("Let's vote in five minutes");
            assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].name"))
                .containsExactly("Name of ada@example.com");
            assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].writer"))
                .containsExactly(idOf("ada@example.com"));
            assertThat(JsonPath.<List<Boolean>>read(chat, "$.messages[*].guest")).containsExactly(false);
        }
        assertThat(seq).isPositive();

        String second = UUID.randomUUID().toString();
        viewersTab.send("chat", Map.of("id", second, "text", "Can you zoom in?"));
        for (Socket tab : List.of(adasTab, viewersTab, editorsTab)) {
            tab.next("chat");
        }

        // Another's message: the editor may not delete it, the owner may.
        editorsTab.send("unchat", Map.of("id", second));
        assertThat(JsonPath.<String>read(editorsTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("unchatted", A_MOMENT)).isFalse();
        adasTab.send("unchat", Map.of("id", second));
        for (Socket tab : List.of(adasTab, viewersTab, editorsTab)) {
            assertThat(JsonPath.<String>read(tab.next("unchatted"), "$.id")).isEqualTo(second);
        }
        // One's own.
        viewersTab.send("chat", Map.of("id", second = UUID.randomUUID().toString(), "text", "Again"));
        adasTab.next("chat");
        viewersTab.next("chat");
        viewersTab.send("unchat", Map.of("id", second));
        assertThat(JsonPath.<String>read(adasTab.next("unchatted"), "$.id")).isEqualTo(second);

        // Kept when the board is opened again.
        Socket later = ada.socket(board);
        later.next("init");
        later.send("chat_more", Map.of());
        String page = later.next("chat_page");
        assertThat(JsonPath.<List<String>>read(page, "$.messages[*].id")).containsExactly(first);
        assertThat(JsonPath.<Boolean>read(page, "$.more")).isFalse();

        // The copy of a board has an empty chat.
        String copy = ada.post("/api/boards/" + board + "/duplicate", Map.of()).read("$.id");
        Socket copyTab = ada.socket(copy);
        copyTab.next("init");
        copyTab.send("chat_more", Map.of());
        assertThat(JsonPath.<List<Object>>read(copyTab.next("chat_page"), "$.messages")).isEmpty();
    }

    @Test
    void pagesGoBackAndUnreadCountsOthers() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        assertThat(grace).isNotNull();
        String board = createBoard(ada, "Long");
        share(ada, board, "grace@example.com", "editor");
        String adaId = idOf("ada@example.com");
        String graceId = idOf("grace@example.com");
        // 120 messages, one a second, every third by Ada.
        for (int i = 0; i < 120; i++) {
            this.jdbc.sql("""
                    INSERT INTO board_chat_messages (id, board_id, account_id, text, created_at)
                    VALUES (?, ?::uuid, ?::uuid, ?, timestamp '2026-01-01 10:00:00' + make_interval(secs => ?))
                    """).params(UUID.randomUUID(), board, i % 3 == 0 ? adaId : graceId, "m" + i, i).update();
        }
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.send("chat_more", Map.of());
        String newest = tab.next("chat_page");
        List<String> texts = JsonPath.read(newest, "$.messages[*].text");
        assertThat(texts).hasSize(50).startsWith("m70").endsWith("m119");
        assertThat(JsonPath.<Boolean>read(newest, "$.more")).isTrue();
        String oldestShown = JsonPath.read(newest, "$.messages[0].id");
        tab.send("chat_more", Map.of("before", oldestShown));
        String older = tab.next("chat_page");
        assertThat(JsonPath.<List<String>>read(older, "$.messages[*].text")).startsWith("m20").endsWith("m69");
        assertThat(JsonPath.<String>read(older, "$.before")).isEqualTo(oldestShown);
        tab.send("chat_more", Map.of("before", JsonPath.read(older, "$.messages[0].id")));
        String oldest = tab.next("chat_page");
        assertThat(JsonPath.<List<String>>read(oldest, "$.messages[*].text")).hasSize(20).startsWith("m0");
        assertThat(JsonPath.<Boolean>read(oldest, "$.more")).isFalse();

        // After m109 (10:01:49) came m110 to m119: Grace wrote 7 of them, Ada 3.
        long after = JsonPath.<Long>read(newest, "$.messages[39].at");
        tab.send("chat_unread", Map.of("after", after));
        assertThat(JsonPath.<Integer>read(tab.next("chat_unread"), "$.count")).isEqualTo(7);
    }

    @Test
    void whatIsNotAMessageIsRefusedAndTheSameMessageCountsOnce() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        tab.next("init");
        for (Map<String, Object> wrong : List.of(
                Map.<String, Object>of("id", UUID.randomUUID().toString(), "text", "   "),
                Map.<String, Object>of("id", UUID.randomUUID().toString(), "text", "x".repeat(1001)),
                Map.<String, Object>of("id", "42", "text", "Hi"))) {
            tab.send("chat", wrong);
            assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_chat");
        }
        String id = UUID.randomUUID().toString();
        tab.send("chat", Map.of("id", id, "text", "x".repeat(1000)));
        tab.next("chat");
        tab.send("chat", Map.of("id", id, "text", "x".repeat(1000)));
        assertThat(JsonPath.<List<String>>read(tab.next("chat"), "$.messages[*].id")).containsExactly(id);
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_chat_messages").query(Integer.class).single()).isOne();
    }

    @Test
    void tooManyMessagesAreRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Fast");
        Socket tab = ada.socket(board);
        tab.next("init");
        for (int i = 0; i < 10; i++) {
            tab.send("chat", Map.of("id", UUID.randomUUID().toString(), "text", "m" + i));
            tab.next("chat");
        }
        tab.send("chat", Map.of("id", UUID.randomUUID().toString(), "text", "one more"));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("chat_too_fast");
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_chat_messages").query(Integer.class).single())
            .isEqualTo(10);
    }

    @Test
    void guestsChatAndKeepTheirNameAfterTheLinkEnds() {
        Browser ada = signedIn("ada@example.com");
        assertThat(ada.put("/api/admin/settings", Map.of("guestLinks", true)).status()).isEqualTo(200);
        String board = createBoard(ada, "Workshop");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String url = ada.post("/api/boards/" + board + "/guest-links", Map.of("role", "viewer", "lifetime", "1d"))
            .read("$.url");
        String token = url.substring(url.lastIndexOf('/') + 1);
        Browser kim = browser();
        assertThat(kim.post("/api/guest/boards/" + token + "/join", Map.of("name", "Kim")).status()).isEqualTo(201);
        Socket kimsTab = kim.guestSocket(token);
        String guestId = JsonPath.read(kimsTab.next("init"), "$.you.guestId");
        adasTab.next("joined");

        String id = UUID.randomUUID().toString();
        kimsTab.send("chat", Map.of("id", id, "text", "Hello from the back row"));
        String chat = adasTab.next("chat");
        assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].name")).containsExactly("Kim");
        assertThat(JsonPath.<List<Boolean>>read(chat, "$.messages[*].guest")).containsExactly(true);
        assertThat(JsonPath.<List<String>>read(chat, "$.messages[*].writer")).containsExactly(guestId);
        kimsTab.next("chat");

        // The guest reads what members wrote.
        adasTab.send("chat", Map.of("id", UUID.randomUUID().toString(), "text", "Welcome"));
        kimsTab.next("chat");
        kimsTab.send("chat_more", Map.of());
        assertThat(JsonPath.<List<String>>read(kimsTab.next("chat_page"), "$.messages[*].text"))
            .containsExactly("Hello from the back row", "Welcome");

        // The link ends; the message stays with the name.
        String linkId = ada.get("/api/boards/" + board + "/guest-links").read("$.links[0].id");
        assertThat(ada.delete("/api/boards/" + board + "/guest-links/" + linkId).status()).isEqualTo(204);
        Socket again = ada.socket(board);
        again.next("init");
        again.send("chat_more", Map.of());
        String page = again.next("chat_page");
        assertThat(JsonPath.<List<String>>read(page, "$.messages[*].name"))
            .containsExactly("Kim", "Name of ada@example.com");
    }

    private void share(Browser owner, String board, String email, String role) {
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
    }
}
