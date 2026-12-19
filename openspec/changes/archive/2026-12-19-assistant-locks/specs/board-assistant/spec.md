## ADDED Requirements

### Requirement: Locking and unlocking on request
For editors and owners the assistant SHALL be able to lock elements and to unlock them, when the request asks for it, as a step of its own that the panel shows and that belongs to the request's undo step. The assistant SHALL NOT unlock an element only because a change it was asked for met a lock; it SHALL say that the element is locked and offer to unlock it.

#### Scenario: Locking
- **WHEN** Ada selects the agenda and sends "lock this"
- **THEN** the agenda is locked for everybody and the panel shows "1 element locked"

#### Scenario: Unlocking and changing
- **WHEN** Ada sends "unlock the title and make it blue"
- **THEN** the title is unlocked and blue, and one undo makes it black and locked again

#### Scenario: A change that meets a lock
- **WHEN** Ada sends "make all notes green" and one note is locked
- **THEN** the other notes turn green, the locked note stays yellow and locked, and the assistant says so

#### Scenario: A viewer
- **WHEN** a viewer sends "unlock the title"
- **THEN** nothing changes and the assistant says that the person may only read
