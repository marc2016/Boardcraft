-- The AI assistant on a board (change add-assistant-panel).

-- API keys of AI providers: one for the server (scope 'server') and at most one
-- per board (scope = the board's id). The key itself is stored encrypted under
-- BOARDCRAFT_ENCRYPTION_KEY; last_four is what the settings show of it.
CREATE TABLE assistant_keys (
    scope     text PRIMARY KEY,
    board_id  uuid UNIQUE REFERENCES boards (id) ON DELETE CASCADE,
    provider  text        NOT NULL,
    address   text,
    model     text        NOT NULL,
    secret    bytea       NOT NULL,
    last_four text        NOT NULL,
    set_by    uuid REFERENCES accounts (id) ON DELETE SET NULL,
    set_at    timestamptz NOT NULL,
    CHECK ((scope = 'server') = (board_id IS NULL))
);

-- What the owners of a board set for its assistant. A board without a row has
-- the defaults.
CREATE TABLE assistant_boards (
    board_id     uuid PRIMARY KEY REFERENCES boards (id) ON DELETE CASCADE,
    enabled      boolean NOT NULL DEFAULT true,
    person_limit integer NOT NULL DEFAULT 200,
    board_limit  integer NOT NULL DEFAULT 1000
);

-- Requests and tokens per person, board and day, apart for the server's key
-- ('server') and the board's own ('board'). Counts only: no texts are kept.
CREATE TABLE assistant_usage (
    account_id    uuid    NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    board_id      uuid    NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    day           date    NOT NULL,
    scope         text    NOT NULL,
    requests      integer NOT NULL DEFAULT 0,
    input_tokens  bigint  NOT NULL DEFAULT 0,
    output_tokens bigint  NOT NULL DEFAULT 0,
    PRIMARY KEY (account_id, board_id, day, scope)
);

CREATE INDEX assistant_usage_day ON assistant_usage (day, scope);
