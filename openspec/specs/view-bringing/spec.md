# view-bringing Specification

## Purpose

Lets an owner or editor bring one person, or everybody, on a board to their own view; whoever is brought follows that view and can go back to where they were.

## Requirements

### Requirement: Bringing people to one's own view
An owner or editor of a board who is signed in SHALL be able to bring one person, with "Bring <name> to me" in the menu of that person's avatar, or everybody else on the board, with "Bring everyone to me" in the menu of any avatar including their own, to their own view. A person with several windows on the board SHALL be brought in each of them. Viewers and guests SHALL NOT be offered it, and the server SHALL drop it from them. Nothing SHALL be stored.

#### Scenario: One person
- **WHEN** Marc, an editor, opens the menu of Anna's avatar and chooses "Bring Anna to me"
- **THEN** Anna's view shows what Marc sees, and nobody else's view changes

#### Scenario: Everybody
- **WHEN** Marc chooses "Bring everyone to me" in the menu of his own avatar
- **THEN** everybody else on the board sees what Marc sees

#### Scenario: Viewer
- **WHEN** a viewer presses Anna's avatar
- **THEN** they start following Anna as before, and no menu with "Bring" appears

#### Scenario: Too often
- **WHEN** a connection sends more than five brings within ten seconds
- **THEN** the server passes on no more of them until the ten seconds have passed

### Requirement: Following after being brought
A person who is brought SHALL follow the bringer's view, as when they had chosen to follow, with the frame in the bringer's colour and "Stop". Following SHALL end as usual when they move or zoom the view, press "Stop" or the bringer leaves.

#### Scenario: Bringer moves on
- **WHEN** Anna was brought by Marc and Marc pans to another corner
- **THEN** Anna's view moves along

#### Scenario: Moving away
- **WHEN** Anna drags the board after being brought
- **THEN** following ends and her view stays where she put it

### Requirement: The popup after being brought
A person who is brought SHALL get a popup above the islands at the bottom of the screen, as for a highlight, naming the bringer and offering "Go back" and "OK". "Go back" SHALL end following and return the view to where it was before, gliding unless the person prefers reduced motion. "OK" and Escape SHALL close the popup and keep following.

#### Scenario: Going back
- **WHEN** Anna, brought by Marc, presses "Go back"
- **THEN** she no longer follows Marc and sees what she saw before

### Requirement: The popup closes by itself
The popup SHALL NOT take the focus, SHALL close by itself after 12 seconds unless the pointer is over it or it holds the focus, and SHALL be replaced by a newer one.

#### Scenario: Left alone
- **WHEN** Anna does not answer the popup for 12 seconds
- **THEN** it closes and she still follows Marc

### Requirement: Telling the bringer
The bringer SHALL be told, by a short status and for screen readers, whom they brought: the name for one person, the number for several.

#### Scenario: Several brought
- **WHEN** Marc brings everybody and three others are on the board
- **THEN** Marc is told that three people were brought to his view
