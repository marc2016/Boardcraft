-- Images uploaded for boards. The bytes are in the file store (a folder or an
-- S3 bucket) under boards/<board_id>/images/<id>; this table says which board an
-- image belongs to and what it is. There is no foreign key to boards: when a
-- board is deleted for good, its rows stay until the cleanup has removed the
-- files. See design.md of add-board-images.
CREATE TABLE board_images (
    id           uuid PRIMARY KEY,
    board_id     uuid        NOT NULL,
    content_type text        NOT NULL,
    size         bigint      NOT NULL,
    width        integer     NOT NULL,
    height       integer     NOT NULL,
    created_by   uuid REFERENCES accounts (id) ON DELETE SET NULL,
    created_at   timestamptz NOT NULL
);

CREATE INDEX board_images_board_idx ON board_images (board_id);

-- Finds the elements that show an image, for the cleanup.
CREATE INDEX board_elements_image_idx ON board_elements ((data ->> 'image')) WHERE type = 'image';
