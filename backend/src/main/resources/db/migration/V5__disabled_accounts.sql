-- Set while an administrator has disabled the account: it cannot sign in and its
-- sessions count as signed out. Everything else about it stays.
ALTER TABLE accounts ADD COLUMN disabled_at timestamptz;
