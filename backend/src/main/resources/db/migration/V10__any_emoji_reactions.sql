-- Reactions can be any emoji of the set the web app ships (#67). The six quick
-- reactions keep their names ('thumbs-up' and so on), so no row changes; any
-- other reaction is stored as the emoji itself. The server checks the value
-- against its list of emoji; the table only keeps it short.
ALTER TABLE element_reactions DROP CONSTRAINT element_reactions_emoji_check;
ALTER TABLE element_reactions ADD CONSTRAINT element_reactions_emoji_check
    CHECK (char_length(emoji) BETWEEN 1 AND 32);
