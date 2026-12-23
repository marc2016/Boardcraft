## ADDED Requirements

### Requirement: Highlighting elements on request
The assistant SHALL be able to highlight elements for everybody on the board from the tab of the person who asked, as the person's own highlight does, for viewers too. The others SHALL see whose highlight it is; the person's own tab SHALL show the glow without the notice. Without a tab of the person on the board, nothing SHALL be highlighted.

#### Scenario: Showing the open points
- **WHEN** Ada sends "show everyone the open points" and three sticky notes are open points
- **THEN** the three notes glow for everybody, Bob gets the notice "Ada highlighted" with a button to jump there, and the panel shows "Highlighted 3 elements for everybody"

#### Scenario: A viewer
- **WHEN** Grace, a viewer, sends "highlight the agenda"
- **THEN** the agenda glows for everybody and nothing on the board changes
