-- The language a person chose for the web app and the emails, such as "de".
-- Null: not chosen, the browser's language decides. See the change translate-the-app.
ALTER TABLE accounts ADD COLUMN language varchar(8);
