package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** Note inboxes: opening them for guests, and guests sending notes through their link. */
class GuestNoteTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Test
    void editorsOpenAndCloseAnInboxAndEverybodySeesIt() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Retro", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String inbox = UUID.randomUUID().toString();
        adasTab.put(inbox(inbox, 1, 0, 0, 752, 568));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        assertThat(JsonPath.<List<Object>>read(viewersTab.next("init"), "$.inboxes")).isEmpty();

        // A viewer may not open it, and only the three durations are taken.
        viewersTab.send("inbox", Map.of("element", inbox, "open", 120));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");
        adasTab.send("inbox", Map.of("element", inbox, "open", 45));
        assertThat(JsonPath.<String>read(adasTab.next("refused"), "$.code")).isEqualTo("invalid_inbox");

        long seq = adasTab.send("inbox", Map.of("element", inbox, "open", 120));
        String own = adasTab.next("inbox");
        assertThat(JsonPath.<Integer>read(own, "$.seq")).isEqualTo((int) seq);
        String opened = viewersTab.next("inbox");
        assertThat(JsonPath.<Boolean>read(opened, "$.open")).isTrue();
        String url = JsonPath.read(opened, "$.url");
        assertThat(url).contains("/g/");
        assertThat(JsonPath.<Long>read(opened, "$.closesAt"))
            .isCloseTo(this.clock.instant().plus(Duration.ofHours(2)).toEpochMilli(), within(2_000L));
        assertThat(JsonPath.<List<String>>read(ada.socket(board).next("init"), "$.inboxes[*].url"))
            .containsExactly(url);

        Browser guest = browser();
        assertThat(guest.get("/api/guest/inboxes/" + token(url)).<String>read("$.board")).isEqualTo("Retro");

        // Reopening gives a new link and ends the old one.
        adasTab.send("inbox", Map.of("element", inbox, "open", 30));
        String reopened = viewersTab.next("inbox");
        assertThat(JsonPath.<String>read(reopened, "$.url")).isNotEqualTo(url);
        assertThat(guest.get("/api/guest/inboxes/" + token(url)).code()).isEqualTo("closed");

        adasTab.send("inbox", Map.of("element", inbox, "open", false));
        assertThat(JsonPath.<Boolean>read(viewersTab.next("inbox"), "$.open")).isFalse();
        assertThat(guest.get("/api/guest/inboxes/" + token(JsonPath.read(reopened, "$.url"))).status())
            .isEqualTo(404);
    }

    @Test
    void anInboxClosesWhenItsTimeRunsOut() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        String inbox = UUID.randomUUID().toString();
        tab.put(inbox(inbox, 1, 0, 0, 752, 568));
        tab.next("elements");
        tab.send("inbox", Map.of("element", inbox, "open", 30));
        String url = JsonPath.read(tab.next("inbox"), "$.url");

        this.clock.advance(Duration.ofMinutes(30));

        assertThat(JsonPath.<Boolean>read(tab.next("inbox"), "$.open")).isFalse();
        assertThat(browser().get("/api/guest/inboxes/" + token(url)).code()).isEqualTo("closed");
    }

    @Test
    void guestsSendNotesThatLandInTheFreeCellsOfTheZone() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        String inbox = UUID.randomUUID().toString();
        // Two cells wide and one row high.
        tab.put(inbox(inbox, 1, 100, 100, 384, 384));
        tab.next("elements");
        String token = open(tab, inbox);
        Browser guest = browser();
        Map<String, Object> note = note("More breaks", "pink", "Lena");

        assertThat(guest.post("/api/guest/inboxes/" + token + "/notes", note).status()).isEqualTo(204);

        String first = tab.next("elements");
        assertThat(JsonPath.<String>read(first, "$.by")).isEqualTo("guest");
        assertThat(JsonPath.<String>read(first, "$.elements[0].type")).isEqualTo("note");
        assertThat(JsonPath.<Map<String, Object>>read(first, "$.elements[0].data")).containsEntry("x", 116.0)
            .containsEntry("y", 300.0)
            .containsEntry("color", "pink")
            .containsEntry("text", "More breaks")
            .containsEntry("guest", "Lena");
        assertThat(JsonPath.<Double>read(first, "$.elements[0].z")).isEqualTo(2.0);

        guest.post("/api/guest/inboxes/" + token + "/notes", note("Second", "yellow", null));
        String second = tab.next("elements");
        assertThat(JsonPath.<Double>read(second, "$.elements[0].data.x")).isEqualTo(300.0);
        assertThat(JsonPath.<Map<String, Object>>read(second, "$.elements[0].data")).doesNotContainKey("guest");

        // The zone is full: the inbox grows by a row, and the note goes there.
        guest.post("/api/guest/inboxes/" + token + "/notes", note("Third", "yellow", ""));
        String third = tab.next("elements");
        assertThat(JsonPath.<String>read(third, "$.elements[0].id")).isEqualTo(inbox);
        assertThat(JsonPath.<Double>read(third, "$.elements[0].data.h")).isEqualTo(568.0);
        assertThat(JsonPath.<Map<String, Object>>read(third, "$.elements[1].data")).containsEntry("x", 116.0)
            .containsEntry("y", 484.0);

        // A note moved away frees its cell.
        String firstId = JsonPath.read(first, "$.elements[0].id");
        Map<String, Object> moved = new HashMap<>(Map.of("x", 2000, "y", 2000, "w", 168, "h", 168, "color", "pink",
                "text", "More breaks"));
        tab.put(Map.of("id", firstId, "type", "note", "z", 2, "data", moved));
        tab.next("elements");
        guest.post("/api/guest/inboxes/" + token + "/notes", note("Fourth", "green", null));
        assertThat(JsonPath.<Map<String, Object>>read(tab.next("elements"), "$.elements[0].data"))
            .containsEntry("x", 116.0)
            .containsEntry("y", 300.0);
    }

    @Test
    void notesArriveAlsoWhenNobodyHasTheBoardOpen() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        String inbox = UUID.randomUUID().toString();
        tab.put(inbox(inbox, 1, 0, 0, 752, 568));
        tab.next("elements");
        String token = open(tab, inbox);
        tab.close();

        assertThat(browser().post("/api/guest/inboxes/" + token + "/notes", note("Hello", "blue", null)).status())
            .isEqualTo(204);

        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.elements[?(@.type == 'note')].data.text"))
            .containsExactly("Hello");
    }

    @Test
    void guestsLearnNothingAndAreLimited() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        String inbox = UUID.randomUUID().toString();
        tab.put(inbox(inbox, 1, 0, 0, 752, 568));
        tab.next("elements");
        String token = open(tab, inbox);
        Browser guest = browser();

        Browser.Response described = guest.get("/api/guest/inboxes/" + token);
        assertThat(JsonPath.<Map<String, Object>>read(described.body(), "$")).containsOnlyKeys("board", "label");
        assertThat(guest.get("/api/guest/inboxes/never-was").code()).isEqualTo("closed");
        assertThat(guest.post("/api/guest/inboxes/never-was/notes", note("x", "pink", null)).code())
            .isEqualTo("closed");
        // Everything else about the board still needs an account.
        assertThat(guest.get("/api/boards/" + board).status()).isEqualTo(401);

        String path = "/api/guest/inboxes/" + token + "/notes";
        assertThat(guest.post(path, note("", "pink", null)).code()).isEqualTo("invalid_note");
        assertThat(guest.post(path, note("x".repeat(501), "pink", null)).code()).isEqualTo("invalid_note");
        assertThat(guest.post(path, note("x", "red", null)).code()).isEqualTo("invalid_note");
        assertThat(guest.post(path, note("x", "pink", "y".repeat(41))).code()).isEqualTo("invalid_note");
        assertThat(guest.postWithoutCsrfToken(path, note("x", "pink", null)).status()).isEqualTo(403);

        for (int i = 0; i < 10; i++) {
            assertThat(guest.post(path, note("Note " + i, "yellow", null)).status()).isEqualTo(204);
        }
        Browser.Response tooFast = guest.post(path, note("Eleven", "yellow", null));
        assertThat(tooFast.status()).isEqualTo(429);
        assertThat(tooFast.code()).isEqualTo("too_fast");
        this.clock.advance(Duration.ofMinutes(1));
        assertThat(guest.post(path, note("Later", "yellow", null)).status()).isEqualTo(204);
        assertThat(this.jdbc.sql("SELECT count(*) FROM board_elements WHERE type = 'note'").query(Integer.class)
            .single()).isEqualTo(11);
    }

    @Test
    void anInboxTakesAtMostThreeHundredNotesPerOpening() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        String inbox = UUID.randomUUID().toString();
        tab.put(inbox(inbox, 1, 0, 0, 752, 568));
        tab.next("elements");
        String token = open(tab, inbox);
        this.jdbc.sql("UPDATE note_inboxes SET received = 300").update();

        assertThat(browser().post("/api/guest/inboxes/" + token + "/notes", note("x", "pink", null)).code())
            .isEqualTo("inbox_full");
    }

    @Test
    void copiesAndUndoneInboxesAreClosed() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Retro");
        Socket tab = ada.socket(board);
        tab.next("init");
        String inbox = UUID.randomUUID().toString();
        tab.put(inbox(inbox, 1, 0, 0, 752, 568));
        tab.next("elements");
        String token = open(tab, inbox);

        Browser.Response copy = ada.post("/api/boards/" + board + "/duplicate", Map.of());
        assertThat(JsonPath.<List<Object>>read(ada.socket(copy.read("$.id")).next("init"), "$.inboxes")).isEmpty();

        tab.delete(inbox);
        tab.next("elements");
        assertThat(JsonPath.<Boolean>read(tab.next("inbox"), "$.open")).isFalse();
        assertThat(browser().get("/api/guest/inboxes/" + token).code()).isEqualTo("closed");
        Map<String, Object> restored = new HashMap<>(inbox(inbox, 1, 0, 0, 752, 568));
        restored.put("restore", true);
        tab.put(restored);
        tab.next("elements");
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.inboxes")).isEmpty();
        assertThat(tab.receives("inbox", A_MOMENT)).isFalse();
    }

    private static String open(Socket tab, String inbox) {
        tab.send("inbox", Map.of("element", inbox, "open", 120));
        return token(JsonPath.read(tab.next("inbox"), "$.url"));
    }

    private static String token(String url) {
        return url.substring(url.lastIndexOf('/') + 1);
    }

    private static Map<String, Object> note(String text, String color, String name) {
        Map<String, Object> note = new HashMap<>(Map.of("text", text, "color", color, "device", "phone-1"));
        if (name != null) {
            note.put("name", name);
        }
        return note;
    }

    private static Map<String, Object> inbox(String id, double z, double x, double y, double w, double h) {
        return Map.of("id", id, "type", "inbox", "z", z, "data",
                Map.of("x", x, "y", y, "w", w, "h", h, "label", "Add your notes", "color", "blue"));
    }

    private String sharedBoard(Browser owner, String name, String email, String role) {
        String board = createBoard(owner, name);
        assertThat(owner.post("/api/boards/" + board + "/members", Map.of("email", email, "role", role)).status())
            .isEqualTo(201);
        return board;
    }
}
