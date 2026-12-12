-- Note inboxes that are open for guests: whoever has the link may add sticky
-- notes to that inbox. The inbox itself (place, size, label, colour) is element
-- data and can be undone and copied; this is not, so that a copy, a template or
-- an undo never carries a link. No row, or a closing time in the past, means
-- closed. See design.md of add-qr-guest-notes.
CREATE TABLE note_inboxes (
    board_id   uuid        NOT NULL,
    element_id uuid        NOT NULL,
    -- New at every opening; the link and the QR code carry it.
    token      text        NOT NULL UNIQUE,
    opened_by  uuid        REFERENCES accounts (id) ON DELETE SET NULL,
    opened_at  timestamptz NOT NULL,
    closes_at  timestamptz NOT NULL,
    -- Notes received since this opening, against the limit per opening.
    received   integer     NOT NULL DEFAULT 0,
    PRIMARY KEY (board_id, element_id),
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE
);
