-- What is on a board, the picture of it for the overview, and its background.

ALTER TABLE boards
    ADD COLUMN background text NOT NULL DEFAULT 'grid' CHECK (background IN ('grid', 'plain'));

-- One row per element. The id is made by the browser that creates the element.
-- A deleted element keeps its row, so that a change that was under way when it
-- was deleted cannot bring it back; see design.md of realtime-whiteboard.
CREATE TABLE board_elements (
    board_id   uuid             NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
    id         uuid             NOT NULL,
    type       text             NOT NULL,
    -- The order on the board: higher lies above lower.
    z          double precision NOT NULL,
    data       jsonb            NOT NULL,
    -- Counts the changes to this element. The server raises it; the highest wins.
    version    bigint           NOT NULL,
    deleted    boolean          NOT NULL DEFAULT false,
    updated_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
    updated_at timestamptz      NOT NULL,
    PRIMARY KEY (board_id, id)
);

CREATE INDEX board_elements_deleted_idx ON board_elements (updated_at) WHERE deleted;

-- The picture a tile of the overview shows, made by a browser of somebody who worked on the board.
CREATE TABLE board_previews (
    board_id   uuid PRIMARY KEY REFERENCES boards (id) ON DELETE CASCADE,
    image      bytea       NOT NULL,
    updated_at timestamptz NOT NULL
);
