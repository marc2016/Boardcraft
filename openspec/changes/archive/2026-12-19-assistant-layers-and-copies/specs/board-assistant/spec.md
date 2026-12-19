## ADDED Requirements

### Requirement: Order of layers
The assistant SHALL be able to bring elements to the front and to send them to the back, with the result of the same actions in the app. Locked elements SHALL keep their place.

#### Scenario: A frame behind notes
- **WHEN** Ada selects four notes and sends "draw a box around these"
- **THEN** a shape surrounds the four notes and lies behind them

#### Scenario: To the front
- **WHEN** Ada selects a note that is half covered by an image and sends "bring this to the front"
- **THEN** the note lies on top of the image

### Requirement: Copying elements
The assistant SHALL be able to duplicate elements as "Duplicate" does in the app: with their content, unlocked, lines between copied elements joined to the copies, groups as groups of their own, topics with their branches and notes with their reactions. It SHALL be able to change the copies in the same request.

#### Scenario: Three more cards
- **WHEN** Ada selects a group of a shape and a text and sends "make three more of these next to it, titled B, C and D"
- **THEN** three more groups lie in a row next to the original with those titles, and one undo removes all three

#### Scenario: A locked original
- **WHEN** Ada asks for a copy of a locked note
- **THEN** the copy is not locked and the original stays locked
