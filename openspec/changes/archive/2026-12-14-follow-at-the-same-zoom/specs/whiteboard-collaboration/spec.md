## MODIFIED Requirements

### Requirement: Following another person's view
A person on a board SHALL be able to follow the view of another person on it from the people island. While following, the own view SHALL show the same middle as the other's view at the same zoom, so that a smaller screen shows less around it and a larger one more, and SHALL move with it. A view passed on without its zoom SHALL be zoomed so that all of it fits. Following SHALL end when the person moves or zooms the view, stops it, or the other person leaves. The view SHALL be passed on live and never stored.

#### Scenario: Following
- **WHEN** Ada presses "Follow Grace Hopper" and Grace pans to a far corner of the board
- **THEN** Ada's view moves there too, and Ada sees a frame in Grace's colour with "Following Grace Hopper" and "Stop"

#### Scenario: A smaller screen keeps the zoom
- **WHEN** Ada on her phone follows Grace, who sees a big board at 40 % on a wide screen
- **THEN** Ada sees the middle of Grace's view at 40 %, not zoomed further out

#### Scenario: Grace has not moved yet
- **WHEN** Ada starts following Grace, who has not moved her view since Ada joined
- **THEN** Ada's view moves at once to what Grace sees

#### Scenario: Moving ends it
- **WHEN** Ada, while following, drags the board or zooms
- **THEN** following ends and the view stays where Ada put it

#### Scenario: The other leaves
- **WHEN** Grace closes the board while Ada follows her
- **THEN** following ends

#### Scenario: The followed person is told
- **WHEN** Ada starts following Grace
- **THEN** a screen reader on Grace's side says "Ada Lovelace follows your view"
