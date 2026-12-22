-- Personal access tokens can be limited to one board (#409). Without a board,
-- a token reaches every board of its account, as before.
ALTER TABLE access_tokens ADD COLUMN board_id uuid REFERENCES boards (id) ON DELETE CASCADE;

CREATE INDEX access_tokens_board_idx ON access_tokens (board_id) WHERE board_id IS NOT NULL;
