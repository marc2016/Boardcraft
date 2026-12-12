## ADDED Requirements

### Requirement: Gestures are passed on live and stored when they end
While a person's gesture changes elements, everybody else on the board SHALL see the changes as they happen, at most about 20 times a second, without the server storing each of them. The server SHALL store the gesture's result once when the gesture ends. A gesture that lasts longer than two seconds SHALL also be stored in between, at most every two seconds. Changes outside a gesture SHALL be stored as before.

#### Scenario: Others see a drag live
- **WHEN** one person drags a note across the board and another person has the board open
- **THEN** the other sees the note follow the drag while it happens, not only when it ends

#### Scenario: A drag is stored once
- **WHEN** a person drags 50 elements for one second and lets go
- **THEN** the server stores those elements once at the end, not once per element and moment of the drag

#### Scenario: A long gesture is stored in between
- **WHEN** a person keeps dragging an element for ten seconds and their browser is closed before they let go
- **THEN** the board keeps a position of the element that is at most about two seconds older than the last one shown

#### Scenario: Viewers see gestures live too
- **WHEN** a viewer watches a board while an editor drags a note
- **THEN** the viewer sees the note move during the drag like everybody else

#### Scenario: Only editors pass on gestures
- **WHEN** a viewer's browser sends changes of a gesture
- **THEN** the server passes nothing on and the board does not change for anybody

### Requirement: An unfinished gesture leaves the stored board behind
A change shown during somebody else's gesture SHALL count only until a stored change of that element arrives. If the person whose gesture it was leaves the board before it was stored, everybody else SHALL see the elements as they are stored again. A person reloading the board SHALL see only what is stored.

#### Scenario: The dragging person leaves
- **WHEN** a person drags a note, their connection drops before they let go, and they do not come back
- **THEN** the others see the note go back to where it was last stored

#### Scenario: Reload during somebody's drag
- **WHEN** a person reloads the board while somebody else is dragging a note
- **THEN** the board opens with the note where it was last stored and then follows the rest of the drag

### Requirement: New elements are stored when they appear
An element that a person creates during a gesture, such as one drawn, pasted or duplicated by dragging, SHALL be stored as soon as it appears, so that everybody sees only elements that the board stores. Its further changes during the gesture SHALL be passed on like those of any other element.

#### Scenario: Duplicating by dragging
- **WHEN** a person duplicates a note by dragging it and keeps dragging
- **THEN** the others see the new note appear at once and follow the drag, and after a reload during the drag the new note is there

#### Scenario: A drawing that is taken back
- **WHEN** a person starts drawing a shape and cancels the gesture
- **THEN** the shape disappears for everybody, as for a deletion
