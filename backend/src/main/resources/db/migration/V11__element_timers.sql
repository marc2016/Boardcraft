-- How each timer element runs. The settings of a timer (label, colour, mode, set
-- time) are element data and can be undone; this is not, so that an undo or a
-- copy never starts, stops or copies a running clock. No row means the timer was
-- reset. "Ended" is not stored: a running countdown whose end lies in the past
-- has ended. See design.md of add-timer-elements.
CREATE TABLE element_timers (
    board_id    uuid        NOT NULL,
    element_id  uuid        NOT NULL,
    -- New at every start; commands name it, so that one for an earlier run does nothing.
    run_id      uuid        NOT NULL,
    mode        text        NOT NULL CHECK (mode IN ('countdown', 'stopwatch')),
    state       text        NOT NULL CHECK (state IN ('running', 'paused')),
    -- A countdown's time it was started with, plus the minutes added since.
    duration_ms bigint CHECK (duration_ms > 0),
    -- Running countdown: when it ends. Running stopwatch: when it would have
    -- started had it never been paused. By the server's clock.
    mark_at     timestamptz,
    -- Paused countdown: what is left. Paused stopwatch: what has elapsed.
    held_ms     bigint CHECK (held_ms >= 0),
    updated_at  timestamptz NOT NULL,
    PRIMARY KEY (board_id, element_id),
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE,
    CHECK ((mode = 'countdown') = (duration_ms IS NOT NULL)),
    CHECK ((state = 'running' AND mark_at IS NOT NULL AND held_ms IS NULL)
        OR (state = 'paused' AND mark_at IS NULL AND held_ms IS NOT NULL))
);
