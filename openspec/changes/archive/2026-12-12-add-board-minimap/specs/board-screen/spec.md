## ADDED Requirements

### Requirement: Minimap
The island "History and zoom" SHALL offer a toggle "Minimap", kept on the device and off at first. When it is on, a small overview SHALL be shown next to the island with every element of the board as a small box, sticky notes in their colour, and a frame around the part of the board in view. Pressing or dragging on the overview SHALL move the view so that its middle lies at that point, without changing the zoom. On screens narrower than 640 px, neither the toggle nor the overview SHALL be shown.

#### Scenario: Turning it on
- **WHEN** a person presses "Minimap"
- **THEN** the overview shows the elements and the frame of the view, and it is still shown after a reload

#### Scenario: Jumping
- **WHEN** a person presses on the overview where a far-away note is drawn
- **THEN** the view moves so that the note lies in the middle of the window, at the same zoom

#### Scenario: Following the view
- **WHEN** a person zooms out with the minimap shown
- **THEN** the frame of the view grows accordingly
