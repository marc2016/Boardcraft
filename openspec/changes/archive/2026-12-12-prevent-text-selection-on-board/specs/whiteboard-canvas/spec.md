## ADDED Requirements

### Requirement: No text selection on the board

Moving, resizing, drawing or clicking on the board SHALL never select text as the browser does, in any supported browser, neither the text of elements nor the text of the layers drawn above the board. A press on the board SHALL remove a text selection that was there before. The fields where the text of an element is typed SHALL still let their text be selected.

#### Scenario: Resizing an element

- **WHEN** an editor drags a handle of a selected element over text on the board and back
- **THEN** no text is shown as selected at any moment of the drag

#### Scenario: A selection from before

- **WHEN** text is selected somewhere on the page and an editor presses on the board
- **THEN** that selection is removed

#### Scenario: Editing text

- **WHEN** an editor edits the text of an element and selects part of it
- **THEN** that part is selected as in any text field
