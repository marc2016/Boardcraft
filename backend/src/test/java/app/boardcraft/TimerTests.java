package app.boardcraft;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.whiteboard.BoardTimers;

import static org.assertj.core.api.Assertions.assertThat;

/** The countdown for a whole board on its live connection. */
class TimerTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Autowired
    BoardTimers timers;

    @Test
    void editorsControlTheTimerAndEverybodySeesIt() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Workshop", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket viewersTab = viewer.socket(board);
        String init = viewersTab.next("init");
        assertThat(JsonPath.<Object>read(init, "$.timer")).isNull();
        assertThat(JsonPath.<Long>read(init, "$.now")).isPositive();

        long seq = adasTab.send("timer", Map.of("action", "start", "seconds", 300));

        String run = null;
        for (Socket tab : List.of(adasTab, viewersTab)) {
            String timer = tab.next("timer");
            assertThat(JsonPath.<Integer>read(timer, "$.seq")).isEqualTo((int) seq);
            assertThat(JsonPath.<String>read(timer, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<String>read(timer, "$.timer.state")).isEqualTo("running");
            assertThat(JsonPath.<Integer>read(timer, "$.timer.durationMs")).isEqualTo(300_000);
            assertThat(JsonPath.<Integer>read(timer, "$.timer.remainingMs")).isEqualTo(300_000);
            long now = JsonPath.<Long>read(timer, "$.now");
            assertThat(JsonPath.<Long>read(timer, "$.timer.endsAt")).isEqualTo(now + 300_000);
            assertThat(JsonPath.<String>read(timer, "$.timer.startedBy.name")).isEqualTo("Name of ada@example.com");
            run = JsonPath.read(timer, "$.timer.run");
        }
        assertThat(seq).isPositive();

        // A viewer changes nothing.
        viewersTab.send("timer", Map.of("action", "pause", "run", run));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("timer", A_MOMENT)).isFalse();

        // Pause, a minute, resume.
        this.clock.advance(Duration.ofSeconds(108));
        adasTab.send("timer", Map.of("action", "pause", "run", run));
        String paused = viewersTab.next("timer");
        assertThat(JsonPath.<String>read(paused, "$.timer.state")).isEqualTo("paused");
        assertThat(JsonPath.<Integer>read(paused, "$.timer.remainingMs")).isBetween(191_000, 192_000);
        assertThat(JsonPath.<Object>read(paused, "$.timer.endsAt")).isNull();
        adasTab.next("timer");

        adasTab.send("timer", Map.of("action", "add", "run", run));
        assertThat(JsonPath.<Integer>read(viewersTab.next("timer"), "$.timer.remainingMs")).isBetween(251_000,
                252_000);
        adasTab.next("timer");

        this.clock.advance(Duration.ofMinutes(10));
        adasTab.send("timer", Map.of("action", "resume", "run", run));
        String resumed = viewersTab.next("timer");
        assertThat(JsonPath.<String>read(resumed, "$.timer.state")).isEqualTo("running");
        assertThat(JsonPath.<Integer>read(resumed, "$.timer.remainingMs")).isBetween(251_000, 252_000);
        adasTab.next("timer");

        // Somebody who comes later sees the same.
        String late = ada.socket(board).next("init");
        assertThat(JsonPath.<String>read(late, "$.timer.run")).isEqualTo(run);
        assertThat(JsonPath.<String>read(late, "$.timer.state")).isEqualTo("running");

        // Stop.
        adasTab.send("timer", Map.of("action", "stop", "run", run));
        assertThat(JsonPath.<Object>read(viewersTab.next("timer"), "$.timer")).isNull();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_timers").query(Integer.class).single()).isZero();
        assertThat(JsonPath.<Object>read(ada.socket(board).next("init"), "$.timer")).isNull();
    }

    @Test
    void onlyOneTimerRunsAndStaleCommandsChangeNothing() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Workshop", "grace@example.com", "editor");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");

        CompletableFuture
            .allOf(CompletableFuture.runAsync(() -> adasTab.send("timer", Map.of("action", "start", "seconds", 60))),
                    CompletableFuture
                        .runAsync(() -> gracesTab.send("timer", Map.of("action", "start", "seconds", 180))))
            .join();

        String refusedTab = adasTab.receives("refused", Duration.ofSeconds(2)) ? "ada" : "grace";
        Socket loser = "ada".equals(refusedTab) ? adasTab : gracesTab;
        assertThat(JsonPath.<String>read(loser.next("refused"), "$.code")).isEqualTo("timer_exists");
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_timers").query(Integer.class).single()).isOne();
        String run = this.jdbc.sql("SELECT run_id::text FROM board_timers").query(String.class).single();

        // A command for an earlier timer: the sender is told the current one, the others nothing.
        adasTab.next("timer");
        gracesTab.next("timer");
        lastOf(loser);
        long seq = adasTab.send("timer", Map.of("action", "pause", "run", "00000000-0000-0000-0000-000000000001"));
        String answer = adasTab.next("timer");
        assertThat(JsonPath.<Integer>read(answer, "$.seq")).isEqualTo((int) seq);
        assertThat(JsonPath.<String>read(answer, "$.timer.run")).isEqualTo(run);
        assertThat(JsonPath.<String>read(answer, "$.timer.state")).isEqualTo("running");
        assertThat(gracesTab.receives("timer", A_MOMENT)).isFalse();
    }

    @Test
    void whatIsNotATimerCommandIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        tab.next("init");

        for (Map<String, Object> command : List.<Map<String, Object>>of(Map.of("action", "start", "seconds", 4),
                Map.of("action", "start", "seconds", 3 * 3600 + 1), Map.of("action", "start", "seconds", "60"),
                Map.of("action", "start"), Map.of("action", "rewind", "run", "x"),
                Map.of("action", "pause", "run", "x"))) {
            tab.send("timer", command);
            assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).as(command.toString())
                .isEqualTo("invalid_timer");
        }
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_timers").query(Integer.class).single()).isZero();

        // No more than three hours left.
        tab.send("timer", Map.of("action", "start", "seconds", 3 * 3600));
        String run = JsonPath.read(tab.next("timer"), "$.timer.run");
        tab.send("timer", Map.of("action", "add", "run", run));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_timer");
    }

    @Test
    void theTimerIsNoWorkOnTheBoard() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        String before = ada.get("/api/boards/" + board).read("$.lastEditedAt");
        this.clock.advance(Duration.ofHours(1));
        Socket tab = ada.socket(board);
        tab.next("init");

        tab.send("timer", Map.of("action", "start", "seconds", 60));
        String run = JsonPath.read(tab.next("timer"), "$.timer.run");
        tab.send("timer", Map.of("action", "stop", "run", run));
        tab.next("timer");

        assertThat(ada.get("/api/boards/" + board).<String>read("$.lastEditedAt")).isEqualTo(before);
    }

    @Test
    void everybodyIsToldOfTheEndAndTheTimerIsForgottenAnHourLater() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        Socket other = ada.socket(board);
        other.next("init");
        tab.send("timer", Map.of("action", "start", "seconds", 30));
        String run = JsonPath.read(tab.next("timer"), "$.timer.run");
        other.next("timer");

        this.clock.advance(Duration.ofSeconds(30));

        for (Socket socket : List.of(tab, other)) {
            String ended = socket.next("timer");
            assertThat(JsonPath.<String>read(ended, "$.timer.state")).isEqualTo("ended");
            assertThat(JsonPath.<Integer>read(ended, "$.timer.remainingMs")).isZero();
            assertThat(JsonPath.<Map<String, Object>>read(ended, "$")).doesNotContainKey("by");
        }
        // Told once.
        assertThat(tab.receives("timer", Duration.ofMillis(1500))).isFalse();
        assertThat(JsonPath.<String>read(ada.socket(board).next("init"), "$.timer.state")).isEqualTo("ended");

        // "+1 min" makes it run again.
        tab.send("timer", Map.of("action", "add", "run", run));
        String again = tab.next("timer");
        assertThat(JsonPath.<String>read(again, "$.timer.state")).isEqualTo("running");
        assertThat(JsonPath.<Integer>read(again, "$.timer.remainingMs")).isEqualTo(60_000);
        other.next("timer");

        this.clock.advance(Duration.ofMinutes(1));
        assertThat(JsonPath.<String>read(other.next("timer"), "$.timer.state")).isEqualTo("ended");

        this.clock.advance(BoardTimers.KEPT_AFTER_END);
        assertThat(JsonPath.<Object>read(other.next("timer"), "$.timer")).isNull();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_timers").query(Integer.class).single()).isZero();
    }

    @Test
    void aPausedTimerDoesNotEnd() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.send("timer", Map.of("action", "start", "seconds", 30));
        String run = JsonPath.read(tab.next("timer"), "$.timer.run");
        tab.send("timer", Map.of("action", "pause", "run", run));
        tab.next("timer");

        this.clock.advance(Duration.ofHours(2));

        assertThat(tab.receives("timer", Duration.ofMillis(1500))).isFalse();
    }

    @Test
    void aTimerThatRanOutWhileNobodyWasThereShowsItsEndWithoutTelling() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.send("timer", Map.of("action", "start", "seconds", 30));
        tab.next("timer");
        tab.close();
        // The room is given up when the last connection is gone.
        waitUntilNobodyIsOn(ada, board);

        this.clock.advance(Duration.ofMinutes(5));
        Socket back = ada.socket(board);
        String init = back.next("init");

        assertThat(JsonPath.<String>read(init, "$.timer.state")).isEqualTo("ended");
        assertThat(back.receives("timer", Duration.ofMillis(1500))).isFalse();
    }

    @Test
    void theHourlyCleanUpForgetsTimersOfBoardsNobodyHasOpen() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.send("timer", Map.of("action", "start", "seconds", 30));
        tab.next("timer");
        tab.close();

        this.clock.advance(Duration.ofMinutes(30));
        assertThat(this.timers.purge()).isZero();
        this.clock.advance(BoardTimers.KEPT_AFTER_END);
        assertThat(this.timers.purge()).isOne();
    }

    @Test
    void theTimerGoesWithItsBoardAndKeepsRunningWithoutItsStarter() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Workshop", "grace@example.com", "editor");
        Socket tab = grace.socket(board);
        tab.next("init");
        tab.send("timer", Map.of("action", "start", "seconds", 600));
        tab.next("timer");

        this.jdbc.sql("DELETE FROM accounts WHERE email = 'grace@example.com'").update();
        var timer = this.timers.of(java.util.UUID.fromString(board)).orElseThrow();
        assertThat(timer.startedBy()).isNull();
        assertThat(timer.startedByName()).isEmpty();

        this.jdbc.sql("DELETE FROM boards WHERE id = ?::uuid").param(board).update();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_timers").query(Integer.class).single()).isZero();
    }

    @Test
    void pongTellsTheServersTime() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        this.clock.advance(Duration.ofMinutes(2));
        long expected = System.currentTimeMillis() + Duration.ofMinutes(2).toMillis();

        tab.send("ping", Map.of());

        assertThat(JsonPath.<Long>read(tab.next("pong"), "$.now")).isBetween(expected - 2000, expected + 2000);
    }

    private void waitUntilNobodyIsOn(Browser browser, String board) {
        // A second tab sees nobody but itself once the first is gone; then it leaves, too.
        for (int i = 0; i < 50; i++) {
            Socket probe = browser.socket(board);
            List<Object> people = JsonPath.read(probe.next("init"), "$.people");
            probe.close();
            if (people.isEmpty()) {
                try {
                    Thread.sleep(200);
                }
                catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                }
                return;
            }
            try {
                Thread.sleep(100);
            }
            catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            }
        }
        throw new AssertionError("Somebody stayed on the board.");
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    /** Takes all messages of type timer that wait, and returns the last. */
    private static String lastOf(Socket socket) {
        String last = null;
        while (socket.receives("timer", Duration.ofMillis(100))) {
            last = socket.next("timer");
        }
        return last;
    }
}
