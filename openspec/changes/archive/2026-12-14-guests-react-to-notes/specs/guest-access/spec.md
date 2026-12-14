## MODIFIED Requirements

### Requirement: What guests may never do
No guest SHALL be able to comment on elements, send live reactions, park elements, open or close note inboxes, upload or add images, files or videos, open the time machine, export, print or duplicate the board, or open the board settings. The server SHALL refuse every such request from a guest and change nothing.

#### Scenario: Reaction refused
- **WHEN** a guest's browser sends a live reaction or a comment on a sticky note
- **THEN** the server refuses it and nobody sees it; reactions to sticky notes are not refused

#### Scenario: Upload refused
- **WHEN** a guest of a link to edit pastes an image file
- **THEN** no image is added, and the board does not change

#### Scenario: Not offered
- **WHEN** a guest has the board open
- **THEN** there is no "Share" button, no board menu, no comments, no time machine and no PDF export
