-- Profile pictures, already cropped to a square by the web app. The time on the
-- account changes with every new picture, so that its address can be cached for good.
-- See design.md of the change add-profile-pictures.
ALTER TABLE accounts ADD COLUMN picture_updated_at timestamptz;

CREATE TABLE account_pictures (
    account_id   uuid PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
    image        bytea NOT NULL,
    content_type text  NOT NULL
);
