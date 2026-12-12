## ADDED Requirements

### Requirement: Look of a parking lot
A lot SHALL look like the other cards on the board: a raised card in a pale tint of its colour, with rounded corners, a soft shadow and no frame. A parking sign in the lot's colour SHALL stand before the label, and the count SHALL stand at the end of the first line. "Park me" SHALL be shown as a primary button and "Unpark me" as a secondary one.

#### Scenario: Card
- **WHEN** an editor places a green lot
- **THEN** it shows as a pale green card with a shadow and a green parking sign before "Done"

#### Scenario: Picture
- **WHEN** someone saves a picture of a board with a lot
- **THEN** the picture shows the card, the sign, the label and the bay, without cursors or buttons

### Requirement: Parking bay
Parked cursors SHALL lie in a dashed bay inside the card, which SHALL say "Nobody parked yet" while it is empty. No part of a parked cursor, including the mark of one's own, SHALL be cut off.

#### Scenario: Empty lot
- **WHEN** nobody is parked in a lot
- **THEN** its bay says "Nobody parked yet" and the lot offers the primary button "Park me"

#### Scenario: Own cursor
- **WHEN** Anna is parked in a lot
- **THEN** her cursor "You" shows whole, with its mark, inside the bay, and the lot offers "Unpark me" as a secondary button
