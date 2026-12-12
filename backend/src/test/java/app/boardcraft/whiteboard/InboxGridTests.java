package app.boardcraft.whiteboard;

import java.util.List;

import org.junit.jupiter.api.Test;

import app.boardcraft.whiteboard.InboxGrid.Box;
import app.boardcraft.whiteboard.InboxGrid.Place;

import static org.assertj.core.api.Assertions.assertThat;

class InboxGridTests {

    /** Two cells wide, one row high. */
    private static final Box INBOX = new Box(0, 0, 384, 384);

    @Test
    void theFirstNoteGoesToTheFirstCell() {
        assertThat(InboxGrid.place(INBOX, List.of())).isEqualTo(new Place(16, 200, 384));
    }

    @Test
    void aCellIsTakenByAnyNoteOverlappingIt() {
        Box askew = new Box(100, 250, 168, 168);
        assertThat(InboxGrid.place(INBOX, List.of(askew))).isEqualTo(new Place(16, 200 + 184, 568));
        Box first = new Box(16, 200, 168, 168);
        assertThat(InboxGrid.place(INBOX, List.of(first))).isEqualTo(new Place(200, 200, 384));
    }

    @Test
    void aFullZoneGrowsByOneRow() {
        List<Box> full = List.of(new Box(16, 200, 168, 168), new Box(200, 200, 168, 168));
        assertThat(InboxGrid.place(INBOX, full)).isEqualTo(new Place(16, 384, 568));
    }

    @Test
    void countsColumnsAndRows() {
        assertThat(InboxGrid.columns(752)).isEqualTo(4);
        assertThat(InboxGrid.rows(568)).isEqualTo(2);
        assertThat(InboxGrid.columns(100)).isEqualTo(1);
    }
}
