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

/** Breakout rooms (#270) on the live connection of a board. */
class BreakoutTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Test
    void theFacilitatorAssignsStartsAndBringsEverybodyBack() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Workshop", "grace@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String one = UUID.randomUUID().toString();
        String two = UUID.randomUUID().toString();
        adasTab.put(room(one, 0, "Room 1"), room(two, 1000, "Room 2"));
        adasTab.next("elements");
        Socket gracesTab = grace.socket(board);
        assertThat(JsonPath.<Object>read(gracesTab.next("init"), "$.breakout")).isNull();
        String grace_ = idOf("grace@example.com");

        long seq = adasTab.send("breakout", Map.of("action", "assign", "person", grace_, "room", two));

        String own = adasTab.next("breakout");
        assertThat(JsonPath.<Integer>read(own, "$.seq")).isEqualTo((int) seq);
        String assigned = gracesTab.next("breakout");
        assertThat(JsonPath.<String>read(assigned, "$.breakout.state")).isEqualTo("assigning");
        assertThat(JsonPath.<List<String>>read(assigned, "$.breakout.rooms")).containsExactly(two);
        assertThat(JsonPath.<List<String>>read(assigned, "$.breakout.members[*].person")).containsExactly(grace_);
        assertThat(JsonPath.<List<String>>read(assigned, "$.breakout.members[*].name"))
            .containsExactly("Name of grace@example.com");

        // A viewer changes nothing.
        gracesTab.send("breakout", Map.of("action", "assign", "person", grace_, "room", one));
        assertThat(JsonPath.<String>read(gracesTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("breakout", A_MOMENT)).isFalse();

        // Start with ten minutes: the board timer runs.
        adasTab.send("breakout", Map.of("action", "start", "seconds", 600, "rooms", List.of(one, two)));
        assertThat(JsonPath.<Integer>read(gracesTab.next("timer"), "$.timer.durationMs")).isEqualTo(600_000);
        String started = gracesTab.next("breakout");
        assertThat(JsonPath.<String>read(started, "$.breakout.state")).isEqualTo("running");
        assertThat(JsonPath.<List<String>>read(started, "$.breakout.rooms")).containsExactly(one, two);
        String run = JsonPath.read(started, "$.breakout.timerRun");
        assertThat(this.jdbc.sql("SELECT run_id::text FROM board_timers").query(String.class).single()).isEqualTo(run);
        adasTab.next("timer");
        adasTab.next("breakout");

        // Kept when the board is opened again.
        String init = grace.socket(board).next("init");
        assertThat(JsonPath.<String>read(init, "$.breakout.state")).isEqualTo("running");
        assertThat(JsonPath.<List<String>>read(init, "$.breakout.members[*].room")).containsExactly(two);

        // A second start is refused.
        adasTab.send("breakout", Map.of("action", "start", "seconds", 0));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("breakout_running");
        adasTab.next("breakout");

        // Bring everybody back: the timer stops, everybody gets the view.
        adasTab.send("breakout", Map.of("action", "end", "view", Map.of("x", 10, "y", 20, "w", 800, "h", 600)));
        assertThat(JsonPath.<Object>read(gracesTab.next("timer"), "$.timer")).isNull();
        String ended = gracesTab.next("breakout");
        assertThat(JsonPath.<Object>read(ended, "$.breakout")).isNull();
        assertThat(JsonPath.<Double>read(ended, "$.back.w")).isEqualTo(800.0);
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_breakouts").query(Integer.class).single()).isZero();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_breakout_members").query(Integer.class).single())
            .isZero();
    }

    @Test
    void shuffleSpreadsEverybodyButTheFacilitatorEvenly() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        List<String> rooms = List.of(UUID.randomUUID().toString(), UUID.randomUUID().toString(),
                UUID.randomUUID().toString());
        adasTab.put(room(rooms.get(0), 0, "A"), room(rooms.get(1), 1000, "B"), room(rooms.get(2), 2000, "C"));
        adasTab.next("elements");
        for (int i = 0; i < 7; i++) {
            String email = "p" + i + "@example.com";
            Browser person = signedIn(email);
            assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", email, "role", "editor"))
                .status()).isEqualTo(201);
            person.socket(board).next("init");
        }

        adasTab.send("breakout", Map.of("action", "shuffle", "rooms", rooms));

        String shuffled = adasTab.next("breakout");
        List<String> placed = JsonPath.read(shuffled, "$.breakout.members[*].person");
        assertThat(placed).hasSize(7).doesNotContain(idOf("ada@example.com"));
        Map<String, Integer> counts = new HashMap<>();
        JsonPath.<List<String>>read(shuffled, "$.breakout.members[*].room")
            .forEach((room) -> counts.merge(room, 1, Integer::sum));
        assertThat(counts.values()).containsExactlyInAnyOrder(3, 2, 2);
    }

    @Test
    void aLateComerGoesToTheEmptiestRoomAndADeletedRoomFreesItsPeople() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser kim = signedIn("kim@example.com");
        String board = createBoard(ada, "Workshop");
        for (String email : List.of("grace@example.com", "kim@example.com")) {
            assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", email, "role", "editor"))
                .status()).isEqualTo(201);
        }
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String one = UUID.randomUUID().toString();
        String two = UUID.randomUUID().toString();
        adasTab.put(room(one, 0, "Room 1"), room(two, 1000, "Room 2"));
        adasTab.next("elements");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        adasTab.send("breakout", Map.of("action", "assign", "person", idOf("grace@example.com"), "room", one));
        adasTab.next("breakout");
        adasTab.send("breakout", Map.of("action", "start", "seconds", 0, "rooms", List.of(one, two)));
        adasTab.next("breakout");
        String started = gracesTab.next("breakout");
        gracesTab.next("breakout");
        assertThat(JsonPath.<Object>read(started, "$.breakout.timerRun")).isNull();

        // Kim comes late and goes to room 2, which has nobody.
        String init = kim.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.breakout.members[*].room")).containsExactly(one, two);
        String told = adasTab.next("breakout");
        assertThat(JsonPath.<List<String>>read(told, "$.breakout.members[*].person"))
            .containsExactly(idOf("grace@example.com"), idOf("kim@example.com"));

        // The facilitator who started it is no late comer when opening another tab.
        ada.socket(board).next("init");
        assertThat(gracesTab.receives("breakout", A_MOMENT)).isTrue();
        gracesTab.next("breakout");
        assertThat(gracesTab.receives("breakout", A_MOMENT)).isFalse();

        // Room 2 is deleted: Kim is no longer placed.
        adasTab.delete(two);
        String freed = gracesTab.next("breakout");
        assertThat(JsonPath.<List<String>>read(freed, "$.breakout.members[*].person"))
            .containsExactly(idOf("grace@example.com"));
        assertThat(JsonPath.<List<String>>read(freed, "$.breakout.rooms")).containsExactly(one);
    }

    @Test
    void twoStartsAtOnceRunOneBreakout() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Workshop");
        assertThat(ada.post("/api/boards/" + board + "/members",
                Map.of("email", "grace@example.com", "role", "editor")).status()).isEqualTo(201);
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String one = UUID.randomUUID().toString();
        adasTab.put(room(one, 0, "Room 1"));
        adasTab.next("elements");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        adasTab.send("breakout", Map.of("action", "assign", "person", idOf("grace@example.com"), "room", one));
        adasTab.next("breakout");
        gracesTab.next("breakout");

        CompletableFuture
            .allOf(CompletableFuture.runAsync(() -> adasTab.send("breakout", Map.of("action", "start", "seconds", 300))),
                    CompletableFuture
                        .runAsync(() -> gracesTab.send("breakout", Map.of("action", "start", "seconds", 600))))
            .join();

        boolean adaRefused = adasTab.receives("refused", Duration.ofSeconds(2));
        Socket loser = adaRefused ? adasTab : gracesTab;
        assertThat(JsonPath.<String>read(loser.next("refused"), "$.code")).isEqualTo("breakout_running");
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_timers").query(Integer.class).single()).isOne();
    }

    @Test
    void whatIsNotABreakoutCommandIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        tab.next("init");
        String shape = UUID.randomUUID().toString();
        tab.put(Map.of("id", shape, "type", "shape", "z", 1, "data", Map.of("x", 0, "y", 0, "w", 100, "h", 100,
                "shape", "rectangle", "color", "blue", "fill", true, "text", "")));
        tab.next("elements");
        String ada_ = idOf("ada@example.com");

        for (Map<String, Object> command : List.<Map<String, Object>>of(Map.of("action", "dance"),
                Map.of("action", "assign", "person", ada_, "room", shape),
                Map.of("action", "assign", "person", UUID.randomUUID().toString(), "room", shape),
                Map.of("action", "shuffle", "rooms", List.of(shape)), Map.of("action", "shuffle", "rooms", List.of()),
                Map.of("action", "start", "seconds", 61))) {
            tab.send("breakout", command);
            assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).as(command.toString())
                .isEqualTo("invalid_breakout");
        }
        tab.send("breakout", Map.of("action", "start", "seconds", 0));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("breakout_empty");
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_breakouts").query(Integer.class).single()).isZero();
    }

    @Test
    void aBreakoutIsForgottenAfterTwelveHours() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = createBoard(ada, "Workshop");
        assertThat(ada.post("/api/boards/" + board + "/members",
                Map.of("email", "grace@example.com", "role", "viewer")).status()).isEqualTo(201);
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String one = UUID.randomUUID().toString();
        adasTab.put(room(one, 0, "Room 1"));
        adasTab.next("elements");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        adasTab.send("breakout", Map.of("action", "assign", "person", idOf("grace@example.com"), "room", one));
        adasTab.next("breakout");
        adasTab.send("breakout", Map.of("action", "start", "seconds", 0));
        adasTab.next("breakout");
        adasTab.close();
        gracesTab.close();
        this.clock.advance(Duration.ofHours(13));

        for (int i = 0; i < 50; i++) {
            Socket probe = ada.socket(board);
            String init = probe.next("init");
            probe.close();
            if (JsonPath.<Object>read(init, "$.breakout") == null) {
                return;
            }
            try {
                Thread.sleep(200);
            }
            catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            }
        }
        throw new AssertionError("The breakout was not forgotten");
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    private static Map<String, Object> room(String id, double x, String name) {
        return Map.of("id", id, "type", "room", "z", 0, "data",
                Map.of("x", x, "y", 0, "w", 800, "h", 600, "label", name, "color", "blue"));
    }
}
