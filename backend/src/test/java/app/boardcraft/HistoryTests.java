package app.boardcraft;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import app.boardcraft.images.BoardImages;
import app.boardcraft.whiteboard.BoardHistory;
import app.boardcraft.whiteboard.HistoryAccess;

import static org.assertj.core.api.Assertions.assertThat;

/** The history of a board (#8): what is recorded, who may read it, the switches, and the cleanup. */
class HistoryTests extends IntegrationTest {

    @Autowired
    BoardHistory history;

    @Autowired
    BoardImages images;

    private final String first = UUID.randomUUID().toString();

    private final String second = UUID.randomUUID().toString();

    @BeforeEach
    void everyThirdStepAFrame() {
        HistoryAccess.frameEvery(3);
    }

    @AfterEach
    void framesAsUsual() {
        HistoryAccess.frameEvery(200);
    }

    @Test
    void everyStoredChangeIsAStep() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(this.first, "One"));
        tab.next("elements");
        tab.put(note(this.first, "One, changed"), note(this.second, "Two"));
        tab.next("elements");
        tab.delete(this.first);
        tab.next("elements");
        // Deleting what is gone stores nothing, and records nothing.
        tab.delete(this.first);
        tab.send("react", Map.of("element", this.second, "emoji", "thumbs-up", "on", true));
        tab.next("reactions");

        Browser.Response range = ada.get("/api/boards/" + board + "/history");
        assertThat(range.status()).isEqualTo(200);
        assertThat(range.<Integer>read("$.first")).isZero();
        assertThat(range.<Integer>read("$.last")).isEqualTo(3);
        assertThat(range.<String>read("$.people['" + idOf("ada@example.com") + "']"))
            .isEqualTo("Name of ada@example.com");

        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=3");
        assertThat(page.<Integer>read("$.frame.seq")).isZero();
        assertThat(page.<List<Object>>read("$.frame.elements")).isEmpty();
        assertThat(page.<List<Integer>>read("$.steps[*].seq")).containsExactly(1, 2, 3);
        assertThat(page.<List<String>>read("$.steps[1].elements[*].data.text")).containsExactly("One, changed",
                "Two");
        assertThat(page.<List<Boolean>>read("$.steps[2].elements[*].deleted")).containsExactly(true);
        assertThat(page.<String>read("$.steps[0].by")).isEqualTo(idOf("ada@example.com"));

        // Step 3 is a multiple of three: a frame holds the board after it.
        Browser.Response late = ada.get("/api/boards/" + board + "/history/steps?from=3&to=3");
        assertThat(late.<Integer>read("$.frame.seq")).isEqualTo(3);
        assertThat(late.<List<String>>read("$.frame.elements[*].id")).containsExactly(this.second);
        assertThat(late.<List<Object>>read("$.steps")).isEmpty();
    }

    @Test
    void membersReadTheHistoryAndOthersDoNot() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        Browser stranger = signedIn("stranger@example.com");
        String board = createBoard(ada, "Retro");
        assertThat(ada.post("/api/boards/" + board + "/members",
                Map.of("email", "viewer@example.com", "role", "viewer")).status()).isEqualTo(201);
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(this.first, "One"));
        tab.next("elements");
        // A viewer's change is refused and leaves no step.
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");
        viewersTab.put(note(this.second, "Mine"));
        viewersTab.next("refused");

        assertThat(viewer.get("/api/boards/" + board + "/history").<Integer>read("$.last")).isEqualTo(1);
        assertThat(stranger.get("/api/boards/" + board + "/history").status()).isEqualTo(404);
        assertThat(stranger.get("/api/boards/" + board + "/history/steps?from=0&to=1").status()).isEqualTo(404);
        assertThat(ada.get("/api/boards/" + board).<Boolean>read("$.history")).isTrue();
        assertThat(ada.get("/api/boards/" + board).<Boolean>read("$.historyAvailable")).isTrue();
    }

    @Test
    void theOwnerSwitchesTheBoardsHistoryAndAPauseBecomesOneStep() {
        Browser ada = signedIn("ada@example.com");
        Browser editor = signedIn("editor@example.com");
        String board = createBoard(ada, "Retro");
        assertThat(ada.post("/api/boards/" + board + "/members",
                Map.of("email", "editor@example.com", "role", "editor")).status()).isEqualTo(201);
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(this.first, "One"));
        tab.next("elements");

        assertThat(editor.put("/api/boards/" + board + "/history", Map.of("on", false)).status()).isEqualTo(403);
        assertThat(ada.put("/api/boards/" + board + "/history", Map.of("on", false)).status()).isEqualTo(200);
        tab.put(note(this.first, "Changed unseen"));
        tab.next("elements");
        assertThat(ada.get("/api/boards/" + board + "/history").status()).isEqualTo(404);
        assertThat(ada.get("/api/boards/" + board).<Boolean>read("$.history")).isFalse();

        assertThat(ada.put("/api/boards/" + board + "/history", Map.of("on", true)).status()).isEqualTo(200);
        tab.put(note(this.second, "Two"));
        tab.next("elements");

        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=10");
        assertThat(page.<List<Integer>>read("$.steps[*].seq")).containsExactly(1, 2, 3);
        assertThat(page.<List<String>>read("$.steps[*].kind")).containsExactly("change", "gap", "change");
        assertThat(page.<List<String>>read("$.steps[1].elements[*].data.text")).containsExactly("Changed unseen");
    }

    @Test
    void theAdministratorSwitchesHistoryForEveryBoard() {
        Browser admin = signedIn("admin@example.com");
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        assertThat(ada.put("/api/admin/settings", Map.of("boardHistory", false)).status()).isEqualTo(403);
        assertThat(admin.put("/api/admin/settings", Map.of("boardHistory", false)).<Boolean>read("$.boardHistory"))
            .isFalse();
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(this.first, "One"));
        tab.next("elements");

        assertThat(ada.get("/api/boards/" + board + "/history").code()).isEqualTo("history_off");
        assertThat(ada.get("/api/boards/" + board).<Boolean>read("$.historyAvailable")).isFalse();
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_history_steps").query(Long.class).single()).isZero();

        admin.put("/api/admin/settings", Map.of("boardHistory", true));
        tab.put(note(this.second, "Two"));
        tab.next("elements");
        // The board had no history yet: it starts with a frame of what was there.
        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=10");
        assertThat(page.<List<String>>read("$.frame.elements[*].id")).containsExactly(this.first);
        assertThat(page.<List<String>>read("$.steps[*].kind")).containsExactly("change");
    }

    @Test
    void oldStepsAreFoldedIntoAFrame() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(note(this.first, "One"));
        tab.next("elements");
        tab.put(note(this.first, "One, changed"));
        tab.next("elements");
        this.clock.advance(Duration.ofDays(91));
        tab.put(note(this.second, "Two"));
        tab.next("elements");

        assertThat(this.history.fold()).isEqualTo(1);

        Browser.Response range = ada.get("/api/boards/" + board + "/history");
        assertThat(range.<Integer>read("$.first")).isEqualTo(2);
        assertThat(range.<Integer>read("$.last")).isEqualTo(3);
        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=2&to=3");
        assertThat(page.<List<String>>read("$.frame.elements[*].data.text")).containsExactly("One, changed");
        assertThat(page.<List<Integer>>read("$.steps[*].seq")).containsExactly(3);
        assertThat(this.history.fold()).isZero();
    }

    @Test
    void anImageIsKeptWhileTheHistoryShowsIt() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Pictures");
        Browser.Response uploaded = ada.postBytes("/api/boards/" + board + "/images", Images.png(32, 24), "image/png");
        assertThat(uploaded.status()).isEqualTo(201);
        String image = uploaded.read("$.id");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(ImageTests.imageElement(this.first, image, "photo.png"));
        tab.next("elements");
        tab.delete(this.first);
        tab.next("elements");
        tab.close();

        // The tombstone is gone after a month, but the history still shows the image.
        this.clock.advance(Duration.ofDays(31));
        this.jdbc.sql("DELETE FROM board_elements").update();
        assertThat(this.images.purge()).isZero();

        // Folded, the history starts after the image was deleted.
        this.clock.advance(Duration.ofDays(60));
        this.history.fold();
        assertThat(this.images.purge()).isEqualTo(1);
    }

    @Test
    void anonymousVotingDotsNameNobody() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        tab.put(dot(this.first, null));
        tab.next("elements");
        tab.put(dot(this.second, "Ada"));
        tab.next("elements");
        tab.delete(this.first);
        tab.next("elements");

        Browser.Response page = ada.get("/api/boards/" + board + "/history/steps?from=0&to=3");
        assertThat(page.<List<Integer>>read("$.steps[*].seq")).containsExactly(1, 2, 3);
        // Placing and taking away an anonymous dot is recorded without a person; a named dot is not.
        assertThat(page.<String>read("$.steps[0].by")).isNull();
        assertThat(page.<String>read("$.steps[0].guest")).isNull();
        assertThat(page.<String>read("$.steps[1].by")).isEqualTo(idOf("ada@example.com"));
        assertThat(page.<String>read("$.steps[2].by")).isNull();
    }

    private static Map<String, Object> dot(String id, String name) {
        Map<String, Object> data = new java.util.HashMap<>(
                Map.of("x", 100, "y", 80, "w", 36, "h", 36, "color", "blue"));
        if (name != null) {
            data.put("name", name);
        }
        return Map.of("id", id, "type", "dot", "z", 1, "data", data);
    }

    private static Map<String, Object> note(String id, String text) {
        return Map.of("id", id, "type", "note", "z", 1, "data",
                Map.of("x", 100, "y", 80, "w", 160, "h", 160, "color", "yellow", "text", text));
    }
}
