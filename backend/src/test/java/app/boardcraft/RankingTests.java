package app.boardcraft;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Rankings (#391): a shared list sorted one entry at a time, and own orders, one per person. */
class RankingTests extends IntegrationTest {

    private final String ranking = UUID.randomUUID().toString();

    private final List<String> ids = List.of(UUID.randomUUID().toString(), UUID.randomUUID().toString(),
            UUID.randomUUID().toString(), UUID.randomUUID().toString());

    @Test
    void movesOfDifferentEntriesByTwoPeopleBothTakeEffect() {
        Browser ada = signedIn("ada@example.com");
        Browser bob = signedIn("bob@example.com");
        String board = sharedBoard(ada, "Prio", "bob@example.com", "editor");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        adasTab.put(ranking(100, Map.of()));
        adasTab.next("elements");
        Socket bobsTab = bob.socket(board);
        bobsTab.next("init");

        // Ada moves C to the top; Bob, who has not seen it yet, moves D before B (after A).
        adasTab.send("ranking", Map.of("element", this.ranking, "op",
                move(this.ids.get(2), null)));
        adasTab.next("elements");
        bobsTab.send("ranking", Map.of("element", this.ranking, "op",
                move(this.ids.get(3), this.ids.get(0))));
        String last = bobsTab.next("elements");
        while (JsonPath.<List<String>>read(last, "$.elements[0].data.entries[*].text").get(2).equals("B")) {
            last = bobsTab.next("elements");
        }

        assertThat(JsonPath.<List<String>>read(last, "$.elements[0].data.entries[*].text"))
            .containsExactly("C", "A", "D", "B");
    }

    @Test
    void ownOrdersAreKeyedPerPersonNamedOnlyOnANamedRankingAndAnonymousInTheHistory() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Prio");
        Socket tab = ada.socket(board);
        String voter = JsonPath.read(tab.next("init"), "$.voter");
        tab.put(ranking(100, Map.of("own", true)));
        tab.next("elements");
        List<String> reversed = new ArrayList<>(this.ids);
        java.util.Collections.reverse(reversed);
        tab.send("ranking", Map.of("element", this.ranking, "op", Map.of("op", "rank", "order", reversed)));
        String anonymous = tab.next("elements");
        tab.put(ranking(100, Map.of("own", true, "named", true)));
        tab.next("elements");
        tab.send("ranking", Map.of("element", this.ranking, "op", Map.of("op", "rank", "order", this.ids)));
        String named = tab.next("elements");

        assertThat(JsonPath.<List<String>>read(anonymous, "$.elements[0].data.ranks[*].key"))
            .containsExactly(key(voter, this.ranking));
        assertThat(JsonPath.<List<String>>read(anonymous, "$.elements[0].data.ranks[0].order"))
            .containsExactlyElementsOf(reversed);
        assertThat(anonymous).doesNotContain("\"name\"");
        assertThat(JsonPath.<List<Object>>read(named, "$.elements[0].data.ranks")).hasSize(1);
        assertThat(JsonPath.<String>read(named, "$.elements[0].data.ranks[0].name")).isNotBlank();
        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=4");
        assertThat(page.<String>read("$.steps[1].by")).isNull();
        assertThat(page.<String>read("$.steps[3].by")).isEqualTo(idOf("ada@example.com"));

        tab.send("ranking", Map.of("element", this.ranking, "op", Map.of("op", "unrank")));
        assertThat(JsonPath.<List<Object>>read(tab.next("elements"), "$.elements[0].data.ranks")).isEmpty();
    }

    @Test
    void aPutKeepsEntriesAndOrdersACopyStartsWithoutOrders() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Prio");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(ranking(100, Map.of("own", true)));
        tab.next("elements");
        tab.send("ranking", Map.of("element", this.ranking, "op", Map.of("op", "rank", "order", this.ids)));
        tab.next("elements");
        tab.send("ranking", Map.of("element", this.ranking, "op", Map.of("op", "remove", "entry", this.ids.get(0))));
        String removed = tab.next("elements");
        // An own order loses the entry that is gone.
        assertThat(JsonPath.<List<String>>read(removed, "$.elements[0].data.ranks[0].order"))
            .containsExactlyElementsOf(this.ids.subList(1, 4));

        tab.put(ranking(400, Map.of("own", true)));
        String moved = tab.next("elements");
        assertThat(JsonPath.<Double>read(moved, "$.elements[0].data.x")).isEqualTo(400.0);
        assertThat(JsonPath.<List<String>>read(moved, "$.elements[0].data.entries[*].text"))
            .containsExactly("B", "C", "D");
        assertThat(JsonPath.<List<Object>>read(moved, "$.elements[0].data.ranks")).hasSize(1);

        Map<String, Object> copy = new HashMap<>(ranking(600, Map.of("own", true)));
        copy.put("id", UUID.randomUUID().toString());
        @SuppressWarnings("unchecked")
        Map<String, Object> data = new HashMap<>((Map<String, Object>) copy.get("data"));
        data.put("ranks", List.of(Map.of("key", "a".repeat(32), "order", this.ids)));
        copy.put("data", data);
        tab.put(copy);
        String copied = tab.next("elements");
        assertThat(JsonPath.<List<String>>read(copied, "$.elements[0].data.entries[*].text"))
            .containsExactly("A", "B", "C", "D");
        assertThat(JsonPath.<List<Object>>read(copied, "$.elements[0].data.ranks")).isEmpty();
    }

    @Test
    void aFrozenRankingTakesNothingALockedOneIsStillSorted() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Prio");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(ranking(100, Map.of("locked", true)));
        tab.next("elements");
        tab.send("ranking", Map.of("element", this.ranking, "op",
                move(this.ids.get(3), null)));
        assertThat(JsonPath.<String>read(tab.next("elements"), "$.elements[0].data.entries[0].text"))
            .isEqualTo("D");
        tab.send("ranking", Map.of("element", this.ranking, "op",
                Map.of("op", "text", "entry", this.ids.get(0), "text", "X")));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("locked");

        String frozen = UUID.randomUUID().toString();
        Map<String, Object> other = new HashMap<>(ranking(500, Map.of("frozen", true)));
        other.put("id", frozen);
        tab.put(other);
        tab.next("elements");
        tab.send("ranking", Map.of("element", frozen, "op", move(this.ids.get(0), null)));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("frozen");
        tab.send("ranking", Map.of("element", frozen, "op", Map.of("op", "shout")));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("frozen");
    }

    @Test
    void aViewerCannotSortAndNonsenseIsRefused() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Prio", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        adasTab.put(ranking(100, Map.of()));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");

        viewersTab.send("ranking", Map.of("element", this.ranking, "op",
                move(this.ids.get(1), null)));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        adasTab.send("ranking", Map.of("element", this.ranking, "op", Map.of("op", "shout")));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_ranking");
        adasTab.send("ranking", Map.of("element", this.ranking, "op",
                Map.of("op", "rank", "order", List.of(this.ids.get(0), this.ids.get(0)))));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_ranking");
    }

    /** A move of an entry after another, or first for null, which {@link Map#of} does not take. */
    private static Map<String, Object> move(String entry, String after) {
        Map<String, Object> op = new HashMap<>();
        op.put("op", "move");
        op.put("entry", entry);
        op.put("after", after);
        return op;
    }

    private Map<String, Object> ranking(int x, Map<String, Object> flags) {
        List<Map<String, Object>> entries = new ArrayList<>();
        String[] texts = { "A", "B", "C", "D" };
        for (int i = 0; i < 4; i++) {
            entries.add(Map.of("id", this.ids.get(i), "text", texts[i]));
        }
        Map<String, Object> data = new HashMap<>(Map.of("x", x, "y", 80, "w", 280, "color", "blue", "title", "Prio",
                "top", 3, "entries", entries, "ranks", List.of()));
        data.putAll(flags);
        return Map.of("id", this.ranking, "type", "ranking", "z", 1, "data", data);
    }

    /** The key of a person's own order on a ranking, as browsers compute it. */
    private static String key(String voter, String element) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest((voter + ":" + element).getBytes(StandardCharsets.UTF_8));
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
