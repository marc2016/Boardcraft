# miro-import Specification

## Purpose

Importing a Miro board as a new board, through Miro's REST API with access by connecting Miro or by a token, and how Miro items become Boardcraft elements.

## Requirements

### Requirement: Importing a Miro board

A signed-in person SHALL be able to choose "Import from Miro" in the board overview, paste the link of a Miro board and give access to it. Boardcraft SHALL then fetch the board through the Miro REST API and create a new board owned by that person, named like the Miro board, which opens when the import is done.

#### Scenario: Importing a board

- **WHEN** a person pastes the link of a Miro board they can read and gives access
- **THEN** a new board of theirs with the board's name and its elements is created and opens

#### Scenario: Not a Miro link

- **WHEN** the pasted text is not the link of a Miro board
- **THEN** the dialog says so and nothing is fetched

#### Scenario: No access to the board

- **WHEN** Miro refuses the board because the access does not reach it
- **THEN** the dialog says that Miro did not allow access to this board and no board is created

### Requirement: Access by connecting Miro

When the administrator has configured a Miro app, the dialog SHALL offer "Connect Miro". It SHALL lead the person to Miro to allow read access to boards and back to the dialog with the link they entered. The access SHALL be kept only in the person's session and SHALL be dropped when the import ends.

#### Scenario: Connecting

- **WHEN** a person presses "Connect Miro" and allows access in Miro
- **THEN** they return to the dialog, their link is still there, and they can start the import

#### Scenario: Not configured

- **WHEN** no Miro app is configured on the instance
- **THEN** the dialog offers only the token

### Requirement: Access by a Miro token

The dialog SHALL always offer to paste a Miro access token instead, with a short guide how to get one. The token SHALL be used only for this import and SHALL NOT be stored, logged or shown again.

#### Scenario: Wrong token

- **WHEN** a person imports with a token that Miro does not accept
- **THEN** the dialog says that Miro did not accept the token and no board is created

#### Scenario: Nothing kept

- **WHEN** an import with a token has ended
- **THEN** the token is in no database table, log or later answer of the server

### Requirement: How Miro items become elements

The import SHALL turn sticky notes into sticky notes, shapes into shapes, text into free text, connectors into arrows docked to the same elements, images into copied images, frames into rectangles with their title above them, cards into sticky notes with their title, and YouTube or Vimeo embeds into videos while videos are on. Colours, sizes, forms and arrow styles SHALL map to the nearest that Boardcraft offers.

#### Scenario: Sticky note

- **WHEN** a Miro board holds a light blue sticky note with "Idea" at some place
- **THEN** the new board holds a blue sticky note with "Idea" at the same place relative to the other elements

#### Scenario: Arrow between two shapes

- **WHEN** a Miro connector joins two shapes with a dashed line and an arrow at the end
- **THEN** the new board holds a dashed arrow docked to both shapes with a head at the end

#### Scenario: Shape Boardcraft does not have

- **WHEN** a Miro board holds a star shape with text
- **THEN** the new board holds a rectangle of the same size and colour with that text

#### Scenario: Image

- **WHEN** a Miro board holds an image
- **THEN** the new board holds the same picture, stored in Boardcraft and not loaded from Miro

### Requirement: Position, rotation and groups are kept

Elements SHALL keep their places relative to each other, including elements inside frames, and their rotation where Boardcraft turns that kind of element. Items grouped in Miro SHALL be grouped on the new board.

#### Scenario: Element in a frame

- **WHEN** a sticky note lies inside a Miro frame
- **THEN** it lies inside the frame's rectangle on the new board

#### Scenario: Group

- **WHEN** three items are grouped in Miro
- **THEN** they form one group on the new board

### Requirement: Text is plain and checked

Text from Miro SHALL be reduced to plain text with its line breaks, and every element SHALL pass the same checks as a change made on a board.

#### Scenario: Formatted text

- **WHEN** a Miro sticky note holds bold text and a list
- **THEN** the note holds the same words as plain text, one list entry per line

### Requirement: Progress and report

The import SHALL run in the background and the dialog SHALL show its progress. At the end the dialog SHALL say how many elements were imported and how many items were skipped, by kind. Unknown kinds of items SHALL be skipped without stopping the import.

#### Scenario: Skipped items

- **WHEN** a Miro board holds two documents and a mind map besides notes
- **THEN** the notes are imported and the dialog lists the documents and the mind map nodes as skipped

#### Scenario: Leaving the dialog

- **WHEN** the person closes the dialog during the import
- **THEN** the import goes on and the new board appears in the overview when it is done

### Requirement: Limits and failures

The import SHALL respect Miro's rate limits by waiting and trying again. It SHALL refuse a board with more than 5,000 importable elements. If fetching fails midway, no board SHALL be created.

#### Scenario: Too big

- **WHEN** a Miro board holds more than 5,000 importable items
- **THEN** the dialog says the board is too large and no board is created

#### Scenario: Miro fails midway

- **WHEN** Miro stops answering while items are fetched
- **THEN** the dialog says the import failed and no board is created

### Requirement: Styles come from each item

Where Miro's list of items leaves out the style of a sticky note, shape or text, the import SHALL read it from that item's own endpoint, so that colours, fill and text sizes are kept.

#### Scenario: List without styles

- **WHEN** Miro lists a light blue sticky note without its style
- **THEN** the import asks Miro for that note and the new board holds a blue sticky note
