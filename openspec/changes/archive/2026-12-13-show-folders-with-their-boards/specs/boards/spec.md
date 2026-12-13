## MODIFIED Requirements

### Requirement: Paging after a change
A new search, another view or another folder SHALL start the overview at the first page again. After the user changes a board or a folder, the overview SHALL show as many boards as before, brought up to date. While the boards of a new search, view or folder load, the overview SHALL show neither the boards of the previous one nor its folder tiles; the folder tiles SHALL show together with the boards.

#### Scenario: Rename after showing more
- **WHEN** a user shows 96 boards and renames one of them
- **THEN** 96 boards are still shown, with the new name

#### Scenario: New search
- **WHEN** a user who shows 96 boards types into the search field
- **THEN** at most the first 48 matching boards are shown

#### Scenario: Clearing the search
- **WHEN** a user in "All boards" with a folder clears a search that found nothing
- **THEN** the folder tiles appear together with the boards, never above an empty or loading list
