## ADDED Requirements

### Requirement: Images copied for pasting
When image elements or videos with a preview of the board are pasted from another board, the server SHALL copy their images to the target board under new ids before the elements are placed, provided the person may edit the target board and see the boards the images come from. If an image cannot be copied, the other elements SHALL still be pasted and the person SHALL be told.

#### Scenario: A photo to another board
- **WHEN** an editor copies an image element on one board and pastes it on another board they edit
- **THEN** the other board shows the photo, and its members see it although they are not members of the first board

#### Scenario: Not allowed
- **WHEN** a request asks to copy an image of a board the person cannot see
- **THEN** it is refused and nothing is copied
