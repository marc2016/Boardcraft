## Context

Adding a member needs the exact email address of an account (`POST /members`). The
instance knows all accounts, but listing them to anyone would reveal who uses it.

## Decisions

- **Only the board owner may search**, because only the owner may add members. Editors
  and viewers get 403 like for the other member endpoints.
- **At least 3 characters, at most 8 results.** Shorter searches would list a large part
  of the instance; 8 is enough to pick from and keeps guessing through the list slow.
- **Disabled accounts are left out**, since they cannot use the board.
- **Name and address both match**, case-insensitively, with `LIKE` and the wildcard
  characters of the query escaped. Matches that start with the query come first, then
  by name.
- **Members are listed but marked**, so that the owner sees why someone cannot be added
  instead of thinking the search missed them.
- The field keeps working as a plain email field: the suggestion only fills it in, the
  Add button sends the address as before.
- Requests wait for a 200 ms pause and are aborted when the query changes; the last
  list stays visible until the next answer, so that it does not flicker.

## Risks / Trade-offs

- An owner of any board can find out whether a person with a given name has an account
  on the instance. On a self-hosted instance for a team this is expected (admins see all
  accounts anyway); the minimum length and the limit keep it from being a full listing.
