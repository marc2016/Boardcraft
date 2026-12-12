## ADDED Requirements

### Requirement: Typing a colon searches emoji
When an editor types `:` while the board or the page has the focus and nothing is being edited, the board SHALL choose the tool "Emoji and icons", show the emoji tab and start its search with `:`, with the focus in the search field. Escape SHALL close the picker without placing anything. Viewers SHALL get nothing for the colon.

#### Scenario: Opening the search
- **WHEN** an editor types `:tad` on the board
- **THEN** the emoji tab is shown with `:tad` in its search field and 🎉 among the results

#### Scenario: Giving up
- **WHEN** an editor types `:tad` and presses Escape
- **THEN** the picker closes and the board is unchanged

#### Scenario: Viewer
- **WHEN** a viewer types `:`
- **THEN** no picker opens

#### Scenario: Typing into a note
- **WHEN** an editor types `:` while editing the text of a note
- **THEN** the colon is part of the text and no picker opens

### Requirement: Emoji searched with a colon are placed at the pointer
While the search was opened with a colon, choosing an emoji with Enter or a click SHALL place it centred where the pointer was last on the board, or in the middle of the window if the pointer has not been on the board, select it and put the tool down.

#### Scenario: Placing by shortcode
- **WHEN** an editor points at a spot on the board, types `:tada` and presses Enter
- **THEN** 🎉 is placed centred at that spot and selected, the select tool is chosen, and the focus is on the board

#### Scenario: Without a pointer
- **WHEN** an editor opens a board with the keyboard alone, types `:rocket` and presses Enter
- **THEN** 🚀 is placed in the middle of the window
