-- What administrators did, newest last: who, when, what and to whom. Names are
-- kept as they were, so that an entry still reads after an account is gone.
-- See design.md of the change add-admin-log.
CREATE TABLE admin_log (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    at          timestamptz NOT NULL,
    actor_id    uuid REFERENCES accounts (id) ON DELETE SET NULL,
    actor_name  text        NOT NULL,
    action      text        NOT NULL,
    target_id   uuid,
    target_name text,
    -- What else the action needs to be understood, such as the choice for owned boards.
    details     jsonb       NOT NULL DEFAULT '{}'
);

CREATE INDEX admin_log_at_idx ON admin_log (at DESC, id DESC);
