-- Breakout rooms (#270): the facilitator of a workshop splits the people on a board into groups,
-- each working in a room element of the board. At most one breakout per board; it is deleted when
-- the facilitator brings everybody back. See design.md of add-breakout-rooms.
CREATE TABLE board_breakouts (
    board_id   uuid PRIMARY KEY REFERENCES boards (id) ON DELETE CASCADE,
    state      text        NOT NULL CHECK (state IN ('assigning', 'running')),
    -- The room elements of the breakout, in order, separated by commas.
    rooms      text        NOT NULL,
    -- The run of the board timer started with it, if any, so that ending the breakout stops it.
    timer_run  uuid,
    started_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL,
    started_at timestamptz,
    CHECK ((state = 'running') = (started_at IS NOT NULL))
);

-- Who is in which room. A person is an account or a guest (#13), by its id; no foreign key, as
-- either may be gone while the breakout lasts. The name is kept for people who are not there.
CREATE TABLE board_breakout_members (
    board_id  uuid NOT NULL REFERENCES board_breakouts (board_id) ON DELETE CASCADE,
    person_id uuid NOT NULL,
    name      text NOT NULL,
    room_id   uuid NOT NULL,
    -- The order in which people were placed.
    position  int  NOT NULL,
    PRIMARY KEY (board_id, person_id)
);
