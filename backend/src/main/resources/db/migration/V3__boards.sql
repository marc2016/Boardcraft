-- Boards, who may do what on them, invite links, and personal folders.

CREATE TABLE boards (
    id             uuid PRIMARY KEY,
    name           text        NOT NULL,
    created_at     timestamptz NOT NULL,
    -- Creating, renaming and, later, changing the content count as work.
    last_edited_at timestamptz NOT NULL,
    last_edited_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    -- The last time any member opened the page of the board.
    last_opened_at timestamptz,
    last_opened_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    -- Set while the board is in the trash of its owner.
    deleted_at     timestamptz
);

CREATE INDEX boards_deleted_at_idx ON boards (deleted_at) WHERE deleted_at IS NOT NULL;

-- A person's own filing system. Folders hold boards only.
CREATE TABLE folders (
    id         uuid PRIMARY KEY,
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    name       text        NOT NULL,
    created_at timestamptz NOT NULL
);

CREATE INDEX folders_account_id_idx ON folders (account_id);

-- One row per person and board, the owner included. This is the only source of access.
CREATE TABLE board_members (
    board_id       uuid        NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    account_id     uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    role           text        NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
    -- Where this person filed the board; null is the top level. A deleted folder
    -- gives its boards back to the top level.
    folder_id      uuid REFERENCES folders (id) ON DELETE SET NULL,
    added_at       timestamptz NOT NULL,
    -- The last time this person opened the board, for the view "Recent".
    last_opened_at timestamptz,
    PRIMARY KEY (board_id, account_id)
);

CREATE INDEX board_members_account_id_idx ON board_members (account_id);
CREATE UNIQUE INDEX board_members_owner_key ON board_members (board_id) WHERE role = 'owner';

-- At most one link per board and role. The token is kept readable so that the
-- owner can copy the link again; see design.md of boards-and-sharing.
CREATE TABLE board_invite_links (
    id         uuid PRIMARY KEY,
    board_id   uuid        NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    role       text        NOT NULL CHECK (role IN ('editor', 'viewer')),
    token      text        NOT NULL UNIQUE,
    created_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL,
    UNIQUE (board_id, role)
);
