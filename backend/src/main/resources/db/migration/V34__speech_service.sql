-- The speech service of the server (#329): a third kind of key, which like the
-- server's key belongs to no board.
ALTER TABLE assistant_keys DROP CONSTRAINT assistant_keys_check;
ALTER TABLE assistant_keys
    ADD CONSTRAINT assistant_keys_check CHECK ((scope IN ('server', 'speech')) = (board_id IS NULL));
