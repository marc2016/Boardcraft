-- How AI assistants reach boards through the MCP server: personal access tokens,
-- and OAuth clients, authorizations and grants. Only hashes of secrets are kept.
-- See design.md of the change add-mcp-server.

-- Clients that registered themselves (RFC 7591). Clients with a metadata
-- document are not stored; their document is fetched when needed.
CREATE TABLE oauth_clients (
    client_id     text PRIMARY KEY,
    name          text        NOT NULL,
    redirect_uris text[]      NOT NULL,
    created_at    timestamptz NOT NULL,
    last_used_at  timestamptz NOT NULL
);

-- One connected app: what a person allowed a client. Refresh tokens belong to it
-- and rotate; the hash of the one before the current one is kept to notice reuse.
CREATE TABLE oauth_grants (
    id                    uuid PRIMARY KEY,
    account_id            uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    client_id             text        NOT NULL,
    client_name           text        NOT NULL,
    client_checked        boolean     NOT NULL,
    scope                 text        NOT NULL,
    refresh_hash          bytea       NOT NULL UNIQUE,
    previous_refresh_hash bytea,
    created_at            timestamptz NOT NULL,
    last_used_at          timestamptz NOT NULL,
    revoked_at            timestamptz
);

CREATE INDEX oauth_grants_account_idx ON oauth_grants (account_id);
CREATE INDEX oauth_grants_previous_idx ON oauth_grants (previous_refresh_hash);

-- An authorization request on its way: waiting for the person's consent, then a
-- code waiting to be exchanged, then used.
CREATE TABLE oauth_authorizations (
    id             uuid PRIMARY KEY,
    client_id      text        NOT NULL,
    client_name    text        NOT NULL,
    client_checked boolean     NOT NULL,
    redirect_uri   text        NOT NULL,
    state          text,
    code_challenge text        NOT NULL,
    scope          text        NOT NULL,
    account_id     uuid REFERENCES accounts (id) ON DELETE CASCADE,
    code_hash      bytea UNIQUE,
    grant_id       uuid REFERENCES oauth_grants (id) ON DELETE CASCADE,
    expires_at     timestamptz NOT NULL,
    used_at        timestamptz
);

-- Bearer tokens for /mcp: personal ones the person made, and OAuth access tokens
-- of a grant.
CREATE TABLE access_tokens (
    id           uuid PRIMARY KEY,
    account_id   uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    grant_id     uuid REFERENCES oauth_grants (id) ON DELETE CASCADE,
    name         text,
    scope        text        NOT NULL,
    token_hash   bytea       NOT NULL UNIQUE,
    created_at   timestamptz NOT NULL,
    expires_at   timestamptz,
    last_used_at timestamptz,
    revoked_at   timestamptz
);

CREATE INDEX access_tokens_account_idx ON access_tokens (account_id);
CREATE INDEX access_tokens_grant_idx ON access_tokens (grant_id);
