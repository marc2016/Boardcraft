package app.boardcraft;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Polls (#386): everybody has one vote per poll, which only they change, named or anonymous. */
class PollTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private final String poll = UUID.randomUUID().toString();

    @Test
    void everybodyChangesOnlyTheirOwnVote() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = sharedBoard(ada, "Retro", "bob@example.com", "editor");
        Socket adasTab = ada.socket(board);
        String adasVoter = JsonPath.read(adasTab.next("init"), "$.voter");
        adasTab.put(poll(100, Map.of(), List.of()));
        adasTab.next("elements");
        Socket bobsTab = bob.socket(board);
        String bobsVoter = JsonPath.read(bobsTab.next("init"), "$.voter");

        adasTab.send("poll", set("yes"));
        adasTab.next("elements");
        bobsTab.next("elements");
        bobsTab.send("poll", set("no"));
        bobsTab.next("elements");
        adasTab.next("elements");
        adasTab.send("poll", set("no"));
        String last = adasTab.next("elements");

        assertThat(JsonPath.<List<String>>read(last, "$.elements[0].data.votes[*].key"))
            .containsExactly(key(adasVoter, this.poll), key(bobsVoter, this.poll));
        assertThat(JsonPath.<List<String>>read(last, "$.elements[0].data.votes[*].choices[0]"))
            .containsExactly("no", "no");
        assertThat(last).doesNotContain("\"name\"");

        bobsTab.next("elements");
        bobsTab.send("poll", Map.of("element", this.poll, "op", Map.of("op", "unset")));
        assertThat(JsonPath.<List<String>>read(bobsTab.next("elements"), "$.elements[0].data.votes[*].key"))
            .containsExactly(key(adasVoter, this.poll));
    }

    @Test
    void severalAnswersOnlyWhereAllowedAndNoVotesOnAClosedPoll() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(poll(100, Map.of(), List.of()));
        tab.next("elements");

        tab.send("poll", set("yes", "no"));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_poll");
        tab.send("poll", set("maybe"));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_poll");

        tab.put(poll(100, Map.of("multi", true), List.of()));
        tab.next("elements");
        tab.send("poll", set("yes", "no"));
        assertThat(JsonPath.<List<String>>read(tab.next("elements"), "$.elements[0].data.votes[0].choices"))
            .containsExactly("yes", "no");

        // Back to one answer: the stored vote keeps its first choice.
        tab.put(poll(100, Map.of("closed", true), List.of()));
        assertThat(JsonPath.<List<String>>read(tab.next("elements"), "$.elements[0].data.votes[0].choices"))
            .containsExactly("yes");
        tab.send("poll", set("no"));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("closed");
        tab.send("poll", Map.of("element", this.poll, "op", Map.of("op", "unset")));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("closed");
        // Starting again works on a closed poll.
        tab.send("poll", Map.of("element", this.poll, "op", Map.of("op", "clear")));
        assertThat(JsonPath.<List<Object>>read(tab.next("elements"), "$.elements[0].data.votes")).isEmpty();
    }

    @Test
    void removingAnAnswerDropsItsVotesAndACopyStartsEmpty() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        String voter = JsonPath.read(tab.next("init"), "$.voter");
        tab.put(poll(100, Map.of(), List.of()));
        tab.next("elements");
        tab.send("poll", set("no"));
        tab.next("elements");

        // A move keeps the stored vote, whatever votes are sent.
        tab.put(poll(400, Map.of(), List.of(Map.of("key", "a".repeat(32), "choices", List.of("yes")))));
        String moved = tab.next("elements");
        assertThat(JsonPath.<List<String>>read(moved, "$.elements[0].data.votes[*].key"))
            .containsExactly(key(voter, this.poll));

        String copy = UUID.randomUUID().toString();
        Map<String, Object> copied = new HashMap<>(poll(600, Map.of(), List.of()));
        copied.put("id", copy);
        tab.put(copied);
        assertThat(JsonPath.<List<Object>>read(tab.next("elements"), "$.elements[0].data.votes")).isEmpty();

        Map<String, Object> data = new HashMap<>(Map.of("x", 400, "y", 80, "w", 320, "h", 200, "question", "Go?",
                "options", List.of(Map.of("id", "yes", "text", "Yes"), Map.of("id", "later", "text", "Later")),
                "votes", List.of()));
        tab.put(Map.of("id", this.poll, "type", "poll", "z", 1, "data", data));
        assertThat(JsonPath.<List<Object>>read(tab.next("elements"), "$.elements[0].data.votes")).isEmpty();
    }

    @Test
    void aNamedPollWritesTheNameAndTheHistoryNamesNobodyOnAnAnonymousOne() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(poll(100, Map.of("named", true), List.of()));
        tab.next("elements");
        tab.send("poll", set("yes"));
        String named = tab.next("elements");
        tab.put(poll(100, Map.of(), List.of()));
        tab.next("elements");
        tab.send("poll", set("no"));
        tab.next("elements");

        assertThat(JsonPath.<String>read(named, "$.elements[0].data.votes[0].name")).isNotBlank();
        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=4");
        assertThat(page.<String>read("$.steps[1].by")).isEqualTo(idOf("ada@example.com"));
        assertThat(page.<String>read("$.steps[3].by")).isNull();
        assertThat(page.<String>read("$.steps[3].guest")).isNull();
    }

    @Test
    void aViewerCannotVoteAndALockedPollIsNotCleared() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Retro", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        adasTab.put(poll(100, Map.of("locked", true), List.of()));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");

        viewersTab.send("poll", set("yes"));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();

        adasTab.send("poll", set("yes"));
        assertThat(JsonPath.<List<String>>read(adasTab.next("elements"), "$.elements[0].data.votes[0].choices"))
            .containsExactly("yes");
        adasTab.send("poll", Map.of("element", this.poll, "op", Map.of("op", "clear")));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("locked");
        adasTab.send("poll", Map.of("element", this.poll, "op", Map.of("op", "shout")));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_poll");
    }

    private Map<String, Object> set(String... choices) {
        return Map.of("element", this.poll, "op", Map.of("op", "set", "choices", List.of(choices)));
    }

    private Map<String, Object> poll(int x, Map<String, Object> flags, List<Map<String, Object>> votes) {
        Map<String, Object> data = new HashMap<>(Map.of("x", x, "y", 80, "w", 320, "h", 200, "question", "Go?",
                "options", List.of(Map.of("id", "yes", "text", "Yes"), Map.of("id", "no", "text", "No")), "votes",
                votes));
        data.putAll(flags);
        return Map.of("id", this.poll, "type", "poll", "z", 1, "data", data);
    }

    private static String key(String voter, String poll) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest((voter + ":" + poll).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 32);
        }
        catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
