-- Who parked their cursor in which parking lot, see design.md of
-- add-cursor-parking-lot. A person is parked in at most one lot per board,
-- hence the key. Parking is kept out of the element's data, so that it is no
-- element change and never races with an edit of the lot. A deleted lot keeps
-- its rows as long as its tombstone, so that undoing the deletion brings its
-- people back.
CREATE TABLE element_parkings (
    board_id   uuid        NOT NULL,
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    element_id uuid        NOT NULL,
    parked_at  timestamptz NOT NULL,
    PRIMARY KEY (board_id, account_id),
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE
);

CREATE INDEX element_parkings_element_idx ON element_parkings (board_id, element_id);
