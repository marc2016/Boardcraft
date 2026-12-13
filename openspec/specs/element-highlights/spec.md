# element-highlights Specification

## Purpose

Lets anybody on a board point everybody else to elements for a moment: they glow, and whoever does not see them can jump there, without anything being stored.

## Requirements

### Requirement: Highlighting elements for everybody
Every member of a board, whatever their role, and every guest SHALL be able to highlight the selected elements for everybody who has the board open, with "Show to everyone" in the menu of the selection or with Shift+P. A highlight SHALL NOT be stored, kept in the board's history or undone.

#### Scenario: From the menu
- **WHEN** a member selects a sticky note and chooses "Show to everyone"
- **THEN** the note glows on their own screen and on the screen of everybody else who has the board open

#### Scenario: Viewer highlights
- **WHEN** a viewer opens the menu on a shape and chooses "Show to everyone"
- **THEN** the others see the shape glow with the viewer's name

#### Scenario: Nothing stays
- **WHEN** somebody opens the board after a highlight was sent
- **THEN** nothing glows, and the board's history and undo hold nothing of it

### Requirement: The glow
Highlighted elements SHALL glow with a ring in the sender's colour around their bounds and a tag with the sender's name, one's own as "You", for about three seconds. The glow SHALL take no pointer events. When the person prefers reduced motion, the ring SHALL be shown steady and fade instead of pulsing.

#### Scenario: Several selected
- **WHEN** a member highlights three notes at once
- **THEN** one ring is shown around the three

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion receives a highlight
- **THEN** the ring is shown without pulsing and fades out

### Requirement: The popup
A person who does not see all highlighted elements in their view SHALL get a small popup floating above the bottom of the screen, above the islands there and never at the top edge. It SHALL name the sender and what they show, and offer "Jump there" and "Dismiss". It SHALL NOT take the focus when it appears, SHALL close by itself after 12 seconds unless the pointer is over it or it holds the focus, and SHALL be replaced by a newer highlight. A person who sees all of them SHALL get the glow only.

#### Scenario: Out of view
- **WHEN** Marc highlights a note that lies outside Anna's view
- **THEN** Anna sees a popup near the bottom of her screen saying that Marc wants to show her something, a sticky note, with "Jump there" and "Dismiss"

#### Scenario: In view
- **WHEN** the highlighted note is already in Anna's view
- **THEN** the note glows and no popup appears

#### Scenario: Dismissing
- **WHEN** Anna chooses "Dismiss" or presses Escape in the popup
- **THEN** the popup closes and her view stays where it is

#### Scenario: Nobody answers
- **WHEN** Anna does nothing for 12 seconds
- **THEN** the popup closes by itself

### Requirement: Jumping to highlighted elements
"Jump there" SHALL glide the view so that the highlighted elements are in the middle of the free room between the islands, at the current zoom when they fit and otherwise zoomed out just enough, and SHALL then let them glow again. It SHALL end following another person's view. With reduced motion the view SHALL move without gliding. Elements deleted in the meantime SHALL be left out, and the popup SHALL close when none is left.

#### Scenario: Jumping
- **WHEN** Anna chooses "Jump there"
- **THEN** her view moves to the note and the note glows again

#### Scenario: While following
- **WHEN** Anna follows Ben's view and chooses "Jump there" on Marc's highlight
- **THEN** her view moves to the note and she no longer follows Ben

#### Scenario: Deleted before jumping
- **WHEN** the highlighted note is deleted while Anna's popup is open
- **THEN** the popup closes

### Requirement: Limit on highlights
The server SHALL pass a highlight on only with ids of elements on the board, at most 50 of them, and at most 5 highlights per connection within ten seconds, and SHALL drop any other without passing it on.

#### Scenario: Too many
- **WHEN** a person sends eight highlights within ten seconds
- **THEN** the others receive the first five only

#### Scenario: Unknown elements
- **WHEN** a browser sends a highlight with ids that are not on the board
- **THEN** nobody receives it
