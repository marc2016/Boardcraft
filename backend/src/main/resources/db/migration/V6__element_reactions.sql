-- Reactions of people to elements: one row per element, emoji and person. They
-- are a set, so that reactions at the same moment never overwrite each other;
-- see design.md of add-note-reactions. A deleted element keeps its row as a
-- tombstone, and so its reactions stay until the tombstone is purged.
CREATE TABLE element_reactions (
    board_id   uuid        NOT NULL,
    element_id uuid        NOT NULL,
    emoji      text        NOT NULL
        CHECK (emoji IN ('thumbs-up', 'thumbs-down', 'heart', 'party', 'laugh', 'thinking')),
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL,
    PRIMARY KEY (board_id, element_id, emoji, account_id),
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE
);

CREATE INDEX element_reactions_account_idx ON element_reactions (account_id);
