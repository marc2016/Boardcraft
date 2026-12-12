package app.boardcraft.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import app.boardcraft.whiteboard.GuestNotes;
import app.boardcraft.whiteboard.GuestNotes.Inbox;

/**
 * The link of an open note inbox, for guests who need no account: the only
 * part of the API that changes a board without anybody signed in.
 */
@RestController
@RequestMapping("/api/guest/inboxes")
class GuestInboxController {

    record NoteRequest(String color, String text, String name, String device) {
    }

    private final GuestNotes notes;

    GuestInboxController(GuestNotes notes) {
        this.notes = notes;
    }

    @GetMapping("/{token}")
    Inbox describe(@PathVariable String token) {
        return this.notes.describe(token);
    }

    @PostMapping("/{token}/notes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void send(@PathVariable String token, @RequestBody NoteRequest note, HttpServletRequest request) {
        this.notes.send(token, note.color(), note.text(), note.name(), note.device(), request.getRemoteAddr());
    }
}
