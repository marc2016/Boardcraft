-- Accounts, the ways to sign in, and sessions.

CREATE TABLE accounts (
    id                 uuid PRIMARY KEY,
    email              text        NOT NULL,
    display_name       text        NOT NULL,
    -- Null for accounts that only sign in through the OIDC provider or a passkey.
    password_hash      text,
    admin              boolean     NOT NULL DEFAULT false,
    -- The `sub` claim of the one configured OIDC provider.
    oidc_subject       text,
    -- Null while the address still has to be confirmed through a link.
    email_confirmed_at timestamptz,
    created_at         timestamptz NOT NULL,
    last_sign_in_at    timestamptz
);

-- Addresses are unique without regard to letter case.
CREATE UNIQUE INDEX accounts_email_key ON accounts (lower(email));
CREATE UNIQUE INDEX accounts_oidc_subject_key ON accounts (oidc_subject);

CREATE TABLE passkeys (
    credential_id                bytea PRIMARY KEY,
    account_id                   uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    label                        text        NOT NULL,
    public_key                   bytea       NOT NULL,
    signature_count              bigint      NOT NULL,
    uv_initialized               boolean     NOT NULL,
    backup_eligible              boolean     NOT NULL,
    backup_state                 boolean     NOT NULL,
    -- Comma-separated transports reported by the browser, e.g. "internal,hybrid".
    transports                   text        NOT NULL,
    attestation_object           bytea,
    attestation_client_data_json bytea,
    created_at                   timestamptz NOT NULL,
    last_used_at                 timestamptz
);

CREATE INDEX passkeys_account_id_idx ON passkeys (account_id);

-- Links for resetting a password and for confirming an email address. Only the
-- hash of the secret in the link is stored.
CREATE TABLE account_tokens (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_id     uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    purpose        text        NOT NULL,
    token_hash     bytea       NOT NULL UNIQUE,
    -- For confirmation links of a changed address: the address that takes effect.
    new_email      text,
    -- Whether the link was sent to the account's address, so that using it proves
    -- access to that address.
    sent_by_email  boolean     NOT NULL,
    expires_at     timestamptz NOT NULL,
    used_at        timestamptz,
    created_at     timestamptz NOT NULL
);

CREATE INDEX account_tokens_account_id_idx ON account_tokens (account_id, purpose);

-- One row per failed password sign-in and subject: the email address that was
-- tried and the address of the client.
CREATE TABLE sign_in_failures (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subject     text        NOT NULL,
    occurred_at timestamptz NOT NULL
);

CREATE INDEX sign_in_failures_subject_idx ON sign_in_failures (subject, occurred_at);

CREATE TABLE instance_settings (
    key   text PRIMARY KEY,
    value text NOT NULL
);

-- Spring Session (schema-postgresql.sql of spring-session-jdbc).
CREATE TABLE SPRING_SESSION (
    PRIMARY_ID            CHAR(36) NOT NULL,
    SESSION_ID            CHAR(36) NOT NULL,
    CREATION_TIME         BIGINT   NOT NULL,
    LAST_ACCESS_TIME      BIGINT   NOT NULL,
    MAX_INACTIVE_INTERVAL INT      NOT NULL,
    EXPIRY_TIME           BIGINT   NOT NULL,
    PRINCIPAL_NAME        VARCHAR(100),
    CONSTRAINT SPRING_SESSION_PK PRIMARY KEY (PRIMARY_ID)
);

CREATE UNIQUE INDEX SPRING_SESSION_IX1 ON SPRING_SESSION (SESSION_ID);
CREATE INDEX SPRING_SESSION_IX2 ON SPRING_SESSION (EXPIRY_TIME);
CREATE INDEX SPRING_SESSION_IX3 ON SPRING_SESSION (PRINCIPAL_NAME);

CREATE TABLE SPRING_SESSION_ATTRIBUTES (
    SESSION_PRIMARY_ID CHAR(36)     NOT NULL,
    ATTRIBUTE_NAME     VARCHAR(200) NOT NULL,
    ATTRIBUTE_BYTES    BYTEA        NOT NULL,
    CONSTRAINT SPRING_SESSION_ATTRIBUTES_PK PRIMARY KEY (SESSION_PRIMARY_ID, ATTRIBUTE_NAME),
    CONSTRAINT SPRING_SESSION_ATTRIBUTES_FK FOREIGN KEY (SESSION_PRIMARY_ID) REFERENCES SPRING_SESSION (PRIMARY_ID) ON DELETE CASCADE
);
