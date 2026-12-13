-- Video files uploaded for boards (#120). The bytes are in the file store under
-- boards/<board_id>/videos/<id>; this table says which board a file belongs to
-- and what it is. As for board_images there is no foreign key to boards: the
-- cleanup removes the files of a deleted board first. See design.md of
-- own-video-uploads.
CREATE TABLE board_videos (
    id           uuid PRIMARY KEY,
    board_id     uuid        NOT NULL,
    content_type text        NOT NULL,
    size         bigint      NOT NULL,
    created_by   uuid REFERENCES accounts (id) ON DELETE SET NULL,
    created_at   timestamptz NOT NULL
);

CREATE INDEX board_videos_board_idx ON board_videos (board_id);
