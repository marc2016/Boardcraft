-- The last sign-ins of every account, for its page in the administration: when,
-- how and a rough device. No IP address. See design.md of the change
-- account-page-in-administration.
CREATE TABLE account_sign_ins (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    at         timestamptz NOT NULL,
    -- password, passkey, oidc or registration
    method     text        NOT NULL,
    -- Browser and system without versions, such as "Firefox on Linux"; may be empty.
    device     text        NOT NULL DEFAULT ''
);

CREATE INDEX account_sign_ins_account_idx ON account_sign_ins (account_id, at DESC, id DESC);
