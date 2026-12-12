## ADDED Requirements

### Requirement: Text typed at the same moment is merged
When two people change the text of the same element at the same moment, the web app SHALL merge both changes against the text the server had before, and everybody SHALL end with the same merged text. Changes in different places SHALL both be kept; where they overlap, what both typed SHALL be kept. The caret of a person who is typing SHALL keep its place in the text when the other person's text arrives. Other properties of an element SHALL still take the change that reached the server last.

#### Scenario: Typing in different places
- **WHEN** a note reads "Plan the trip", one person types "long " before "trip" and another types "!" at the end at the same moment
- **THEN** both end with "Plan the long trip!"

#### Scenario: Typing on while the other types
- **WHEN** two people keep typing into the same note, one at the start and one at the end
- **THEN** no typed character is lost and both see the same text

#### Scenario: Caret stays
- **WHEN** a person types in the middle of a note and the other person's text arrives before the caret
- **THEN** the caret moves along with the text and the next typed character lands where the person was typing

#### Scenario: Moving at the same moment
- **WHEN** two people move the same element at the same moment
- **THEN** both end with the position of the change that reached the server last

## MODIFIED Requirements

### Requirement: Changes reach everybody on the board
A change that the server accepted SHALL be sent to every connection of that board, and everybody SHALL end with the same elements and the same reactions.

#### Scenario: Seeing each other's changes
- **WHEN** two people have a board open and one adds, moves or deletes an element
- **THEN** the other sees it without reloading

#### Scenario: Seeing each other's reactions
- **WHEN** two people have a board open and one reacts to a note or takes a reaction back
- **THEN** the other sees the chip change without reloading

#### Scenario: Reacting at the same moment
- **WHEN** two people give the same note 👍 at the same moment
- **THEN** both end with "👍 2"; neither reaction is lost

#### Scenario: Same element, same moment
- **WHEN** two people change the same element at the same moment, other than its text
- **THEN** both end with the state of the change that reached the server last

#### Scenario: Own gesture is not disturbed
- **WHEN** a person is dragging an element and another person's change to it arrives
- **THEN** the element stays under the first person's pointer, and their change counts when they finish
