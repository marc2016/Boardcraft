package app.boardcraft;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Parking one's cursor in a parking lot on the live connection of a board. */
class ParkingTests extends IntegrationTest {

    private static final Duration A_MOMENT = Duration.ofMillis(300);

    @Test
    void everybodyParksAndUnparksAndEverybodySeesIt() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Workshop", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        String adasId = JsonPath.read(adasTab.next("init"), "$.you.id");
        String lot = UUID.randomUUID().toString();
        adasTab.put(lot(lot, 1, "Done"));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        assertThat(JsonPath.<List<Object>>read(viewersTab.next("init"), "$.parkings")).isEmpty();

        long seq = adasTab.send("park", Map.of("element", lot, "on", true));

        String own = adasTab.next("parking");
        assertThat(JsonPath.<Integer>read(own, "$.seq")).isEqualTo((int) seq);
        String parking = viewersTab.next("parking");
        assertThat(JsonPath.<String>read(parking, "$.by")).isEqualTo(adasId);
        assertThat(JsonPath.<List<String>>read(parking, "$.lots[*].element")).containsExactly(lot);
        assertThat(JsonPath.<List<String>>read(parking, "$.lots[0].people[*].name"))
            .containsExactly("Name of ada@example.com");

        // A viewer parks, too, and the lot itself stays theirs to look at only.
        viewersTab.send("park", Map.of("element", lot, "on", true));
        for (Socket tab : List.of(adasTab, viewersTab)) {
            assertThat(JsonPath.<List<String>>read(tab.next("parking"), "$.lots[0].people[*].accountId"))
                .containsExactly(idOf("ada@example.com"), idOf("viewer@example.com"));
        }

        // Unparking.
        adasTab.send("park", Map.of("element", lot, "on", false));
        assertThat(JsonPath.<List<String>>read(viewersTab.next("parking"), "$.lots[0].people[*].name"))
            .containsExactly("Name of viewer@example.com");

        // Kept when the board is opened again.
        String init = ada.socket(board).next("init");
        assertThat(JsonPath.<List<String>>read(init, "$.parkings[*].element")).containsExactly(lot);
        assertThat(JsonPath.<List<String>>read(init, "$.parkings[0].people[*].name"))
            .containsExactly("Name of viewer@example.com");
    }

    @Test
    void aPersonIsParkedInOneLotOnlyAndRepeatsChangeNothing() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        Socket other = ada.socket(board);
        other.next("init");
        String first = UUID.randomUUID().toString();
        String second = UUID.randomUUID().toString();
        tab.put(lot(first, 1, "Task 1"), lot(second, 2, "Task 2"));
        other.next("elements");
        tab.send("park", Map.of("element", first, "on", true));
        tab.next("parking");
        other.next("parking");

        tab.send("park", Map.of("element", second, "on", true));

        String moved = other.next("parking");
        assertThat(JsonPath.<List<String>>read(moved, "$.lots[*].element")).containsExactly(first, second);
        assertThat(JsonPath.<List<Object>>read(moved, "$.lots[0].people")).isEmpty();
        assertThat(JsonPath.<List<String>>read(moved, "$.lots[1].people[*].name")).hasSize(1);

        // Parking again where one is, or unparking where one is not: only the sender hears.
        tab.next("parking");
        long again = tab.send("park", Map.of("element", second, "on", true));
        assertThat(JsonPath.<Integer>read(tab.next("parking"), "$.seq")).isEqualTo((int) again);
        tab.send("park", Map.of("element", first, "on", false));
        assertThat(JsonPath.<List<Object>>read(tab.next("parking"), "$.lots[0].people")).isEmpty();
        assertThat(other.receives("parking", A_MOMENT)).isFalse();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_parkings").query(Integer.class).single()).isOne();
    }

    @Test
    void editorsEmptyALotAndViewersMayNot() {
        Browser ada = signedIn("ada@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Workshop", "viewer@example.com", "viewer");
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String lot = UUID.randomUUID().toString();
        String other = UUID.randomUUID().toString();
        adasTab.put(lot(lot, 1, "Done"), lot(other, 2, "Other"));
        adasTab.next("elements");
        Socket viewersTab = viewer.socket(board);
        viewersTab.next("init");
        viewersTab.send("park", Map.of("element", lot, "on", true));
        adasTab.next("parking");
        adasTab.send("park", Map.of("element", other, "on", true));
        adasTab.next("parking");
        viewersTab.next("parking");
        viewersTab.next("parking");

        viewersTab.send("unpark-all", Map.of("element", lot));
        assertThat(JsonPath.<String>read(viewersTab.next("refused"), "$.code")).isEqualTo("forbidden");

        adasTab.send("unpark-all", Map.of("element", lot));
        String emptied = viewersTab.next("parking");
        assertThat(JsonPath.<List<String>>read(emptied, "$.lots[*].element")).containsExactly(lot);
        assertThat(JsonPath.<List<Object>>read(emptied, "$.lots[0].people")).isEmpty();
        // The other lot is untouched.
        assertThat(JsonPath.<List<String>>read(ada.socket(board).next("init"), "$.parkings[*].element"))
            .containsExactly(other);
    }

    @Test
    void whatIsNotParkingInALotIsRefused() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Strict");
        Socket tab = ada.socket(board);
        tab.next("init");
        String lot = UUID.randomUUID().toString();
        String note = UUID.randomUUID().toString();
        tab.put(lot(lot, 1, "Done"), Map.of("id", note, "type", "note", "z", 2, "data",
                Map.of("x", 0, "y", 0, "w", 160, "h", 160, "color", "yellow", "text", "")));
        tab.next("elements");

        long notALot = tab.send("park", Map.of("element", note, "on", true));
        String refused = tab.next("refused");
        assertThat(JsonPath.<String>read(refused, "$.code")).isEqualTo("invalid_parking");
        assertThat(JsonPath.<Integer>read(refused, "$.seq")).isEqualTo((int) notALot);
        tab.send("unpark-all", Map.of("element", note));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_parking");
        tab.send("park", Map.of("element", "42", "on", true));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_parking");
        tab.send("park", Map.of("element", lot));
        assertThat(JsonPath.<String>read(tab.next("refused"), "$.code")).isEqualTo("invalid_parking");

        // A lot that is gone: handled, nothing stored.
        tab.delete(lot);
        tab.next("elements");
        long late = tab.send("park", Map.of("element", lot, "on", true));
        String answer = tab.next("parking");
        assertThat(JsonPath.<Integer>read(answer, "$.seq")).isEqualTo((int) late);
        assertThat(JsonPath.<List<Object>>read(answer, "$.lots[0].people")).isEmpty();
        assertThat(this.jdbc.sql("SELECT count(*) FROM element_parkings").query(Integer.class).single()).isZero();
    }

    @Test
    void aDuplicateStartsEmptyAndARestoredLotGetsItsPeopleBack() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        String board = sharedBoard(ada, "Workshop", "grace@example.com", "editor");
        Socket adasTab = ada.socket(board);
        Socket gracesTab = grace.socket(board);
        gracesTab.next("init");
        String lot = UUID.randomUUID().toString();
        adasTab.put(lot(lot, 1, "Done"));
        adasTab.next("elements");
        gracesTab.next("elements");
        gracesTab.send("park", Map.of("element", lot, "on", true));
        adasTab.next("parking");
        gracesTab.next("parking");

        // Duplicated: the copy is empty.
        String copy = UUID.randomUUID().toString();
        adasTab.put(lot(copy, 2, "Done"));
        adasTab.next("elements");
        assertThat(gracesTab.receives("parking", A_MOMENT)).isFalse();

        // Deleted: not sent with the board; undone: the people come back.
        adasTab.delete(lot);
        adasTab.next("elements");
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.parkings")).isEmpty();
        Map<String, Object> restored = new HashMap<>(lot(lot, 1, "Done"));
        restored.put("restore", true);
        adasTab.put(restored);
        String back = lastOf(gracesTab, "parking");
        assertThat(JsonPath.<List<String>>read(back, "$.lots[*].element")).containsExactly(lot);
        assertThat(JsonPath.<List<String>>read(back, "$.lots[0].people[*].name"))
            .containsExactly("Name of grace@example.com");
    }

    @Test
    void parkingElsewhereWhileALotIsDeletedLeavesItEmptyOnUndo() {
        Browser ada = signedIn("ada@example.com");
        String board = createBoard(ada, "Workshop");
        Socket tab = ada.socket(board);
        tab.next("init");
        String deleted = UUID.randomUUID().toString();
        String other = UUID.randomUUID().toString();
        tab.put(lot(deleted, 1, "Old"), lot(other, 2, "New"));
        tab.next("elements");
        tab.send("park", Map.of("element", deleted, "on", true));
        tab.next("parking");
        tab.delete(deleted);
        tab.next("elements");

        tab.send("park", Map.of("element", other, "on", true));
        // Only the lot that is on the board is told of.
        assertThat(JsonPath.<List<String>>read(tab.next("parking"), "$.lots[*].element")).containsExactly(other);
        Map<String, Object> restored = new HashMap<>(lot(deleted, 1, "Old"));
        restored.put("restore", true);
        tab.put(restored);
        tab.next("elements");

        assertThat(tab.receives("parking", A_MOMENT)).isFalse();
        assertThat(JsonPath.<List<String>>read(ada.socket(board).next("init"), "$.parkings[*].element"))
            .containsExactly(other);
    }

    @Test
    void removedMembersAndDeletedAccountsAreUnparked() {
        Browser ada = signedIn("ada@example.com");
        Browser grace = signedIn("grace@example.com");
        Browser viewer = signedIn("viewer@example.com");
        String board = sharedBoard(ada, "Workshop", "grace@example.com", "viewer");
        assertThat(ada.post("/api/boards/" + board + "/members", Map.of("email", "viewer@example.com", "role",
                "viewer")).status()).isEqualTo(201);
        Socket adasTab = ada.socket(board);
        adasTab.next("init");
        String lot = UUID.randomUUID().toString();
        adasTab.put(lot(lot, 1, "Done"));
        adasTab.next("elements");
        for (Browser browser : List.of(grace, viewer)) {
            Socket tab = browser.socket(board);
            tab.next("init");
            tab.send("park", Map.of("element", lot, "on", true));
            tab.next("parking");
        }

        ada.delete("/api/boards/" + board + "/members/" + idOf("grace@example.com"));
        String parkings = lastOf(adasTab, "parkings");
        assertThat(JsonPath.<List<String>>read(parkings, "$.parkings[0].people[*].name"))
            .containsExactly("Name of viewer@example.com");

        this.jdbc.sql("DELETE FROM accounts WHERE id = ?").param(UUID.fromString(idOf("viewer@example.com"))).update();
        assertThat(JsonPath.<List<Object>>read(ada.socket(board).next("init"), "$.parkings")).isEmpty();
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

    private static Map<String, Object> lot(String id, double z, String label) {
        return Map.of("id", id, "type", "parking", "z", z, "data",
                Map.of("x", 100, "y", 80, "w", 320, "h", 200, "label", label, "color", "green"));
    }
}
