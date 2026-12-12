package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.whiteboard.ElementTimers;

import static org.assertj.core.api.Assertions.assertThat;

/** Timer elements: how they run on the live connection, apart from their settings. */
class ElementTimerTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Autowired
    ElementTimers elementTimers;

    @Test
    void editorsControlATimerAndEverybodySeesIt() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Workshop", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket viewersTab = viewer.socket(board);
        assertThat(JsonPath.<List<Object>>read(viewersTab.next("init"), "$.elementTimers")).isEmpty();
        String timer = put(adasTab, viewersTab, timer(UUID.randomUUID().toString(), "countdown", 300));

        long seq = adasTab.send("timer", command(timer, "start", null));

        String run = null;
        for (Socket tab : List.of(adasTab, viewersTab)) {
            String message = tab.next("elementTimer");
            assertThat(JsonPath.<String>read(message, "$.element")).isEqualTo(timer);
            assertThat(JsonPath.<Integer>read(message, "$.seq")).isEqualTo((int) seq);
            assertThat(JsonPath.<String>read(message, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<String>read(message, "$.timer.mode")).isEqualTo("countdown");
            assertThat(JsonPath.<String>read(message, "$.timer.state")).isEqualTo("running");
            assertThat(JsonPath.<Integer>read(message, "$.timer.remainingMs")).isEqualTo(300_000);
            long now = JsonPath.<Long>read(message, "$.now");
            assertThat(JsonPath.<Long>read(message, "$.timer.endsAt")).isEqualTo(now + 300_000);
            run = JsonPath.read(message, "$.timer.run");
        }

        // A viewer changes nothing.
        viewersTab.send("timer", command(timer, "pause", run));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        assertThat(adasTab.receives("elementTimer", A_MOMENT)).isFalse();

        // Pause, a minute, resume.
        this.clock.advance(Duration.ofSeconds(108));
        adasTab.send("timer", command(timer, "pause", run));
        String paused = viewersTab.next("elementTimer");
        assertThat(JsonPath.<String>read(paused, "$.timer.state")).isEqualTo("paused");
        assertThat(JsonPath.<Integer>read(paused, "$.timer.remainingMs")).isBetween(191_000, 192_000);
        adasTab.next("elementTimer");
        adasTab.send("timer", command(timer, "add", run));
        assertThat(JsonPath.<Integer>read(viewersTab.next("elementTimer"), "$.timer.remainingMs"))
            .isBetween(251_000, 252_000);
        adasTab.next("elementTimer");
        adasTab.send("timer", command(timer, "resume", run));
        assertThat(JsonPath.<String>read(viewersTab.next("elementTimer"), "$.timer.state")).isEqualTo("running");
        adasTab.next("elementTimer");

        // Somebody who comes later sees the same.
        String late = ada.socket(board).next("init");
        assertThat(JsonPath.<String>read(late, "$.elementTimers[0].element")).isEqualTo(timer);
        assertThat(JsonPath.<String>read(late, "$.elementTimers[0].timer.run")).isEqualTo(run);

        // Reset.
        adasTab.send("timer", command(timer, "reset", run));
        assertThat(JsonPath.<Object>read(viewersTab.next("elementTimer"), "$.timer")).isNull();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isZero();
    }

    @Test
    void aStopwatchCountsUpPausesAndHasNoMinuteToAdd() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String timer = put(tab, null, timer(UUID.randomUUID().toString(), "stopwatch", 300));

        tab.send("timer", command(timer, "start", null));
        String started = tab.next("elementTimer");
        assertThat(JsonPath.<String>read(started, "$.timer.mode")).isEqualTo("stopwatch");
        assertThat(JsonPath.<Integer>read(started, "$.timer.elapsedMs")).isZero();
        String run = JsonPath.read(started, "$.timer.run");

        this.clock.advance(Duration.ofMinutes(2));
        tab.send("timer", command(timer, "pause", run));
        String paused = tab.next("elementTimer");
        assertThat(JsonPath.<String>read(paused, "$.timer.state")).isEqualTo("paused");
        assertThat(JsonPath.<Integer>read(paused, "$.timer.elapsedMs")).isBetween(120_000, 121_000);
        assertThat(JsonPath.<Object>read(paused, "$.timer.since")).isNull();

        tab.send("timer", command(timer, "add", run));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_timer");

        // The stopwatch counts on while nobody is there.
        tab.send("timer", command(timer, "resume", run));
        tab.next("elementTimer");
        this.clock.advance(Duration.ofMinutes(10));
        String later = ada.socket(board).next("init");
        assertThat(JsonPath.<Integer>read(later, "$.elementTimers[0].timer.elapsedMs")).isBetween(720_000, 722_000);
        // A stopwatch has no end.
        assertThat(tab.receives("elementTimer", Duration.ofMillis(1500))).isFalse();
    }

    @Test
    void severalTimersRunAtOnceAndApartFromTheBoardTimer() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String first = put(tab, null, timer(UUID.randomUUID().toString(), "countdown", 60));
        String second = put(tab, null, timer(UUID.randomUUID().toString(), "countdown", 120));
        tab.send("timer", Map.of("action", "start", "seconds", 600));
        tab.next("timer");

        tab.send("timer", command(first, "start", null));
        tab.next("elementTimer");
        tab.send("timer", command(second, "start", null));
        tab.next("elementTimer");

        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<Object>>read(init, "$.elementTimers")).hasSize(2);
        assertThat(JsonPath.<String>read(init, "$.timer.state")).isEqualTo("running");
    }

    @Test
    void staleCommandsChangeNothingAndOnlyOneStartRuns() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Workshop", "grace@example.com", "editor");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String timer = put(adasTab, gracesTab, timer(UUID.randomUUID().toString(), "countdown", 60));

        CompletableFuture
            .allOf(CompletableFuture.runAsync(() -> adasTab.send("timer", command(timer, "start", null))),
                    CompletableFuture.runAsync(() -> gracesTab.send("timer", command(timer, "start", null))))
            .join();

        // Both see the one run: the winner's start, and the loser also the answer to its stale start.
        List<String> adas = allOf(adasTab);
        List<String> graces = allOf(gracesTab);
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isOne();
        String run = this.jdbc.sql("SELECT run_id::text FROM element_timers").query(String.class).single();
        assertThat(adas.size() + graces.size()).isEqualTo(3);
        for (String message : List.of(adas, graces).stream().flatMap(List::stream).toList()) {
            assertThat(JsonPath.<String>read(message, "$.timer.run")).isEqualTo(run);
        }

        // A command for an earlier run: the sender is told the current one, the others nothing.
        long seq = adasTab.send("timer", command(timer, "pause", "00000000-0000-0000-0000-000000000001"));
        String answer = adasTab.next("elementTimer");
        assertThat(JsonPath.<Integer>read(answer, "$.seq")).isEqualTo((int) seq);
        assertThat(JsonPath.<String>read(answer, "$.timer.run")).isEqualTo(run);
        assertThat(JsonPath.<String>read(answer, "$.timer.state")).isEqualTo("running");
        assertThat(gracesTab.receives("elementTimer", A_MOMENT)).isFalse();
    }

    @Test
    void whatIsNotATimerIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        String other = createBoard(ada, "Other");
        Socket tab = ada.socket(board);
        tab.next("init");
        String note = UUID.randomUUID().toString();
        tab.send("put", Map.of("elements", List.of(Map.of("id", note, "type", "note", "z", 1, "data",
                Map.of("x", 0, "y", 0, "w", 160, "h", 160, "color", "yellow", "text", "")))));
        tab.next("elements");
        Socket otherTab = ada.socket(other);
        otherTab.next("init");
        String elsewhere = put(otherTab, null, timer(UUID.randomUUID().toString(), "countdown", 60));

        for (Map<String, Object> command : List.of(command(note, "start", null), command(elsewhere, "start", null),
                command(UUID.randomUUID().toString(), "start", null), command("not-an-id", "start", null),
                command(note, "rewind", null))) {
            tab.send("timer", command);
            assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).as(command.toString())
                .isEqualTo("invalid_timer");
        }
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isZero();
    }

    @Test
    void controllingATimerIsNoWorkOnTheBoard() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String timer = put(tab, null, timer(UUID.randomUUID().toString(), "countdown", 60));
        String before = ada.get("/api/boards/" + board).read("$.lastEditedAt");
        this.clock.advance(Duration.ofHours(1));

        tab.send("timer", command(timer, "start", null));
        String run = JsonPath.read(tab.next("elementTimer"), "$.timer.run");
        tab.send("timer", command(timer, "reset", run));
        tab.next("elementTimer");

        assertThat(ada.get("/api/boards/" + board).<String>read("$.lastEditedAt")).isEqualTo(before);
    }

    @Test
    void movingKeepsATimerRunningAndANewSetTimeResetsIt() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String id = UUID.randomUUID().toString();
        put(tab, null, timer(id, "countdown", 300));
        tab.send("timer", command(id, "start", null));
        tab.next("elementTimer");

        // Moved and recoloured: it keeps running.
        Map<String, Object> moved = timer(id, "countdown", 300);
        moved.put("data", Map.of("x", 400, "y", 80, "w", 200, "h", 120, "label", "Group A", "color", "green", "mode",
                "countdown", "seconds", 300));
        tab.send("put", Map.of("elements", List.of(moved)));
        tab.next("elements");
        assertThat(tab.receives("elementTimer", A_MOMENT)).isFalse();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isOne();

        // A new set time resets it, after the change itself.
        tab.send("put", Map.of("elements", List.of(timer(id, "countdown", 480))));
        tab.next("elements");
        assertThat(JsonPath.<Object>read(tab.next("elementTimer"), "$.timer")).isNull();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isZero();

        // So does a new mode.
        tab.send("timer", command(id, "start", null));
        tab.next("elementTimer");
        tab.send("put", Map.of("elements", List.of(timer(id, "stopwatch", 480))));
        tab.next("elements");
        assertThat(JsonPath.<Object>read(tab.next("elementTimer"), "$.timer")).isNull();
    }

    @Test
    void aDeletedTimerComesBackReset() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String id = UUID.randomUUID().toString();
        put(tab, null, timer(id, "countdown", 300));
        tab.send("timer", command(id, "start", null));
        tab.next("elementTimer");

        tab.send("delete", Map.of("ids", List.of(id)));
        tab.next("elements");
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isZero();

        Map<String, Object> restored = timer(id, "countdown", 300);
        restored.put("restore", true);
        tab.send("put", Map.of("elements", List.of(restored)));
        tab.next("elements");
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.elementTimers")).isEmpty();
    }

    @Test
    void everybodyIsToldOfTheEndOnceAndAMinuteMoreIsToldAgain() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        Socket other = ada.socket(board);
        other.next("init");
        String timer = put(tab, other, timer(UUID.randomUUID().toString(), "countdown", 30));
        String paused = put(tab, other, timer(UUID.randomUUID().toString(), "countdown", 30));
        tab.send("timer", command(paused, "start", null));
        String pausedRun = JsonPath.read(tab.next("elementTimer"), "$.timer.run");
        tab.send("timer", command(paused, "pause", pausedRun));
        tab.next("elementTimer");
        tab.send("timer", command(timer, "start", null));
        String run = JsonPath.read(tab.next("elementTimer"), "$.timer.run");
        lastOf(other);

        this.clock.advance(Duration.ofSeconds(30));

        for (Socket socket : List.of(tab, other)) {
            String ended = socket.next("elementTimer");
            assertThat(JsonPath.<String>read(ended, "$.element")).isEqualTo(timer);
            assertThat(JsonPath.<String>read(ended, "$.timer.state")).isEqualTo("ended");
            assertThat(JsonPath.<Map<String, Object>>read(ended, "$")).doesNotContainKey("by");
        }
        // Told once; the paused one says nothing.
        assertThat(tab.receives("elementTimer", Duration.ofMillis(1500))).isFalse();

        tab.send("timer", command(timer, "add", run));
        assertThat(JsonPath.<String>read(tab.next("elementTimer"), "$.timer.state")).isEqualTo("running");
        other.next("elementTimer");
        this.clock.advance(Duration.ofMinutes(1));
        assertThat(JsonPath.<String>read(other.next("elementTimer"), "$.timer.state")).isEqualTo("ended");

        // An ended timer starts again.
        tab.next("elementTimer");
        tab.send("timer", command(timer, "start", run));
        String again = tab.next("elementTimer");
        assertThat(JsonPath.<String>read(again, "$.timer.state")).isEqualTo("running");
        assertThat(JsonPath.<String>read(again, "$.timer.run")).isNotEqualTo(run);
    }

    @Test
    void aTimerThatRanOutWhileNobodyWasThereShowsItsEndWithoutTelling() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String timer = put(tab, null, timer(UUID.randomUUID().toString(), "countdown", 30));
        tab.send("timer", command(timer, "start", null));
        tab.next("elementTimer");
        tab.close();
        waitUntilNobodyIsOn(ada, board);

        this.clock.advance(Duration.ofMinutes(5));
        Socket back = ada.socket(board);

        assertThat(JsonPath.<String>read(back.next("init"), "$.elementTimers[0].timer.state")).isEqualTo("ended");
        assertThat(back.receives("elementTimer", Duration.ofMillis(1500))).isFalse();
    }

    @Test
    void timersGoWithTheirElementAndTheirBoard() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String timer = put(tab, null, timer(UUID.randomUUID().toString(), "countdown", 30));
        tab.send("timer", command(timer, "start", null));
        tab.next("elementTimer");
        assertThat(this.elementTimers.of(UUID.fromString(board))).hasSize(1);

        // Purging the element removes its run, too.
        this.jdbc.sql("DELETE FROM board_elements WHERE id = ?::uuid").param(timer).update();
        assertThat(this.elementTimers.of(UUID.fromString(board))).isEmpty();

        String second = put(tab, null, timer(UUID.randomUUID().toString(), "stopwatch", 30));
        tab.send("timer", command(second, "start", null));
        tab.next("elementTimer");
        this.jdbc.sql("DELETE FROM boards WHERE id = ?::uuid").param(board).update();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_timers").query(Integer.class).single()).isZero();
    }

    private static Map<String, Object> timer(String id, String mode, int seconds) {
        Map<String, Object> element = new HashMap<>();
        element.put("id", id);
        element.put("type", "timer");
        element.put("z", 1);
        element.put("data", Map.of("x", 100, "y", 80, "w", 200, "h", 120, "label", "Group A", "color", "blue", "mode",
                mode, "seconds", seconds));
        return element;
    }

    private static Map<String, Object> command(String element, String action, String run) {
        Map<String, Object> command = new HashMap<>();
        command.put("element", element);
        command.put("action", action);
        command.put("run", run);
        return command;
    }

    /** Puts a timer element on the board and waits until the tabs have it. @return its id */
    private static String put(Socket tab, Socket other, Map<String, Object> timer) {
        tab.send("put", Map.of("elements", List.of(timer)));
        tab.next("elements");
        if (other != null) {
            other.next("elements");
        }
        return (String) timer.get("id");
    }

    private void waitUntilNobodyIsOn(Browser browser, String board) {
        for (int i = 0; i < 50; i++) {
            Socket probe = browser.socket(board);
            List<Object> people = JsonPath.read(probe.next("init"), "$.people");
            probe.close();
            if (people.isEmpty()) {
                sleep(200);
                return;
            }
            sleep(100);
        }
        throw new AssertionError("Somebody stayed on the board.");
    }

    private static void sleep(long millis) {
        try {
            Thread.sleep(millis);
        }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }

    /** The first element timer message, waiting for it, and all that follow within a moment. */
    private static List<String> allOf(Socket socket) {
        List<String> all = new java.util.ArrayList<>();
        all.add(socket.next("elementTimer"));
        while (socket.receives("elementTimer", Duration.ofMillis(300))) {
            all.add(socket.next("elementTimer"));
        }
        return all;
    }

    /** Takes all element timer messages that wait, and returns the last. */
    private static String lastOf(Socket socket) {
        String last = null;
        while (socket.receives("elementTimer", Duration.ofMillis(300))) {
            last = socket.next("elementTimer");
        }
        return last;
    }
}
