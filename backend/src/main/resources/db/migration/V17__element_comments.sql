-- Comments of people on elements of a board (#11). They go with the element when it is deleted for good,
-- and with the person when their account is deleted.
CREATE TABLE element_comments (
    id         uuid        PRIMARY KEY,
    board_id   uuid        NOT NULL,
    element_id uuid        NOT NULL,
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    text       text        NOT NULL CHECK (char_length(text) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL,
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE
);

CREATE INDEX element_comments_element_idx ON element_comments (board_id, element_id, created_at);
CREATE INDEX element_comments_account_idx ON element_comments (account_id);
