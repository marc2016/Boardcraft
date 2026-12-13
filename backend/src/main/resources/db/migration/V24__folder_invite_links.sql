-- Invite links for shared folders (#192), like board_invite_links: one per folder and role.
CREATE TABLE folder_invite_links (
    id         uuid PRIMARY KEY,
    folder_id  uuid        NOT NULL REFERENCES folders (id) ON DELETE CASCADE,
    role       text        NOT NULL CHECK (role IN ('editor', 'viewer')),
    token      text        NOT NULL UNIQUE,
    created_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL,
    UNIQUE (folder_id, role)
);
