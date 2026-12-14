-- Admin cockpit (#95): every running server instance writes a heartbeat with its load every few
-- seconds, and once a minute a sample for the history of the last hour. Counts only, nobody named.
-- See design.md of add-admin-cockpit.
CREATE TABLE server_instances (
    -- Chosen at random when the instance starts.
    id          uuid PRIMARY KEY,
    name        text        NOT NULL,
    version     text        NOT NULL,
    started_at  timestamptz NOT NULL,
    last_seen   timestamptz NOT NULL,
    connections int         NOT NULL,
    people      int         NOT NULL,
    guests      int         NOT NULL,
    boards      int         NOT NULL,
    heap_used   bigint      NOT NULL,
    -- -1 when the JVM sets no maximum.
    heap_max    bigint      NOT NULL,
    -- Null when the data source is not a connection pool that tells.
    pool_active int,
    pool_max    int
);

CREATE TABLE server_load_samples (
    instance_id uuid        NOT NULL REFERENCES server_instances (id) ON DELETE CASCADE,
    -- The minute the sample belongs to.
    at          timestamptz NOT NULL,
    connections int         NOT NULL,
    people      int         NOT NULL,
    boards      int         NOT NULL,
    heap_used   bigint      NOT NULL,
    PRIMARY KEY (instance_id, at)
);

CREATE INDEX server_load_samples_at ON server_load_samples (at);
