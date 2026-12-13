-- The history of a board's elements (#8). A step holds the elements one change touched, as they were
-- stored after it; a frame holds all live elements after the step with the same seq. The first frame of
-- a board has the seq of the step before its first step.
CREATE TABLE board_history_steps (
    board_id uuid NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    seq bigint NOT NULL,
    kind text NOT NULL,
    account_id uuid REFERENCES accounts (id) ON DELETE SET NULL,
    at timestamptz NOT NULL,
    elements jsonb NOT NULL,
    PRIMARY KEY (board_id, seq)
);

CREATE TABLE board_history_frames (
    board_id uuid NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    seq bigint NOT NULL,
    at timestamptz NOT NULL,
    elements jsonb NOT NULL,
    PRIMARY KEY (board_id, seq)
);

-- Whether the board keeps a history, and whether it was switched on again since its last step.
ALTER TABLE boards ADD COLUMN history boolean NOT NULL DEFAULT true;
ALTER TABLE boards ADD COLUMN history_gap boolean NOT NULL DEFAULT false;
