-- Guest links (#13): whoever has one joins the board as a guest, without an account, with the
-- link's role, until the link ends. A guest is no account; see design.md of guests-join-by-link.
CREATE TABLE board_guest_links (
    id         uuid PRIMARY KEY,
    board_id   uuid        NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    role       text        NOT NULL CHECK (role IN ('editor', 'viewer')),
    token      text        NOT NULL UNIQUE,
    created_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL,
    -- Null for a link that works until it is revoked.
    ends_at    timestamptz,
    UNIQUE (board_id, role)
);

-- The guests of a link. Revoking the link (deleting its row) removes them; removing one guest deletes
-- its row. The browser keeps the guest's id and secret in a cookie; only a hash of the secret is here.
CREATE TABLE board_guests (
    id           uuid PRIMARY KEY,
    link_id      uuid        NOT NULL REFERENCES board_guest_links (id) ON DELETE CASCADE,
    name         text        NOT NULL,
    secret_hash  bytea       NOT NULL,
    joined_at    timestamptz NOT NULL,
    last_seen_at timestamptz NOT NULL
);

CREATE INDEX board_guests_link ON board_guests (link_id);

-- The name of the guest who made a step, for the history; null for steps by members.
ALTER TABLE board_history_steps ADD COLUMN guest_name text;
