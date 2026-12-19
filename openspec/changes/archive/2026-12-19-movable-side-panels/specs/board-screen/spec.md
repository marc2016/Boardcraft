## ADDED Requirements

### Requirement: Moving and resizing side panels

On screens of `md` width and wider, the assistant panel and the chat SHALL be movable by
their header and resizable by their edges and corners, with the pointer and with the
keyboard, between a least size and the window. A moved panel SHALL offer to go back to its
edge. Position and size SHALL be kept per person and panel in the browser and fitted into
the window when it gets smaller. On narrower screens the panels SHALL cover the screen and
not be movable.

#### Scenario: Moving the chat

- **WHEN** a person drags the grip of the chat to the left
- **THEN** the chat follows and keeps its size

#### Scenario: Resizing

- **WHEN** a person drags the lower right corner of the chat, or presses an arrow key on its resize grip
- **THEN** the chat gets larger

#### Scenario: Kept and fitted

- **WHEN** the window gets smaller than where the chat was put, and the page is loaded again
- **THEN** the chat lies inside the window, where it was last seen

#### Scenario: Back to the edge

- **WHEN** a person presses "Back to the edge"
- **THEN** the panel sits at the right edge in its usual size again

#### Scenario: Phone

- **WHEN** a person opens the chat on a phone
- **THEN** it covers the screen and offers no grip
