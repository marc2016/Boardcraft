# whiteboard-collaboration Specification

## Purpose

Defines how several people work on one board at the same time: the live connection and who may open it, how changes are stored and passed on, presence with pointers and selections, and what happens when the connection is lost or a role changes.

## Requirements

### Requirement: Live connection for members only
The server SHALL offer one live connection per board that only signed-in members of that board can open, and only from the instance's own address. What a connection may send SHALL follow the member's role: viewers receive everything and change nothing except their own reactions to sticky notes.

#### Scenario: Member connects
- **WHEN** a member opens the connection of a board
- **THEN** the server sends the board's elements with their reactions and the names behind them, its name and background, its timer if it has one, the server's time, the member's role and who else is present

#### Scenario: Not a member
- **WHEN** a signed-in user opens the connection of a board they are not a member of, of a board in the trash or of a board that does not exist
- **THEN** the connection is refused as "not found", the same in all cases

#### Scenario: Not signed in
- **WHEN** a request without a session opens the connection
- **THEN** it is refused as "not signed in"

#### Scenario: Other origin
- **WHEN** a page from another address opens the connection with a member's cookies
- **THEN** the connection is refused

#### Scenario: Viewer tries to change
- **WHEN** the connection of a viewer sends a change to an element
- **THEN** the server refuses it, stores nothing and sends nothing to the others

#### Scenario: Viewer reacts
- **WHEN** the connection of a viewer sends a reaction to a sticky note
- **THEN** the server stores it and sends it to everybody on the board

#### Scenario: Viewer controls the timer
- **WHEN** the connection of a viewer sends a command for the board's timer
- **THEN** the server refuses it, stores nothing and sends nothing to the others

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

### Requirement: Deleted elements stay deleted
A deleted element SHALL not come back through a change that was made without knowing of the deletion. Only undoing the deletion restores it.

#### Scenario: Late change
- **WHEN** one person deletes an element while another person's change to it is under way
- **THEN** the element is gone for both

#### Scenario: Undo restores
- **WHEN** the person who deleted the element activates "Undo"
- **THEN** the element is back for both

### Requirement: Access changes act on open boards
When a member is removed, leaves or loses the session, or when the board is moved to the trash, their open connection SHALL end. When a role changes, the open board SHALL follow without reloading.

#### Scenario: Removed while on the board
- **WHEN** the owner removes a member who has the board open
- **THEN** the member's board closes with "Board not found" and receives no further changes

#### Scenario: Role changed while on the board
- **WHEN** the owner turns an editor who has the board open into a viewer
- **THEN** the editing tools disappear for that person and their changes are refused

#### Scenario: Board renamed or background changed
- **WHEN** somebody renames an open board or changes its background
- **THEN** everybody on it sees the new name or background

### Requirement: Presence
Everybody on a board SHALL see who else is on it: a list of the people present, their pointers with name and colour, and what they have selected. None of this is stored. A person SHALL keep the same colour on every visit unless somebody present already has it.

#### Scenario: Presence list
- **WHEN** a second person opens a board
- **THEN** both see each other in the list of people present, each person once however many tabs they have open

#### Scenario: Live pointer
- **WHEN** a person moves the pointer over the board
- **THEN** the others see a pointer with that person's name and colour at the same place of the board, whatever their own view shows

#### Scenario: Pointer rests or leaves
- **WHEN** a person does not move the pointer for 10 seconds, or closes the board
- **THEN** the pointer fades, or disappears together with the entry in the list

#### Scenario: Remote selection
- **WHEN** a person selects elements
- **THEN** the others see these elements framed in that person's colour

### Requirement: Working through a lost connection
The board SHALL stay usable when the connection is lost: it says that it is reconnecting, keeps the person's changes, and sends them when the connection is back.

#### Scenario: Connection lost and found
- **WHEN** the connection drops, the person adds an element, and the connection returns
- **THEN** the board showed that it was reconnecting, the element is kept, and the others see it afterwards

#### Scenario: Catching up
- **WHEN** others changed the board while a person was disconnected
- **THEN** the person sees their changes after reconnecting

### Requirement: The board timer reaches everybody on the board
A change of the board timer that the server accepted SHALL be sent to every connection of that board together with the server's time, and the server SHALL tell everybody when a running timer reaches its end, also when no browser has the board in front.

#### Scenario: Seeing each other's timer
- **WHEN** two people have a board open and one starts, pauses or stops the timer
- **THEN** the other sees it without reloading

#### Scenario: End told by the server
- **WHEN** a running timer reaches its end
- **THEN** the server tells every connection of the board that the time is up

#### Scenario: Catching up on the timer
- **WHEN** the timer was started or stopped while a person was disconnected
- **THEN** the person sees the current timer, or none, after reconnecting

### Requirement: Changes of others glide into place
When another person moves or resizes an element, everybody else on the board SHALL see it move and resize smoothly from where it was to where it is now within about a quarter of a second, instead of jumping. Lines attached to it SHALL follow along. A further change that arrives meanwhile SHALL continue from where the element is shown, without a jump. Colour changes of others SHALL fade.

#### Scenario: Somebody moves a note
- **WHEN** another person on the board moves a sticky note
- **THEN** the note glides to its new place on the person's screen and arrows attached to it follow

#### Scenario: A steady stream of moves
- **WHEN** another person drags a note slowly across the board, sending many small moves
- **THEN** the note follows smoothly and does not stutter or jump back

#### Scenario: Viewers see it too
- **WHEN** a viewer watches a board while an editor moves notes
- **THEN** the viewer sees the notes glide like everybody else

### Requirement: Timer elements reach everybody on the board
A change of the running state of a timer element that the server accepted SHALL be sent to every connection of that board together with the server's time. Joining a board SHALL bring the running state of all its timers. The server SHALL tell everybody when a countdown element reaches its end, and SHALL refuse timer commands from viewers and for elements that are no timers on that board.

#### Scenario: Seeing each other's timers
- **WHEN** two people have a board open and one starts, pauses or resets a timer element
- **THEN** the other sees it without reloading

#### Scenario: End told by the server
- **WHEN** a running countdown element reaches its end
- **THEN** the server tells every connection of the board that its time is up, once

#### Scenario: Catching up on timers
- **WHEN** timers were started or reset while a person was disconnected
- **THEN** the person sees every timer as it is now after reconnecting

#### Scenario: Command for something that is no timer
- **WHEN** a connection sends a timer command for a sticky note or for an element of another board
- **THEN** the server refuses it and nothing changes

#### Scenario: Command while disconnected
- **WHEN** an editor activates "Start" on a timer while the board is reconnecting
- **THEN** the command is not sent later, and the editor is told that timers can be controlled again once the board is connected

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

### Requirement: Videos played for everybody reach everybody on the board
A start, pause or jump of a video played for everybody that the server accepted SHALL be sent to every connection of that board with the position and the server's time. Joining a board SHALL bring the playing state of all its videos. The server SHALL refuse such commands from viewers, for videos not played for everybody and for elements that are no videos on that board.

#### Scenario: Seeing each other's commands
- **WHEN** two people have a board open and one pauses a video played for everybody
- **THEN** it pauses for the other at the same position without reloading

#### Scenario: Catching up after reconnecting
- **WHEN** a video was started for everybody while a person was disconnected
- **THEN** the person's player starts at the current position after reconnecting

#### Scenario: Command for something that is no video
- **WHEN** a connection sends a video command for a sticky note or for an element of another board
- **THEN** the server refuses it and nothing changes

#### Scenario: Viewer sends a command
- **WHEN** a viewer's connection sends a video command
- **THEN** the server refuses it and nothing changes

#### Scenario: Command while disconnected
- **WHEN** an editor presses play on a video played for everybody while the board is reconnecting
- **THEN** the command is not sent later, and the editor is told that videos can be controlled again once the board is connected

### Requirement: Following another person's view
A person on a board SHALL be able to follow the view of another person on it from the people island. While following, the own view SHALL show the same middle as the other's view at the same zoom, so that a smaller screen shows less around it and a larger one more, and SHALL move with it. A view passed on without its zoom SHALL be zoomed so that all of it fits. Following SHALL end when the person moves or zooms the view, stops it, or the other person leaves. The view SHALL be passed on live and never stored.

#### Scenario: Following
- **WHEN** Ada presses "Follow Grace Hopper" and Grace pans to a far corner of the board
- **THEN** Ada's view moves there too, and Ada sees a frame in Grace's colour with "Following Grace Hopper" and "Stop"

#### Scenario: A smaller screen keeps the zoom
- **WHEN** Ada on her phone follows Grace, who sees a big board at 40 % on a wide screen
- **THEN** Ada sees the middle of Grace's view at 40 %, not zoomed further out

#### Scenario: Grace has not moved yet
- **WHEN** Ada starts following Grace, who has not moved her view since Ada joined
- **THEN** Ada's view moves at once to what Grace sees

#### Scenario: Moving ends it
- **WHEN** Ada, while following, drags the board or zooms
- **THEN** following ends and the view stays where Ada put it

#### Scenario: The other leaves
- **WHEN** Grace closes the board while Ada follows her
- **THEN** following ends

#### Scenario: The followed person is told
- **WHEN** Ada starts following Grace
- **THEN** a screen reader on Grace's side says "Ada Lovelace follows your view"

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
