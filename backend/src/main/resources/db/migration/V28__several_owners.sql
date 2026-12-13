-- Several owners for one board (#263): a board has at least one owner and may have more.
-- The server keeps at least one; the index that allowed only one goes.
DROP INDEX board_members_owner_key;
