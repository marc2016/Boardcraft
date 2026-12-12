-- Templates: snapshots of boards that every user of the instance can start a
-- board from, and their ratings; see design.md of add-shared-templates.

-- A template's snapshot is kept as a board of kind 'template'. It has no
-- members, so no list, socket or preview of boards ever reaches it.
ALTER TABLE boards
    ADD COLUMN kind text NOT NULL DEFAULT 'board' CHECK (kind IN ('board', 'template'));

CREATE TABLE templates (
    id              uuid PRIMARY KEY,
    -- The snapshot. Removing the template removes it, with its elements and picture.
    board_id        uuid        NOT NULL UNIQUE REFERENCES boards (id) ON DELETE CASCADE,
    -- The board it was published from. A board is the source of at most one
    -- template, and deleting the board keeps the template.
    source_board_id uuid UNIQUE REFERENCES boards (id) ON DELETE SET NULL,
    -- Templates stay when their author's account is deleted.
    author_id       uuid REFERENCES accounts (id) ON DELETE SET NULL,
    name            text        NOT NULL,
    description     text        NOT NULL DEFAULT '',
    published_at    timestamptz NOT NULL,
    updated_at      timestamptz NOT NULL
);

CREATE TABLE template_ratings (
    template_id uuid        NOT NULL REFERENCES templates (id) ON DELETE CASCADE,
    account_id  uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    stars       smallint    NOT NULL CHECK (stars BETWEEN 1 AND 5),
    rated_at    timestamptz NOT NULL,
    PRIMARY KEY (template_id, account_id)
);

CREATE INDEX template_ratings_account_id_idx ON template_ratings (account_id);
