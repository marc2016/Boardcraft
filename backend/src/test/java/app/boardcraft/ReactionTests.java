package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Reactions to sticky notes on the live connection of a board. */
class ReactionTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Test
    void editorsAndViewersReactAndEverybodySeesIt() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Votes", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Idea"));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        assertThat(JsonPath.<List<Object>>read(viewersTab.next("init"), "$.reactions")).isEmpty();

        long seq = adasTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));

        for (Socket tab : List.of(adasTab, viewersTab)) {
            String reactions = tab.next("reactions");
            assertThat(JsonPath.<String>read(reactions, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<List<String>>read(reactions, "$.reactions[*].element")).containsExactly(note);
            assertThat(JsonPath.<List<String>>read(reactions, "$.reactions[*].emoji")).containsExactly("thumbs-up");
            assertThat(JsonPath.<List<String>>read(reactions, "$.reactions[0].people[*].name"))
                .containsExactly("Name of ada@example.com");
        }
        assertThat(seq).isPositive();

        // A viewer reacts, too, and still changes nothing else.
        viewersTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));
        for (Socket tab : List.of(adasTab, viewersTab)) {
            assertThat(JsonPath.<List<String>>read(tab.next("reactions"), "$.reactions[0].people[*].accountId"))
                .containsExactly(idOf("ada@example.com"), idOf("viewer@example.com"));
        }
        viewersTab.put(note(note, 1, "Changed"));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");

        // Taking back.
        adasTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", false));
        assertThat(JsonPath.<List<String>>read(viewersTab.next("reactions"), "$.reactions[0].people[*].name"))
            .containsExactly("Name of viewer@example.com");

        // Kept when the board is opened again.
        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.reactions[*].emoji")).containsExactly("thumbs-up");
        assertThat(JsonPath.<List<String>>read(init, "$.reactions[0].people[*].name"))
            .containsExactly("Name of viewer@example.com");
    }

    @Test
    void theSameReactionCountsOnceAndOnlyTheSenderIsTold() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Votes");
        Socket tab = ada.socket(board);
        Socket other = ada.socket(board);
        other.next("init");
        String note = UUID.randomUUID().toString();
        tab.put(note(note, 1, "Idea"));
        other.next("elements");
        tab.send("react", Map.of("element", note, "emoji", "heart", "on", true));
        tab.next("reactions");
        other.next("reactions");

        long again = tab.send("react", Map.of("element", note, "emoji", "heart", "on", true));

        String answer = tab.next("reactions");
        assertThat(JsonPath.<Integer>read(answer, "$.seq")).isEqualTo((int) again);
        assertThat(JsonPath.<List<String>>read(answer, "$.reactions[0].people[*].name")).hasSize(1);
        assertThat(other.receives("reactions", A_MOMENT)).isFalse();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_reactions").query(Integer.class).single()).isOne();
    }

    @Test
    void reactionsAtTheSameMomentAreAllKept() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Votes", "grace@example.com", "editor");
        Socket adasTab = ada.socket(board);
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Idea"));
        gracesTab.next("elements");

        CompletableFuture.allOf(
                CompletableFuture.runAsync(
                        () -> adasTab.send("react", Map.of("element", note, "emoji", "party", "on", true))),
                CompletableFuture.runAsync(
                        () -> gracesTab.send("react", Map.of("element", note, "emoji", "party", "on", true))))
            .join();

        gracesTab.next("reactions");
        String last = gracesTab.next("reactions");
        assertThat(JsonPath.<List<String>>read(last, "$.reactions[0].people[*].name")).hasSize(2);
    }

    @Test
    void whatIsNotAReactionToANoteIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        tab.next("init");
        String note = UUID.randomUUID().toString();
        String shape = UUID.randomUUID().toString();
        tab.put(note(note, 1, "Idea"), Map.of("id", shape, "type", "shape", "z", 2, "data",
                Map.of("x", 0, "y", 0, "w", 100, "h", 60, "shape", "rectangle", "color", "ink", "fill", false,
                        "text", "")));
        tab.next("elements");

        long unknown = tab.send("react", Map.of("element", note, "emoji", "rocket", "on", true));
        String refused = tab.next("refused");
        assertThat(JsonPath.<String>read(refused, "$.code")).isEqualTo("invalid_reaction");
        assertThat(JsonPath.<Integer>read(refused, "$.seq")).isEqualTo((int) unknown);
        tab.send("react", Map.of("element", shape, "emoji", "heart", "on", true));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_reaction");
        tab.send("react", Map.of("element", "42", "emoji", "heart", "on", true));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_reaction");
        tab.send("react", Map.of("element", note, "emoji", "heart"));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_reaction");

        // A note that is gone: handled, nothing stored.
        tab.delete(note);
        tab.next("elements");
        long late = tab.send("react", Map.of("element", note, "emoji", "heart", "on", true));
        String answer = tab.next("reactions");
        assertThat(JsonPath.<Integer>read(answer, "$.seq")).isEqualTo((int) late);
        assertThat(JsonPath.<List<Object>>read(answer, "$.reactions[0].people")).isEmpty();

        assertThat(this.jdbc.sql("SELECT count(*) FROM element_reactions").query(Integer.class).single()).isZero();
    }

    @Test
    void anyEmojiOfTheSetIsAReactionAndChipsKeepTheOrderTheyWereGiven() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Any emoji");
        Socket tab = ada.socket(board);
        tab.next("init");
        String note = UUID.randomUUID().toString();
        tab.put(note(note, 1, "Idea"));
        tab.next("elements");

        for (String emoji : List.of("🚀", "thumbs-down", "🌮")) {
            tab.send("react", Map.of("element", note, "emoji", emoji, "on", true));
            assertThat(JsonPath.<List<String>>read(tab.next("reactions"), "$.reactions[*].emoji"))
                .containsExactly(emoji);
        }
        tab.send("react", Map.of("element", note, "emoji", "ab", "on", true));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_reaction");

        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.reactions[*].emoji"))
            .containsExactly("🚀", "thumbs-down", "🌮");
    }

    @Test
    void aNoteHoldsAtMostTwentyDifferentEmoji() {
        Browser ada = signedIn("ada@example.com");
        Browser ben = signedIn("ben@example.com");
        String board = sharedBoard(ada, "Many", "ben@example.com", "editor");
        Socket tab = ada.socket(board);
        tab.next("init");
        String note = UUID.randomUUID().toString();
        tab.put(note(note, 1, "Idea"));
        tab.next("elements");
        List<String> twenty = List.of("😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "🫠", "😉",
                "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚");
        for (String emoji : twenty) {
            tab.send("react", Map.of("element", note, "emoji", emoji, "on", true));
            tab.next("reactions");
        }

        long seq = tab.send("react", Map.of("element", note, "emoji", "🚀", "on", true));
        String refused = tab.next("refused");
        assertThat(JsonPath.<String>read(refused, "$.code")).isEqualTo("too_many_reactions");
        assertThat(JsonPath.<Integer>read(refused, "$.seq")).isEqualTo((int) seq);

        // Joining an emoji the note already has still works.
        Socket bens = ben.socket(board);
        bens.next("init");
        bens.send("react", Map.of("element", note, "emoji", "😀", "on", true));
        assertThat(JsonPath.<List<String>>read(bens.next("reactions"), "$.reactions[0].people[*].name"))
            .hasSize(2);
        assertThat(this.jdbc.sql("SELECT count(DISTINCT emoji) FROM element_reactions").query(Integer.class).single())
            .isEqualTo(20);
    }

    @Test
    void aDuplicateGetsTheReactionsAndARestoredNoteGetsThemBack() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Votes", "grace@example.com", "editor");
        Socket adasTab = ada.socket(board);
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Idea"));
        adasTab.next("elements");
        gracesTab.next("elements");
        gracesTab.send("react", Map.of("element", note, "emoji", "thumbs-up", "on", true));
        adasTab.next("reactions");
        gracesTab.next("reactions");

        // Duplicated: the copy has the reactions.
        String copy = UUID.randomUUID().toString();
        Map<String, Object> duplicate = new HashMap<>(note(copy, 2, "Idea"));
        duplicate.put("copyOf", note);
        adasTab.put(duplicate);
        assertThat(JsonPath.<List<String>>read(adasTab.next("elements"), "$.elements[*].id")).containsExactly(copy);
        String brought = gracesTab.next("reactions");
        assertThat(JsonPath.<List<String>>read(brought, "$.reactions[*].element")).containsExactly(copy);
        assertThat(JsonPath.<List<String>>read(brought, "$.reactions[0].people[*].name"))
            .containsExactly("Name of grace@example.com");

        // Without copyOf, or put again, nothing is copied.
        String plain = UUID.randomUUID().toString();
        adasTab.put(note(plain, 3, "Idea"));
        adasTab.next("elements");
        adasTab.put(duplicate);
        adasTab.next("elements");
        assertThat(gracesTab.receives("reactions", A_MOMENT)).isFalse();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_reactions").query(Integer.class).single())
            .isEqualTo(2);

        // The copy is on its own: taking back on it leaves the original.
        gracesTab.send("react", Map.of("element", copy, "emoji", "thumbs-up", "on", false));
        gracesTab.next("reactions");
        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.reactions[*].element")).containsExactly(note);

        // Deleted: the reactions are not sent with the board; undone: they come back.
        adasTab.delete(note);
        adasTab.next("elements");
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.reactions")).isEmpty();
        Map<String, Object> restored = new HashMap<>(note(note, 1, "Idea"));
        restored.put("restore", true);
        adasTab.put(restored);
        assertThat(JsonPath.<List<String>>read(lastOf(gracesTab, "reactions"), "$.reactions[*].element"))
            .containsExactly(note);
    }

    @Test
    void reactionsStayWithRemovedMembersAndGoWithDeletedAccounts() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Votes", "grace@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Idea"));
        adasTab.next("elements");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        gracesTab.send("react", Map.of("element", note, "emoji", "laugh", "on", true));
        adasTab.next("reactions");

        ada.delete("/api/boards/" + board + "/members/" + idOf("grace@example.com"));
        assertThat(JsonPath.<List<String>>read(ada.socket(board).next("init"), "$.reactions[0].people[*].name"))
            .containsExactly("Name of grace@example.com");

        this.jdbc.sql("DELETE FROM accounts WHERE id = ?").param(UUID.fromString(idOf("grace@example.com"))).update();
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.reactions")).isEmpty();
    }

    /** A board of the owner with one more member. */
    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    /** The latest message of a type that has arrived or arrives within a moment. */
    private static String lastOf(Socket socket, String type) {
        String last = socket.next(type);
        while (socket.receives(type, A_MOMENT)) {
            last = socket.next(type);
        }
        return last;
    }

    private static Map<String, Object> note(String id, double z, String text) {
        return Map.of("id", id, "type", "note", "z", z, "data",
                Map.of("x", 100, "y", 80, "w", 160, "h", 160, "color", "yellow", "text", text));
    }
}
