# Spec Delta

## ADDED Requirements

### Requirement: Marks on topics
A topic SHALL carry at most one mark: an emoji of the board's emoji set or an icon of the board's icon set. The mark SHALL be drawn before the first line of the topic's text, at about the height of a line of its text, and an icon SHALL take the colour of the topic's branch. The size of the topic SHALL include its mark, so that the layout of the map makes room for it. A topic without a mark SHALL look as before.

#### Scenario: A pro point
- **WHEN** an editor gives the topic "Cheap" the mark 👍
- **THEN** the topic shows 👍 before "Cheap" and grows by the width of the mark, and the map is laid out around it

#### Scenario: An icon in the branch colour
- **WHEN** an editor gives a topic of a green branch an icon from the icon set
- **THEN** the icon is drawn in green

### Requirement: Setting a mark from the selection bar
When one or more topics are selected, the selection bar SHALL offer a button to mark them. It SHALL open a choice of ten common markers (➕ ➖ 👍 👎 ✅ ❌ ❓ ⭐ ⚠️ 💡), an entry that opens the full emoji and icon picker, and, when a selected topic has a mark, an entry to remove it. Choosing a mark SHALL set it on every selected topic, replacing any mark they had, as one step of undo.

#### Scenario: Marking two cons at once
- **WHEN** an editor selects the topics "Loud" and "Far away" and chooses ➖ from the mark button
- **THEN** both topics show ➖, and one Undo removes both marks

#### Scenario: Any emoji
- **WHEN** an editor chooses "More…" from the mark button and picks 🚲 in the picker
- **THEN** the selected topic shows 🚲

#### Scenario: Removing a mark
- **WHEN** an editor selects a marked topic and chooses "Remove mark"
- **THEN** the topic shows only its text again and shrinks back

### Requirement: Marks go with their topic
A mark SHALL reach everybody on the board live, SHALL be kept when a topic is copied, pasted or duplicated, and SHALL be shown in exported pictures, the board preview and the time machine as on the board. A screen reader SHALL announce the name of the mark before the topic's text.

#### Scenario: Duplicating a marked branch
- **WHEN** an editor duplicates a branch whose topics carry marks
- **THEN** the copies carry the same marks

#### Scenario: Reaching a marked topic
- **WHEN** a person moves with the arrow keys to the topic "Cheap" marked 👍
- **THEN** the screen reader announces the name of the emoji followed by "Cheap"

## MODIFIED Requirements

### Requirement: Topics are checked and stored by the server
The server SHALL accept elements of type topic with a position, a size, text, a side of left, right, up or down, an order, a folded flag, an optional colour from the colours of shapes, an optional id of the topic it hangs from and an optional mark, given either as an emoji of the board's emoji set or as an icon of the board's icon set but not both, and SHALL refuse every other value. It SHALL NOT check that the topic above exists, as for the ends of lines.

#### Scenario: A topic above the centre
- **WHEN** a browser sends a topic whose side is "up"
- **THEN** the server stores it

#### Scenario: A topic with an unknown side
- **WHEN** a browser sends a topic whose side is "diagonal"
- **THEN** the server refuses it as an invalid element

#### Scenario: A topic whose topic above was just deleted
- **WHEN** a browser sends a topic that hangs from a topic deleted a moment before
- **THEN** the server stores it, and it is shown as a centre of its own

#### Scenario: A topic with a mark
- **WHEN** a browser sends a topic with the emoji 👍
- **THEN** the server stores it with its mark

#### Scenario: A topic with two marks
- **WHEN** a browser sends a topic with both an emoji and an icon, or with an emoji outside the set
- **THEN** the server refuses it as an invalid element
