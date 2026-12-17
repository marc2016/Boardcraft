package app.boardcraft;

import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.whiteboard.BoardRooms;

import static org.assertj.core.api.Assertions.assertThat;

/** The live connection of a board: elements, presence, access, and the preview picture. */
class WhiteboardTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    private static final byte[] PNG = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n', 1, 2, 3 };

    @Autowired
    BoardRooms rooms;

    @Test
    void membersSeeTheBoardAndEachOthersChanges() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "editor");

        Socket adasTab = ada.socket(board);
        String init = adasTab.next("init");
        assertThat(JsonPath.<String>read(init, "$.role")).isEqualTo("owner");
        assertThat(JsonPath.<String>read(init, "$.board.name")).isEqualTo("Planning");
        assertThat(JsonPath.<String>read(init, "$.board.background")).isEqualTo("grid");
        assertThat(JsonPath.<List<Object>>read(init, "$.elements")).isEmpty();
        assertThat(JsonPath.<List<Object>>read(init, "$.people")).isEmpty();
        String adasId = JsonPath.read(init, "$.you.id");

        Socket gracesTab = grace.socket(board);
        String gracesInit = gracesTab.next("init");
        assertThat(JsonPath.<String>read(gracesInit, "$.role")).isEqualTo("editor");
        assertThat(JsonPath.<List<String>>read(gracesInit, "$.people[*].name"))
            .containsExactly("Name of ada@example.com");
        assertThat(JsonPath.<List<String>>read(gracesInit, "$.people[*].id")).containsExactly(adasId);
        String joined = adasTab.next("joined");
        assertThat(JsonPath.<String>read(joined, "$.name")).isEqualTo("Name of grace@example.com");
        assertThat(JsonPath.<String>read(joined, "$.accountId")).isEqualTo(idOf("grace@example.com"));
        String gracesId = JsonPath.read(joined, "$.id");

        String note = UUID.randomUUID().toString();
        long seq = adasTab.put(note(note, 1, "First"));

        for (Socket tab : List.of(adasTab, gracesTab)) {
            String changed = tab.next("elements");
            assertThat(JsonPath.<String>read(changed, "$.by")).isEqualTo(adasId);
            assertThat(JsonPath.<Integer>read(changed, "$.seq")).isEqualTo((int) seq);
            assertThat(JsonPath.<List<String>>read(changed, "$.elements[*].id")).containsExactly(note);
            assertThat(JsonPath.<List<Integer>>read(changed, "$.elements[*].version")).containsExactly(1);
            assertThat(JsonPath.<List<String>>read(changed, "$.elements[*].data.text")).containsExactly("First");
        }

        // The same element changed by somebody else: the whole element is replaced.
        gracesTab.put(note(note, 1, "Second"));

        for (Socket tab : List.of(adasTab, gracesTab)) {
            String changed = tab.next("elements");
            assertThat(JsonPath.<String>read(changed, "$.by")).isEqualTo(gracesId);
            assertThat(JsonPath.<List<Integer>>read(changed, "$.elements[*].version")).containsExactly(2);
            assertThat(JsonPath.<List<String>>read(changed, "$.elements[*].data.text")).containsExactly("Second");
        }

        gracesTab.close();
        assertThat(JsonPath.<String>read(adasTab.next("left"), "$.id")).isEqualTo(gracesId);
    }

    @Test
    void theBoardIsThereAgainAfterEverybodyLeft() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Kept");
        String above = UUID.randomUUID().toString();
        String below = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        first.put(note(above, 5, "Above"), note(below, 2, "Below"));
        first.next("elements");
        first.close();

        String init = ada.socket(board).next("init");

        assertThat(JsonPath.<List<String>>read(init, "$.elements[*].id")).containsExactly(below, above);
        assertThat(JsonPath.<List<String>>read(init, "$.elements[*].type")).containsExactly("note", "note");
        assertThat(JsonPath.<List<Integer>>read(init, "$.elements[*].version")).containsExactly(1, 1);
    }

    @Test
    void aDockedElbowLineKeepsItsSidesAndItsForm() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Flow");
        String start = UUID.randomUUID().toString();
        String end = UUID.randomUUID().toString();
        String line = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        first.put(note(start, 1, "Start"), note(end, 2, "End"),
                Map.of("id", line, "type", "line", "z", 3, "data",
                        Map.of("from", Map.of("x", 260, "y", 160, "element", start, "side", "right"),
                                "to", Map.of("x", 400, "y", 160, "element", end, "side", "left"),
                                "color", "ink", "width", 3, "startHead", false, "endHead", true,
                                "route", "elbow")));
        first.next("elements");
        first.close();

        String init = ada.socket(board).next("init");

        String stored = "$.elements[?(@.id == '" + line + "')].data";
        assertThat(JsonPath.<List<String>>read(init, stored + ".from.side")).containsExactly("right");
        assertThat(JsonPath.<List<String>>read(init, stored + ".to.side")).containsExactly("left");
        assertThat(JsonPath.<List<String>>read(init, stored + ".route")).containsExactly("elbow");
    }

    @Test
    void aStyledCurvedLineKeepsItsHeadsItsStyleAndItsForm() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Diagram");
        String line = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        Map<String, Object> data = new java.util.HashMap<>();
        data.put("from", Map.of("x", 0, "y", 0));
        data.put("to", Map.of("x", 300, "y", 200));
        data.put("color", "ink");
        data.put("width", 6);
        data.put("startHead", true);
        data.put("endHead", true);
        data.put("startKind", "bar");
        data.put("endKind", "crowfoot");
        data.put("dash", "dashed");
        data.put("route", "curved");
        first.put(Map.of("id", line, "type", "line", "z", 1, "data", data));
        first.next("elements");
        first.close();

        String init = ada.socket(board).next("init");

        String stored = "$.elements[?(@.id == '" + line + "')].data";
        assertThat(JsonPath.<List<Object>>read(init, stored + ".width")).containsExactly(6.0);
        assertThat(JsonPath.<List<String>>read(init, stored + ".startKind")).containsExactly("bar");
        assertThat(JsonPath.<List<String>>read(init, stored + ".endKind")).containsExactly("crowfoot");
        assertThat(JsonPath.<List<String>>read(init, stored + ".dash")).containsExactly("dashed");
        assertThat(JsonPath.<List<String>>read(init, stored + ".route")).containsExactly("curved");
    }

    @Test
    void aStrokeKeepsTheNoteItWasDrawnOn() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Handwriting");
        String note = UUID.randomUUID().toString();
        String ink = UUID.randomUUID().toString();
        String free = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        first.put(note(note, 1, ""),
                Map.of("id", ink, "type", "pen", "z", 2, "data",
                        Map.of("points", List.of(110, 110, 150, 140), "color", "ink", "width", 3, "note", note)),
                Map.of("id", free, "type", "pen", "z", 3, "data",
                        Map.of("points", List.of(500, 500, 520, 530), "color", "red", "width", 3)));
        first.next("elements");

        // A stroke whose note is not an id is refused, and what is stored stays as it was.
        first.put(Map.of("id", ink, "type", "pen", "z", 2, "data",
                Map.of("points", List.of(0, 0, 9, 9), "color", "ink", "width", 3, "note", "the yellow one")));
        assertThat(JsonPath.<String>read(first.next("refused"), "$.code")).isEqualTo("invalid_element");
        first.close();

        String init = ada.socket(board).next("init");

        assertThat(JsonPath.<List<String>>read(init, "$.elements[?(@.id == '" + ink + "')].data.note"))
            .containsExactly(note);
        assertThat(JsonPath.<List<Object>>read(init, "$.elements[?(@.id == '" + ink + "')].data.points[0]"))
            .containsExactly(110.0);
        assertThat(JsonPath.<List<String>>read(init, "$.elements[?(@.id == '" + free + "')].data.note")).isEmpty();
    }

    @Test
    void copiesOfABoardKeepTheNotesOfItsStrokes() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Handwriting");
        String note = UUID.randomUUID().toString();
        String ink = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        first.put(note(note, 1, ""), Map.of("id", ink, "type", "pen", "z", 2, "data",
                Map.of("points", List.of(110, 110, 150, 140), "color", "ink", "width", 3, "note", note)));
        first.next("elements");
        first.close();

        String duplicate = ada.post("/api/boards/" + board + "/duplicate", Map.of()).read("$.id");
        String template = ada.post("/api/templates", Map.of("boardId", board, "name", "Notes")).read("$.id");
        String fromTemplate = ada.post("/api/templates/" + template + "/boards", Map.of()).read("$.id");

        for (String copy : List.of(duplicate, fromTemplate)) {
            String init = ada.socket(copy).next("init");
            assertThat(JsonPath.<List<String>>read(init, "$.elements[?(@.id == '" + ink + "')].data.note"))
                .containsExactly(note);
            assertThat(JsonPath.<List<String>>read(init, "$.elements[?(@.id == '" + note + "')].type"))
                .containsExactly("note");
        }
    }

    @Test
    void aLockIsStoredPassedOnAndKeptInTemplates() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Agenda");
        String note = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        Socket second = ada.socket(board);
        first.next("init");
        second.next("init");
        first.put(Map.of("id", note, "type", "note", "z", 1, "data", Map.of("x", 0, "y", 0, "w", 160, "h", 160,
                "color", "yellow", "text", "Agenda", "locked", true)));
        first.next("elements");
        String passedOn = second.next("elements");
        assertThat(JsonPath.<Boolean>read(passedOn, "$.elements[0].data.locked")).isTrue();
        first.close();
        second.close();

        String locked = "$.elements[?(@.id == '" + note + "')].data.locked";
        assertThat(JsonPath.<List<Boolean>>read(ada.socket(board).next("init"), locked)).containsExactly(true);
        String template = ada.post("/api/templates", Map.of("boardId", board, "name", "Agenda")).read("$.id");
        String fromTemplate = ada.post("/api/templates/" + template + "/boards", Map.of()).read("$.id");
        assertThat(JsonPath.<List<Boolean>>read(ada.socket(fromTemplate).next("init"), locked)).containsExactly(true);

        Socket again = ada.socket(board);
        again.put(Map.of("id", note, "type", "note", "z", 1, "data", Map.of("x", 0, "y", 0, "w", 160, "h", 160,
                "color", "yellow", "text", "Agenda")));
        again.next("elements");
        again.close();
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), locked)).isEmpty();
    }

    @Test
    void aShapeKeepsItsColourAndTheOpacityOfItsBackground() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Areas");
        String shape = UUID.randomUUID().toString();
        Socket first = ada.socket(board);
        first.put(Map.of("id", shape, "type", "shape", "z", 1, "data",
                Map.of("x", 0, "y", 0, "w", 200, "h", 120, "shape", "rectangle", "color", "magenta", "fill", true,
                        "fillOpacity", 40, "text", "")));
        first.next("elements");
        first.close();

        String init = ada.socket(board).next("init");

        String stored = "$.elements[?(@.id == '" + shape + "')].data";
        assertThat(JsonPath.<List<String>>read(init, stored + ".color")).containsExactly("magenta");
        assertThat(JsonPath.<List<Boolean>>read(init, stored + ".fill")).containsExactly(true);
        assertThat(JsonPath.<List<Integer>>read(init, stored + ".fillOpacity")).containsExactly(40);
    }

    @Test
    void aDeletedElementStaysDeletedUnlessItIsRestored() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "editor");
        Socket adasTab = ada.socket(board);
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Short-lived"));
        adasTab.next("elements");
        gracesTab.next("elements");

        adasTab.delete(note);

        for (Socket tab : List.of(adasTab, gracesTab)) {
            String changed = tab.next("elements");
            assertThat(JsonPath.<List<Boolean>>read(changed, "$.elements[*].deleted")).containsExactly(true);
            assertThat(JsonPath.<List<Integer>>read(changed, "$.elements[*].version")).containsExactly(2);
        }

        // A change that was under way when the element was deleted does not bring it back.
        long late = gracesTab.put(note(note, 1, "Too late"));

        String answer = gracesTab.next("elements");
        assertThat(JsonPath.<Integer>read(answer, "$.seq")).isEqualTo((int) late);
        assertThat(JsonPath.<List<Object>>read(answer, "$.elements")).isEmpty();
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.elements")).isEmpty();
        // Deleting what is deleted changes nothing.
        gracesTab.delete(note);
        assertThat(JsonPath.<List<Object>>read(gracesTab.next("elements"), "$.elements")).isEmpty();

        // Undo of the deletion says that it restores.
        Map<String, Object> restored = new java.util.HashMap<>(note(note, 1, "Back"));
        restored.put("restore", true);
        adasTab.put(restored);

        for (Socket tab : List.of(adasTab, gracesTab)) {
            String changed = tab.next("elements");
            assertThat(JsonPath.<List<Integer>>read(changed, "$.elements[*].version")).containsExactly(3);
            assertThat(JsonPath.<List<String>>read(changed, "$.elements[*].data.text")).containsExactly("Back");
        }
    }

    @Test
    void aViewerWatchesAndChangesNothing() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Planning", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Look, do not touch"));
        adasTab.next("elements");

        Socket viewersTab = viewer.socket(board);

        String init = viewersTab.next("init");
        assertThat(JsonPath.<String>read(init, "$.role")).isEqualTo("viewer");
        assertThat(JsonPath.<List<String>>read(init, "$.elements[*].id")).containsExactly(note);

        long put = viewersTab.put(note(note, 1, "Touched"));
        String refusedPut = viewersTab.next("refused");
        assertThat(JsonPath.<String>read(refusedPut, "$.code")).isEqualTo("forbidden");
        assertThat(JsonPath.<Integer>read(refusedPut, "$.seq")).isEqualTo((int) put);
        viewersTab.delete(note);
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");

        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();
        assertThat(JsonPath.<List<String>>read(ada.socket(board).next("init"), "$.elements[*].data.text"))
            .containsExactly("Look, do not touch");
        // What the owner does reaches the viewer.
        adasTab.put(note(note, 1, "Still mine"));
        assertThat(JsonPath.<List<String>>read(viewersTab.next("elements"), "$.elements[*].data.text"))
            .containsExactly("Still mine");
    }

    @Test
    void onlyMembersConnectAndOnlyFromThisInstance() {
        Browser ada = signedIn("ada@example.com");
        Browser stranger = signedIn("stranger@example.com");
        String board = createBoard(ada, "Private");
        String inTrash = createBoard(ada, "Deleted");
        ada.delete("/api/boards/" + inTrash);

        assertThat(ada.socketStatus(board, Socket.OWN_ORIGIN)).isEqualTo(101);
        // Not a browser: no origin to check.
        assertThat(ada.socketStatus(board, null)).isEqualTo(101);
        assertThat(stranger.socketStatus(board, Socket.OWN_ORIGIN)).isEqualTo(404);
        assertThat(ada.socketStatus(UUID.randomUUID().toString(), Socket.OWN_ORIGIN)).isEqualTo(404);
        assertThat(ada.socketStatus("not-an-id", Socket.OWN_ORIGIN)).isEqualTo(404);
        assertThat(ada.socketStatus(inTrash, Socket.OWN_ORIGIN)).isEqualTo(404);
        assertThat(browser().socketStatus(board, Socket.OWN_ORIGIN)).isEqualTo(401);
        // Another site that opens the connection with the member's cookies.
        assertThat(ada.socketStatus(board, "https://evil.example")).isEqualTo(403);
        assertThat(ada.socketStatus(board, "http://localhost:9999")).isEqualTo(403);
    }

    @Test
    void presenceIsPassedOnAndNeverStored() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasInit = adasTab.next("init");
        Socket gracesTab = grace.socket(board);
        String gracesInit = gracesTab.next("init");
        String gracesId = JsonPath.read(gracesInit, "$.you.id");
        adasTab.next("joined");

        // Different people have different colours; the same person has one in every tab.
        int adasColour = JsonPath.read(adasInit, "$.you.color");
        int gracesColour = JsonPath.read(gracesInit, "$.you.color");
        assertThat(gracesColour).isNotEqualTo(adasColour).isBetween(0, 7);
        Socket adasSecondTab = ada.socket(board);
        assertThat(JsonPath.<Integer>read(adasSecondTab.next("init"), "$.you.color")).isEqualTo(adasColour);
        assertThat(JsonPath.<Integer>read(gracesTab.next("joined"), "$.color")).isEqualTo(adasColour);

        // A viewer is seen, too.
        gracesTab.send("cursor", Map.of("x", 120.5, "y", -40));
        String cursor = adasTab.next("cursor");
        assertThat(JsonPath.<String>read(cursor, "$.id")).isEqualTo(gracesId);
        assertThat(JsonPath.<Double>read(cursor, "$.x")).isEqualTo(120.5);
        assertThat(adasSecondTab.next("cursor")).isNotNull();
        assertThat(gracesTab.receives("cursor", A_MOMENT)).isFalse();

        // A hidden pointer, while somebody takes an anonymous voting dot, is passed on without a place.
        gracesTab.send("cursor", Map.of("hidden", true));
        String hidden = adasTab.next("cursor");
        assertThat(JsonPath.<String>read(hidden, "$.id")).isEqualTo(gracesId);
        assertThat(JsonPath.<Boolean>read(hidden, "$.hidden")).isTrue();
        assertThat(hidden).doesNotContain("\"x\"");
        assertThat(adasSecondTab.next("cursor")).isNotNull();

        String selected = UUID.randomUUID().toString();
        gracesTab.send("selection", Map.of("ids", List.of(selected)));
        String selection = adasTab.next("selection");
        assertThat(JsonPath.<String>read(selection, "$.id")).isEqualTo(gracesId);
        assertThat(JsonPath.<List<String>>read(selection, "$.ids")).containsExactly(selected);
        gracesTab.send("selection", Map.of("ids", List.of()));
        assertThat(JsonPath.<List<String>>read(adasTab.next("selection"), "$.ids")).isEmpty();

        gracesTab.send("ping", Map.of());
        assertThat(gracesTab.next("pong")).isNotNull();

        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements").query(Integer.class).single()).isZero();
    }

    @Test
    void viewsArePassedOnAndFollowingIsToldToTheOneFollowed() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket gracesTab = grace.socket(board);
        String gracesId = JsonPath.read(gracesTab.next("init"), "$.you.id");
        adasTab.next("joined");

        adasTab.send("view", Map.of("x", 10.5, "y", -20, "w", 1440, "h", 900));
        String view = gracesTab.next("view");
        assertThat(JsonPath.<String>read(view, "$.id")).isEqualTo(adasId);
        assertThat(JsonPath.<Double>read(view, "$.x")).isEqualTo(10.5);
        assertThat(JsonPath.<Double>read(view, "$.w")).isEqualTo(1440.0);
        assertThat(adasTab.receives("view", A_MOMENT)).isFalse();

        // The zoom goes along when it is sent, and is left out when it is nonsense.
        adasTab.send("view", Map.of("x", 0, "y", 0, "w", 1440, "h", 900, "zoom", 0.25));
        assertThat(JsonPath.<Double>read(gracesTab.next("view"), "$.zoom")).isEqualTo(0.25);
        adasTab.send("view", Map.of("x", 0, "y", 0, "w", 1440, "h", 900, "zoom", -1));
        assertThat(gracesTab.next("view")).doesNotContain("zoom");

        // Nonsense is dropped.
        adasTab.send("view", Map.of("x", 0, "y", 0, "w", -1, "h", 900));
        assertThat(gracesTab.receives("view", A_MOMENT)).isFalse();

        gracesTab.send("follow", Map.of("id", adasId, "on", true));
        String followed = adasTab.next("followed");
        assertThat(JsonPath.<String>read(followed, "$.by")).isEqualTo(gracesId);
        assertThat(JsonPath.<Boolean>read(followed, "$.on")).isTrue();
        gracesTab.send("follow", Map.of("id", "somebody else", "on", true));
        assertThat(adasTab.receives("followed", A_MOMENT)).isFalse();
    }

    @Test
    void liveReactionsPassOnWithinTheSetAndTheLimit() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket gracesTab = grace.socket(board);
        String gracesId = JsonPath.read(gracesTab.next("init"), "$.you.id");
        adasTab.next("joined");

        // A viewer may send one too; it reaches the others, not the sender.
        gracesTab.send("live", Map.of("emoji", "👏"));
        String live = adasTab.next("live");
        assertThat(JsonPath.<String>read(live, "$.by")).isEqualTo(gracesId);
        assertThat(JsonPath.<String>read(live, "$.emoji")).isEqualTo("👏");
        assertThat(gracesTab.receives("live", A_MOMENT)).isFalse();

        // Only the six of the set.
        adasTab.send("live", Map.of("emoji", "💩"));
        adasTab.send("live", Map.of("emoji", "<b>"));
        assertThat(gracesTab.receives("live", A_MOMENT)).isFalse();

        // At most ten in ten seconds.
        for (int i = 0; i < 15; i++) {
            adasTab.send("live", Map.of("emoji", "🎉"));
        }
        for (int i = 0; i < 10; i++) {
            assertThat(JsonPath.<String>read(gracesTab.next("live"), "$.by")).isEqualTo(adasId);
        }
        assertThat(gracesTab.receives("live", A_MOMENT)).isFalse();
        this.clock.advance(Duration.ofSeconds(11));
        adasTab.send("live", Map.of("emoji", "❤️"));
        assertThat(JsonPath.<String>read(gracesTab.next("live"), "$.emoji")).isEqualTo("❤️");

        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements").query(Integer.class).single()).isZero();
    }

    @Test
    void highlightsPassOnWithElementsOfTheBoardWithinTheLimit() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Look here"));
        adasTab.next("elements");
        Socket gracesTab = grace.socket(board);
        String gracesId = JsonPath.read(gracesTab.next("init"), "$.you.id");
        adasTab.next("joined");
        String historyBefore = ada.get("/api/boards/" + board + "/history/steps?from=0&to=100").body();

        // A viewer may highlight; unknown ids are left out, and it reaches the others, not the sender.
        String gone = UUID.randomUUID().toString();
        gracesTab.send("highlight", Map.of("ids", List.of(note, gone, note, "not an id")));
        String highlight = adasTab.next("highlight");
        assertThat(JsonPath.<String>read(highlight, "$.by")).isEqualTo(gracesId);
        assertThat(JsonPath.<List<String>>read(highlight, "$.ids")).containsExactly(note);
        assertThat(gracesTab.receives("highlight", A_MOMENT)).isFalse();

        // Nothing of the board, nothing at all, or too many ids: dropped.
        adasTab.send("highlight", Map.of("ids", List.of(gone)));
        adasTab.send("highlight", Map.of("ids", List.of()));
        adasTab.send("highlight", Map.of("ids", Collections.nCopies(51, note)));
        adasTab.send("highlight", Map.of("ids", "nothing"));
        assertThat(gracesTab.receives("highlight", A_MOMENT)).isFalse();

        // At most five in ten seconds.
        for (int i = 0; i < 8; i++) {
            adasTab.send("highlight", Map.of("ids", List.of(note)));
        }
        for (int i = 0; i < 5; i++) {
            assertThat(JsonPath.<String>read(gracesTab.next("highlight"), "$.by")).isEqualTo(adasId);
        }
        assertThat(gracesTab.receives("highlight", A_MOMENT)).isFalse();
        this.clock.advance(Duration.ofSeconds(11));
        adasTab.send("highlight", Map.of("ids", List.of(note)));
        assertThat(JsonPath.<List<String>>read(gracesTab.next("highlight"), "$.ids")).containsExactly(note);

        // Nothing is stored.
        assertThat(ada.get("/api/boards/" + board + "/history/steps?from=0&to=100").body()).isEqualTo(historyBefore);
    }

    @Test
    void bringingPeopleReachesThoseNamedOrEverybodyFromOwnersAndEditorsWithinTheLimit() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "editor");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "viewer@example.com", "role", "viewer"))
            .status()).isEqualTo(201);
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket gracesTab = grace.socket(board);
        String gracesId = JsonPath.read(gracesTab.next("init"), "$.you.id");
        Socket viewersTab = viewer.socket(board);
        String viewersId = JsonPath.read(viewersTab.next("init"), "$.you.id");

        // One person: only they are told, with who brings them.
        adasTab.send("bring", Map.of("ids", List.of(gracesId, "nobody")));
        assertThat(JsonPath.<String>read(gracesTab.next("brought"), "$.by")).isEqualTo(adasId);
        assertThat(viewersTab.receives("brought", A_MOMENT)).isFalse();
        assertThat(adasTab.receives("brought", A_MOMENT)).isFalse();

        // Everybody else.
        gracesTab.send("bring", Map.of("all", true));
        assertThat(JsonPath.<String>read(adasTab.next("brought"), "$.by")).isEqualTo(gracesId);
        assertThat(JsonPath.<String>read(viewersTab.next("brought"), "$.by")).isEqualTo(gracesId);
        assertThat(gracesTab.receives("brought", A_MOMENT)).isFalse();

        // A viewer brings nobody; nor does a bring that names nobody or only oneself.
        viewersTab.send("bring", Map.of("all", true));
        viewersTab.send("bring", Map.of("ids", List.of(adasId)));
        adasTab.send("bring", Map.of("ids", List.of()));
        adasTab.send("bring", Map.of("ids", List.of(adasId)));
        adasTab.send("bring", Map.of("ids", "everybody"));
        assertThat(adasTab.receives("brought", A_MOMENT)).isFalse();
        assertThat(gracesTab.receives("brought", A_MOMENT)).isFalse();
        assertThat(viewersTab.receives("refused", A_MOMENT)).isFalse();

        // At most five in ten seconds, counting the one before.
        for (int i = 0; i < 8; i++) {
            adasTab.send("bring", Map.of("ids", List.of(viewersId)));
        }
        for (int i = 0; i < 4; i++) {
            assertThat(JsonPath.<String>read(viewersTab.next("brought"), "$.by")).isEqualTo(adasId);
        }
        assertThat(viewersTab.receives("brought", A_MOMENT)).isFalse();
        this.clock.advance(Duration.ofSeconds(11));
        adasTab.send("bring", Map.of("all", true));
        assertThat(JsonPath.<String>read(viewersTab.next("brought"), "$.by")).isEqualTo(adasId);
    }

    @Test
    void movesDuringAGesturePassOnAndAreNotStored() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "editor");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "viewer@example.com", "role", "viewer"))
            .status()).isEqualTo(201);
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");
        String note = UUID.randomUUID().toString();
        adasTab.put(note(note, 1, "Here"));
        adasTab.next("elements");
        gracesTab.next("elements");
        viewersTab.next("elements");

        String unknown = UUID.randomUUID().toString();
        adasTab.send("move", Map.of("elements", List.of(note(note, 1, "There"), note(unknown, 2, "Nowhere"))));

        for (Socket tab : List.of(gracesTab, viewersTab)) {
            String moved = tab.next("move");
            assertThat(JsonPath.<String>read(moved, "$.by")).isEqualTo(adasId);
            // Only what is on the board, and without a version: nothing was stored.
            assertThat(JsonPath.<List<String>>read(moved, "$.elements[*].id")).containsExactly(note);
            assertThat(JsonPath.<List<String>>read(moved, "$.elements[*].data.text")).containsExactly("There");
            assertThat(JsonPath.<List<Object>>read(moved, "$.elements[*].version")).isEmpty();
        }
        assertThat(adasTab.receives("move", A_MOMENT)).isFalse();
        assertThat(adasTab.receives("elements", A_MOMENT)).isFalse();
        String reloaded = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(reloaded, "$.elements[*].data.text")).containsExactly("Here");
        assertThat(JsonPath.<List<Integer>>read(reloaded, "$.elements[*].version")).containsExactly(1);

        // A viewer moves nothing, and is not refused for trying.
        viewersTab.send("move", Map.of("elements", List.of(note(note, 1, "Touched"))));
        assertThat(gracesTab.receives("move", A_MOMENT)).isFalse();
        assertThat(viewersTab.receives("refused", A_MOMENT)).isFalse();

        // What is not an element is refused, as for a put.
        long bad = adasTab.send("move", Map.of("elements", List.of(Map.of("id", note, "type", "nonsense"))));
        assertThat(JsonPath.<Integer>read(adasTab.next("refused"), "$.seq")).isEqualTo((int) bad);
    }

    @Test
    void aPutStoresAllItsElementsAtOnce() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Planning");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String kept = UUID.randomUUID().toString();
        String gone = UUID.randomUUID().toString();
        adasTab.put(note(kept, 1, "Kept"), note(gone, 2, "Gone"));
        adasTab.next("elements");
        adasTab.delete(gone);
        adasTab.next("elements");

        List<Map<String, Object>> elements = new ArrayList<>();
        List<String> fresh = new ArrayList<>();
        for (int i = 0; i < 50; i++) {
            String id = UUID.randomUUID().toString();
            fresh.add(id);
            elements.add(note(id, 10 + i, "Note " + i));
        }
        elements.add(note(gone, 2, "Still gone"));
        elements.add(note(kept, 1, "Changed once"));
        // The same element twice: the last counts.
        elements.add(note(kept, 1, "Changed twice"));
        @SuppressWarnings("unchecked")
        Map<String, Object>[] array = elements.toArray(Map[]::new);
        adasTab.put(array);

        String changed = adasTab.next("elements");
        List<String> ids = JsonPath.read(changed, "$.elements[*].id");
        List<String> expected = new ArrayList<>(fresh);
        expected.add(kept);
        assertThat(ids).containsExactlyElementsOf(expected);
        assertThat(JsonPath.<List<Integer>>read(changed, "$.elements[?(@.id == '" + kept + "')].version"))
            .containsExactly(2);
        assertThat(JsonPath.<List<String>>read(changed, "$.elements[?(@.id == '" + kept + "')].data.text"))
            .containsExactly("Changed twice");
        assertThat(JsonPath.<Integer>read(changed, "$.elements[0].version")).isEqualTo(1);
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements WHERE NOT deleted").query(Integer.class).single())
            .isEqualTo(51);
    }

    @Test
    void whatIsNotAnElementIsRefusedAndNotStored() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        Socket other = ada.socket(board);
        other.next("init");
        String id = UUID.randomUUID().toString();

        Map<String, Object> sticker = new java.util.HashMap<>(note(id, 1, "Sticker"));
        sticker.put("type", "sticker");
        long seq = tab.put(sticker);
        String refused = tab.next("refused");
        assertThat(JsonPath.<String>read(refused, "$.code")).isEqualTo("invalid_element");
        assertThat(JsonPath.<Integer>read(refused, "$.seq")).isEqualTo((int) seq);

        // One bad element refuses the whole message.
        tab.put(note(id, 1, "Good"), Map.of("id", id, "type", "note", "z", 1, "data", Map.of("x", "left")));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_element");
        tab.sendRaw("this is not JSON");
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_message");
        tab.send("shout", Map.of());
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_message");
        tab.send("put", Map.of("elements", List.of()));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_message");
        tab.send("delete", Map.of("ids", List.of("42")));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_message");

        assertThat(other.receives("elements", A_MOMENT)).isFalse();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements").query(Integer.class).single()).isZero();
        // The connection is still good for what is an element.
        tab.put(note(id, 1, "Good"));
        assertThat(JsonPath.<List<String>>read(tab.next("elements"), "$.elements[*].id")).containsExactly(id);
    }

    @Test
    @SuppressWarnings("unchecked")
    void aBoardHoldsFiveThousandElements() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Full");
        Socket tab = ada.socket(board);
        String first = null;
        for (int batch = 0; batch < 5; batch++) {
            List<Map<String, Object>> notes = new ArrayList<>();
            for (int i = 0; i < 1000; i++) {
                String id = UUID.randomUUID().toString();
                first = first != null ? first : id;
                notes.add(note(id, batch * 1000 + i, ""));
            }
            tab.put(notes.toArray(Map[]::new));
            assertThat(JsonPath.<Integer>read(tab.next("elements"), "$.elements.length()")).isEqualTo(1000);
        }

        tab.put(note(UUID.randomUUID().toString(), 9000, "One too many"));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("too_many_elements");

        // Changing what is there is still possible, and deleting makes room.
        tab.put(note(first, 0, "Changed"));
        assertThat(JsonPath.<List<Integer>>read(tab.next("elements"), "$.elements[*].version")).containsExactly(2);
        tab.delete(first);
        tab.next("elements");
        tab.put(note(UUID.randomUUID().toString(), 9000, "Fits now"));
        assertThat(JsonPath.<Integer>read(tab.next("elements"), "$.elements.length()")).isEqualTo(1);
    }

    @Test
    void changesToAccessAndToTheBoardReachOpenBoards() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "editor");
        String path = "/api/boards/" + board;
        Socket adasTab = ada.socket(board);
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String note = UUID.randomUUID().toString();

        ada.patch(path + "/members/" + idOf("grace@example.com"), Map.of("role", "viewer"));

        assertThat(JsonPath.<String>read(gracesTab.next("role"), "$.role")).isEqualTo("viewer");
        assertThat(adasTab.receives("role", A_MOMENT)).isFalse();
        gracesTab.put(note(note, 1, "Not any more"));
        assertThat(JsonPath.<String>read(gracesTab.next("refused"), "$.code")).isEqualTo("forbidden");

        ada.patch(path + "/members/" + idOf("grace@example.com"), Map.of("role", "editor"));
        assertThat(JsonPath.<String>read(gracesTab.next("role"), "$.role")).isEqualTo("editor");
        gracesTab.put(note(note, 1, "Again"));
        assertThat(JsonPath.<List<String>>read(gracesTab.next("elements"), "$.elements[*].id")).containsExactly(note);

        // Name and background.
        assertThat(grace.patch(path, Map.of("name", "Sprint 42")).status()).isEqualTo(200);
        assertThat(JsonPath.<String>read(lastOf(adasTab, "board"), "$.name")).isEqualTo("Sprint 42");
        Browser.Response plain = grace.patch(path, Map.of("background", "plain"));
        assertThat(plain.status()).isEqualTo(200);
        assertThat(plain.<String>read("$.background")).isEqualTo("plain");
        assertThat(plain.<String>read("$.name")).isEqualTo("Sprint 42");
        String restyled = lastOf(gracesTab, "board");
        assertThat(JsonPath.<String>read(restyled, "$.background")).isEqualTo("plain");
        assertThat(JsonPath.<String>read(restyled, "$.name")).isEqualTo("Sprint 42");
        assertThat(JsonPath.<String>read(ada.socket(board).next("init"), "$.board.background")).isEqualTo("plain");
        assertThat(grace.patch(path, Map.of("background", "stripes")).code()).isEqualTo("invalid_background");
        assertThat(grace.patch(path, Map.of()).code()).isEqualTo("invalid_name");

        // Removed from the board: the connection ends, for the others the person left.
        ada.delete(path + "/members/" + idOf("grace@example.com"));
        assertThat(gracesTab.closeCode()).isEqualTo(4404);
        assertThat(adasTab.next("left")).isNotNull();

        // Into the trash: nobody is on the board any more.
        ada.delete(path);
        assertThat(adasTab.closeCode()).isEqualTo(4404);
    }

    @Test
    void aViewerDoesNotChangeTheBackground() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Planning", "viewer@example.com", "viewer");

        Browser.Response refused = viewer.patch("/api/boards/" + board, Map.of("background", "plain"));

        assertThat(refused.status()).isEqualTo(403);
        assertThat(ada.get("/api/boards/" + board).<String>read("$.background")).isEqualTo("grid");
    }

    @Test
    void aConnectionEndsWithTheSessionItWasOpenedWith() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Planning");
        Socket tab = ada.socket(board);
        tab.next("init");
        Browser elsewhere = browser();
        signIn(elsewhere, "ada@example.com", PASSWORD);
        Socket otherTab = elsewhere.socket(board);
        otherTab.next("init");

        this.rooms.recheckAll();
        assertThat(tab.receives("left", A_MOMENT)).isFalse();

        assertThat(ada.post("/api/auth/sign-out", null).status()).isEqualTo(204);
        this.rooms.recheckAll();

        assertThat(tab.closeCode()).isEqualTo(4401);
        // The other session of the same person stays.
        assertThat(otherTab.next("left")).isNotNull();
        otherTab.send("ping", Map.of());
        assertThat(otherTab.next("pong")).isNotNull();
    }

    @Test
    void workingOnTheBoardCountsAsWorkingOnIt() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Planning", "grace@example.com", "editor");
        assertThat(ada.get("/api/boards/" + board).<String>read("$.lastEditedBy.name"))
            .isEqualTo("Name of ada@example.com");
        this.clock.advance(Duration.ofHours(1));
        Socket tab = grace.socket(board);

        tab.put(note(UUID.randomUUID().toString(), 1, "Hello"));
        tab.next("elements");

        Browser.Response details = ada.get("/api/boards/" + board);
        assertThat(details.<String>read("$.lastEditedBy.name")).isEqualTo("Name of grace@example.com");
        assertThat(details.<String>read("$.lastEditedAt")).isNotEqualTo(details.<String>read("$.createdAt"));
    }

    @Test
    void thePreviewIsStoredByEditorsAndShownToMembers() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        Browser stranger = signedIn("stranger@example.com");
        String board = sharedBoard(ada, "Planning", "viewer@example.com", "viewer");
        String path = "/api/boards/" + board + "/preview";

        assertThat(ada.get(path).status()).isEqualTo(404);
        assertThat(ada.get("/api/boards").<List<Object>>read("$.boards[*].previewVersion")).containsExactly((Object) null);

        assertThat(ada.putBytes(path, PNG, "image/png").status()).isEqualTo(204);

        HttpResponse<byte[]> picture = viewer.getBytes(path);
        assertThat(picture.statusCode()).isEqualTo(200);
        assertThat(picture.body()).isEqualTo(PNG);
        assertThat(picture.headers().firstValue("Content-Type")).contains("image/png");
        assertThat(picture.headers().firstValue("X-Content-Type-Options")).contains("nosniff");
        assertThat(picture.headers().firstValue("Cache-Control").orElseThrow()).contains("private");
        Number version = ada.get("/api/boards").<List<Number>>read("$.boards[*].previewVersion").get(0);
        assertThat(version).isNotNull();

        // A newer picture replaces the older one and changes the version.
        this.clock.advance(Duration.ofMinutes(1));
        byte[] newer = PNG.clone();
        newer[newer.length - 1] = 9;
        assertThat(ada.putBytes(path, newer, "image/png").status()).isEqualTo(204);
        assertThat(ada.getBytes(path).body()).isEqualTo(newer);
        assertThat(ada.get("/api/boards/" + board).<Number>read("$.previewVersion").longValue())
            .isGreaterThan(version.longValue());

        assertThat(viewer.putBytes(path, PNG, "image/png").status()).isEqualTo(403);
        assertThat(stranger.putBytes(path, PNG, "image/png").status()).isEqualTo(404);
        assertThat(stranger.get(path).status()).isEqualTo(404);
        assertThat(browser().get(path).status()).isEqualTo(401);
        assertThat(ada.putBytes(path, "<svg onload=alert(1)>".getBytes(), "image/png").code())
            .isEqualTo("invalid_preview");
        byte[] huge = new byte[512 * 1024 + 1];
        System.arraycopy(PNG, 0, huge, 0, PNG.length);
        assertThat(ada.putBytes(path, huge, "image/png").code()).isEqualTo("preview_too_large");
        assertThat(ada.getBytes(path).body()).isEqualTo(newer);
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
