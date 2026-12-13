# element-comments Specification

## Purpose

TBD - created by archiving change comment-on-elements. Update Purpose after archive.

## Requirements

### Requirement: Writing a comment
Every member of a board, whatever their role, SHALL be able to write a comment on any element except lines and pen strokes. A comment SHALL hold 1 to 2000 characters after trimming, and an element SHALL hold at most 200 comments. Comments SHALL NOT be part of the undo history.

#### Scenario: Commenting from the selection bar
- **WHEN** a member selects a sticky note, chooses Comments, types "Why this one?" and presses Enter
- **THEN** the comment shows in the panel with the member's name and the time, and the field is empty again

#### Scenario: Viewer comments
- **WHEN** a viewer selects an element and writes a comment
- **THEN** the comment is stored and shown to everybody, and the element itself stays unchanged

#### Scenario: Not a comment
- **WHEN** a connection sends an empty comment, one longer than 2000 characters, or one on a line
- **THEN** the server refuses it and stores nothing

### Requirement: Showing comments
An element that holds comments SHALL show a badge with their number. The comments of an element SHALL be shown in the order they were written, with writer, time and text, and SHALL reach everybody on the board at once.

#### Scenario: Seen live
- **WHEN** one person writes a comment on a note while another has the board open
- **THEN** the other sees a badge "1 comment" on the note, and activating it shows the comment

### Requirement: Deleting a comment
Writers SHALL be able to delete their own comments, and the owner of the board any comment. Others SHALL NOT.

#### Scenario: Own comment
- **WHEN** a member deletes their own comment
- **THEN** it is gone for everybody and the badge counts one fewer

#### Scenario: Someone else's comment
- **WHEN** an editor who does not own the board tries to delete a comment of another person
- **THEN** no delete is offered, and the server refuses it

### Requirement: Comments are kept with their element
The server SHALL keep comments when the board is closed. While their element is deleted the comments SHALL not be sent with the board; when the element is restored they SHALL come back. Comments SHALL be deleted with the account of their writer and when their element is deleted for good. A comment sent twice SHALL be stored once.

#### Scenario: Board opened again
- **WHEN** a member writes a comment, closes the board and opens it again
- **THEN** the comment is there

#### Scenario: Deleted and restored
- **WHEN** an element with a comment is deleted and the deletion is undone
- **THEN** the comment shows again
