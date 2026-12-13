-- Shared folders (#175). Sharing a folder makes the people members of the boards its owner owns in it, at
-- any depth. Those memberships are ordinary rows of board_members, marked with the shared folder in
-- via_folder; the application keeps them in step with what the folder holds (FolderShares.sync).
CREATE TABLE folder_members (
    folder_id  uuid        NOT NULL REFERENCES folders (id) ON DELETE CASCADE,
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    role       text        NOT NULL CHECK (role IN ('editor', 'viewer')),
    added_at   timestamptz NOT NULL,
    PRIMARY KEY (folder_id, account_id)
);

CREATE INDEX folder_members_account_id_idx ON folder_members (account_id);

-- Null for a membership somebody was given on the board itself.
ALTER TABLE board_members ADD COLUMN via_folder uuid REFERENCES folders (id) ON DELETE CASCADE;

CREATE INDEX board_members_via_folder_idx ON board_members (via_folder) WHERE via_folder IS NOT NULL;
