## MODIFIED Requirements

### Requirement: Showing live reactions
A live reaction SHALL rise through the middle of the screen, starting a little below the centre, with the sender's name under it, one's own as "You", and SHALL fade out after about three seconds. Reactions arriving together SHALL take different lanes, filled from the middle outwards, and at most twelve SHALL be shown at once, the oldest leaving first. They SHALL NOT take pointer events. When the person prefers reduced motion, a reaction SHALL fade in and out without rising.

#### Scenario: In the middle
- **WHEN** a person sends 👍 while nobody else's reaction is shown
- **THEN** 👍 rises in the middle of the screen, on their screen and on everybody else's

#### Scenario: Several at once
- **WHEN** three people send reactions within a second
- **THEN** all three are shown side by side around the middle rather than on top of each other

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion receives 🎉
- **THEN** 🎉 appears and fades out where it is, without rising
