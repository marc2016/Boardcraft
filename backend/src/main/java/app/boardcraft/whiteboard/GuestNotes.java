package app.boardcraft.whiteboard;

import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import app.boardcraft.web.ApiException;
import app.boardcraft.whiteboard.BoardRooms.GuestNote;

/**
 * What a guest without an account can do with the link of an open note inbox:
 * read the board's name and the inbox label, and add sticky notes to it.
 * Nothing else of the board is told; a closed inbox and a link that never
 * existed are answered alike.
 */
@Service
public class GuestNotes {

    /** The board and the inbox as a guest sees them. */
    public record Inbox(String board, String label) {
    }

    /** The longest note a guest can send. */
    static final int MAX_TEXT = 500;

    private static final Set<String> NOTE_COLOURS = Set.of("yellow", "orange", "pink", "purple", "blue", "green");

    private final NoteInboxes inboxes;

    private final BoardElements elements;

    private final BoardRooms rooms;

    private final GuestLimits limits;

    private final JdbcClient jdbc;

    GuestNotes(NoteInboxes inboxes, BoardElements elements, BoardRooms rooms, GuestLimits limits, JdbcClient jdbc) {
        this.inboxes = inboxes;
        this.elements = elements;
        this.rooms = rooms;
        this.limits = limits;
        this.jdbc = jdbc;
    }

    public Inbox describe(String token) {
        NoteInboxes.Open open = open(token);
        Element element = this.elements.find(open.boardId(), open.elementId());
        if (element == null) {
            throw closed();
        }
        String board = this.jdbc.sql("SELECT name FROM boards WHERE id = ?")
            .param(open.boardId())
            .query(String.class)
            .single();
        return new Inbox(board, element.data().path("label").asString(""));
    }

    /** Adds a note from a guest. The device is any id the guest's browser keeps; the address is the network's. */
    public void send(String token, String color, String text, String name, String device, String address) {
        if (text == null || text.isBlank() || text.length() > MAX_TEXT || color == null
                || !NOTE_COLOURS.contains(color) || (name != null && (name.length() > ElementCheck.MAX_GUEST_NAME
                        || name.indexOf('\n') >= 0 || name.indexOf('\r') >= 0))
                || device == null || device.isBlank() || device.length() > 64) {
            throw ApiException.badRequest("invalid_note", "A note needs a text of 1 to 500 characters and a colour.");
        }
        NoteInboxes.Open open = open(token);
        long wait = this.limits.take(device, address == null ? "" : address);
        if (wait > 0) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_fast", "Too many notes; wait a moment.", wait);
        }
        GuestNote added = this.rooms.addGuestNote(open, color, text, name);
        switch (added) {
            case ADDED -> {
            }
            case CLOSED -> throw closed();
            case FULL -> throw ApiException.conflict("inbox_full", "This inbox takes no more notes.");
            case BOARD_FULL -> throw ApiException.conflict("board_full", "The board holds no more elements.");
        }
    }

    private NoteInboxes.Open open(String token) {
        Optional<NoteInboxes.Open> open = token == null || token.length() > 64 ? Optional.empty()
                : this.inboxes.byToken(token);
        return open.orElseThrow(GuestNotes::closed);
    }

    private static ApiException closed() {
        return new ApiException(HttpStatus.NOT_FOUND, "closed", "This inbox is closed.");
    }
}
