-- Folders inside folders (#18). Null is the top level. Deleting a folder moves what is in it one level
-- up in the application; the foreign key only makes sure that nothing points to a folder that is gone.
ALTER TABLE folders ADD COLUMN parent_id uuid REFERENCES folders (id) ON DELETE SET NULL;

CREATE INDEX folders_parent_id_idx ON folders (parent_id);
