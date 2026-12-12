## ADDED Requirements

### Requirement: Connecting selected elements with arrows
When two or more selected elements are elements arrows dock to, the context menu of the selection SHALL offer "Connect with arrows". It SHALL draw an arrow from each of these elements to the next one in the order in which they were selected, each end docked at the side that faces the other element, in the line choices for the next line, as one step, and SHALL select the new arrows.

#### Scenario: Two notes with the keyboard
- **WHEN** an editor selects a note on the left and then a note on the right with Tab and Space, opens the menu with Shift+F10 and chooses "Connect with arrows"
- **THEN** an arrow runs from the right side of the left note to the left side of the right note, docked at both, and one undo removes it

#### Scenario: A chain
- **WHEN** an editor selects three shapes one after the other and chooses "Connect with arrows"
- **THEN** two arrows connect the first to the second and the second to the third

#### Scenario: Nothing to connect
- **WHEN** the selection holds fewer than two elements that arrows dock to
- **THEN** the menu does not offer "Connect with arrows"

### Requirement: Connected copy with the keyboard
With exactly one unlocked element selected that arrows dock to, Alt+Shift together with an arrow key SHALL do what a click on the docking marker of that side does. Viewers SHALL get nothing for these keys.

#### Scenario: Copy to the right
- **WHEN** an editor selects a yellow note and presses Alt+Shift+Right
- **THEN** an empty yellow note appears to its right, connected by an arrow, selected and ready for typing
