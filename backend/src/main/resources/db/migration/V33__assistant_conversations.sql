-- What a person and the assistant said on a board (change assistant-kept-conversation):
-- kept for that person only, so that it is there again in another tab or on
-- another device. Board and account are readable, for deleting; the turns are
-- encrypted under BOARDCRAFT_ENCRYPTION_KEY.
CREATE TABLE assistant_conversations (
    id         uuid PRIMARY KEY,
    board_id   uuid        NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    updated_at timestamptz NOT NULL,
    UNIQUE (board_id, account_id)
);

CREATE INDEX assistant_conversations_account_id_idx ON assistant_conversations (account_id);
CREATE INDEX assistant_conversations_updated_at_idx ON assistant_conversations (updated_at);

CREATE TABLE assistant_turns (
    conversation_id uuid        NOT NULL REFERENCES assistant_conversations (id) ON DELETE CASCADE,
    position        bigint      NOT NULL,
    created_at      timestamptz NOT NULL,
    body            bytea       NOT NULL,
    PRIMARY KEY (conversation_id, position)
);

-- A person who is no member of a board any more loses the conversation with it,
-- in the same transaction and wherever the membership ends: removed, left, a
-- shared folder taken back.
CREATE FUNCTION forget_assistant_conversation() RETURNS trigger AS $$
BEGIN
    DELETE FROM assistant_conversations c
    WHERE c.board_id = OLD.board_id
      AND c.account_id = OLD.account_id
      AND NOT EXISTS (SELECT 1 FROM board_members m
                      WHERE m.board_id = OLD.board_id AND m.account_id = OLD.account_id);
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER board_members_forget_assistant_conversation
    AFTER DELETE ON board_members
    FOR EACH ROW EXECUTE FUNCTION forget_assistant_conversation();
