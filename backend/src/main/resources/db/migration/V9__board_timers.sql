-- The countdown for a whole board: at most one per board. "Ended" is not stored:
-- a running timer whose end lies in the past has ended. See design.md of
-- add-board-timer. Timer elements (#71) keep the same fields in their data.
CREATE TABLE board_timers (
    board_id     uuid PRIMARY KEY REFERENCES boards (id) ON DELETE CASCADE,
    -- New at every start; commands name it, so that one for an earlier timer does nothing.
    run_id       uuid        NOT NULL,
    state        text        NOT NULL CHECK (state IN ('running', 'paused')),
    duration_ms  bigint      NOT NULL CHECK (duration_ms > 0),
    -- When a running timer ends, by the server's clock.
    ends_at      timestamptz,
    -- What a paused timer has left.
    remaining_ms bigint,
    started_by   uuid REFERENCES accounts (id) ON DELETE SET NULL,
    updated_at   timestamptz NOT NULL,
    CHECK ((state = 'running' AND ends_at IS NOT NULL AND remaining_ms IS NULL)
        OR (state = 'paused' AND ends_at IS NULL AND remaining_ms IS NOT NULL AND remaining_ms >= 0))
);

CREATE INDEX board_timers_ends_at_idx ON board_timers (ends_at) WHERE state = 'running';
