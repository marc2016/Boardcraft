-- Guests react to sticky notes, too (#308). A reaction belongs to an account or to a guest
-- of a guest link (#13), never both. A guest's reaction keeps the guest's name, so that it
-- stays readable after the guest is removed or the link ends; guest_id has no foreign key
-- for that reason, and still tells the guest apart. Each person gives each emoji once.
ALTER TABLE element_reactions DROP CONSTRAINT element_reactions_pkey;
ALTER TABLE element_reactions ALTER COLUMN account_id DROP NOT NULL;
ALTER TABLE element_reactions ADD COLUMN guest_id uuid;
ALTER TABLE element_reactions ADD COLUMN guest_name text;
ALTER TABLE element_reactions ADD CONSTRAINT element_reactions_person_check
    CHECK ((account_id IS NOT NULL AND guest_id IS NULL AND guest_name IS NULL)
        OR (account_id IS NULL AND guest_id IS NOT NULL AND guest_name IS NOT NULL));
CREATE UNIQUE INDEX element_reactions_once
    ON element_reactions (board_id, element_id, emoji, (coalesce(account_id, guest_id)));
