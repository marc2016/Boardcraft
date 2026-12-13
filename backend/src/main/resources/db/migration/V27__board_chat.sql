-- The chat of a board (#241): short messages of the people on it, members and guests.
-- A message goes with the board and with the account of its writer. A guest's message
-- keeps the guest's name, so that it stays readable after the guest link ends.
CREATE TABLE board_chat_messages (
    id         uuid        PRIMARY KEY,
    board_id   uuid        NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    account_id uuid        REFERENCES accounts (id) ON DELETE CASCADE,
    guest_id   uuid        REFERENCES board_guests (id) ON DELETE SET NULL,
    guest_name text,
    text       text        NOT NULL CHECK (char_length(text) BETWEEN 1 AND 1000),
    created_at timestamptz NOT NULL,
    CHECK (account_id IS NOT NULL OR guest_name IS NOT NULL)
);

CREATE INDEX board_chat_messages_board_idx ON board_chat_messages (board_id, created_at DESC, id DESC);
CREATE INDEX board_chat_messages_account_idx ON board_chat_messages (account_id);
CREATE INDEX board_chat_messages_guest_idx ON board_chat_messages (guest_id);
