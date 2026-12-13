# board-chat Specification

## Purpose

Lets everybody on a board write short messages to each other in a panel that slides in from the side, kept with the board so that people who come later can read them.

## Requirements

### Requirement: Who may chat
Every person on a board SHALL be able to read its chat and write in it: the owner, editors, viewers, and guests of a link to view or to edit. Nobody else SHALL be able to read or write it.

#### Scenario: Viewer writes
- **WHEN** a viewer writes "Can you zoom in on the left part?"
- **THEN** everybody on the board sees the message with the viewer's name

#### Scenario: Guest writes
- **WHEN** a guest of a link to view writes a message
- **THEN** everybody on the board sees it with the guest's name and the tag "Guest"

#### Scenario: Not on the board
- **WHEN** somebody who is neither a member nor a guest of the board asks for its messages
- **THEN** they get none

### Requirement: Writing a message
A message SHALL hold plain text of 1 to 1000 characters after trimming, with line breaks. Enter SHALL send it and Shift+Enter SHALL start a new line. Web addresses starting with http:// or https:// SHALL be shown as links that open in a new tab. Every message SHALL reach everybody on the board at once.

#### Scenario: Sending
- **WHEN** a member types "Let's vote in five minutes" and presses Enter
- **THEN** the message appears at the bottom of everybody's chat with the member's name and the time, and the field is empty again

#### Scenario: Not a message
- **WHEN** a connection sends an empty message or one longer than 1000 characters
- **THEN** the server refuses it, stores nothing and sends nothing on

#### Scenario: Sent twice
- **WHEN** a message is sent again with the same id after the connection came back
- **THEN** it is stored and shown once

### Requirement: Showing the chat
The chat SHALL show messages oldest at the top, newest at the bottom, each with the writer's name, one's own as "You", and the time. Messages from the same writer within a few minutes SHALL be grouped under one name. New messages SHALL scroll the chat down when it is already at the bottom, and otherwise show a "New messages" button that jumps there.

#### Scenario: Reading back
- **WHEN** a person has scrolled up and a new message arrives
- **THEN** the chat stays where it is and a "New messages" button appears

### Requirement: The chat panel
A "Chat" button in the people island SHALL open and close the chat panel. The panel SHALL slide in from the right edge and out again; with reduced motion it SHALL appear and disappear without sliding. On narrow screens it SHALL cover the board. Escape and a close button SHALL close it and return the focus to the "Chat" button. Opening the chat SHALL close the comments panel, and the other way round.

#### Scenario: Opening
- **WHEN** a person activates "Chat"
- **THEN** the panel slides in, the field to write has the focus, and the board stays usable beside it

#### Scenario: Phone
- **WHEN** a person on a phone opens the chat
- **THEN** the panel covers the board, and closing it shows the board again where it was

### Requirement: Unread messages
While the chat is closed, the "Chat" button SHALL show how many messages others wrote since the chat was last open on this device for this board, up to "99+". Screen readers SHALL hear that a new message arrived, without its text. Opening the chat SHALL clear the count.

#### Scenario: Badge
- **WHEN** two others write while a person's chat is closed
- **THEN** that person's "Chat" button shows 2, and opening the chat clears it

#### Scenario: Coming back
- **WHEN** a person opens the board again on the same device after others wrote three messages
- **THEN** the "Chat" button shows 3

### Requirement: Deleting a message
Writers SHALL be able to delete their own messages, and the owner of the board any message. Others SHALL NOT. A deleted message SHALL disappear for everybody. Messages SHALL NOT be edited.

#### Scenario: Own message
- **WHEN** a member deletes their own message
- **THEN** it is gone for everybody

#### Scenario: Someone else's message
- **WHEN** an editor who does not own the board tries to delete a message of another person
- **THEN** no delete is offered, and the server refuses it

### Requirement: Messages are kept with the board
The server SHALL keep the newest 2000 messages of a board and drop older ones. Opening the chat SHALL show the newest 50; scrolling up SHALL load older ones. Messages SHALL be deleted with the board and with the account of their writer. A guest's messages SHALL stay with the guest's name after the guest link ends.

#### Scenario: Board opened again
- **WHEN** a member writes a message, closes the board and opens it again the next day
- **THEN** the message is in the chat

#### Scenario: Older messages
- **WHEN** a person scrolls to the top of a chat with 120 messages
- **THEN** the next older messages are loaded above, without the view jumping

### Requirement: The chat stays apart from the board
Messages SHALL NOT be part of undo and redo, the board history, the time machine, the PDF export, the Boardcraft file export, templates or copies of the board.

#### Scenario: Duplicated board
- **WHEN** a board with a chat is duplicated
- **THEN** the copy has an empty chat

### Requirement: Limits on the chat
The server SHALL accept at most 10 messages per connection within 10 seconds and SHALL refuse further ones, and the writer SHALL be told to wait a moment.

#### Scenario: Too fast
- **WHEN** a person sends 15 messages within 10 seconds
- **THEN** the first 10 reach everybody and the writer sees that they have to wait
