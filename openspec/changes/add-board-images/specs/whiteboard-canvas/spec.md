# Spec Delta

## ADDED Requirements

### Requirement: Images on a board
When images are available, an editor SHALL be able to put an image on a board by choosing a file with the "Image" button of the toolbar, by dropping image files onto the board, or by pasting an image from the clipboard. The image SHALL appear at its proportions, no larger than 640 on its longer side, and SHALL be selected. Viewers and instances without images SHALL not be offered this.

#### Scenario: Choosing a file
- **WHEN** an editor activates "Image" in the toolbar and chooses a PNG
- **THEN** the image appears in the middle of the view at its proportions and is selected

#### Scenario: Dropping files
- **WHEN** an editor drops two image files onto the board
- **THEN** both appear where they were dropped, side by side, and are selected

#### Scenario: Pasting
- **WHEN** an editor pastes an image from the clipboard while no text is being edited
- **THEN** the image appears in the middle of the view and is selected

#### Scenario: Large image
- **WHEN** an editor puts a photo of 4000 by 3000 pixels on the board
- **THEN** it appears 640 wide and 480 high

#### Scenario: Refused file
- **WHEN** an editor chooses a file that the server refuses as too large or of an unsupported format
- **THEN** nothing is put on the board and the editor is told why

#### Scenario: Images not available
- **WHEN** image storage is not configured, or the person is a viewer
- **THEN** the toolbar has no "Image" button, and dropping or pasting images does nothing

### Requirement: Working with an image
An image SHALL be selected, moved, duplicated, reordered, deleted and undone like the other elements, and lines SHALL attach and dock to it like to a shape. Dragging a corner of a single selected image SHALL keep its proportions; dragging a side SHALL stretch it. An image SHALL have no text and no colour. Where its file cannot be shown, a placeholder SHALL stand in its place.

#### Scenario: Resizing at a corner
- **WHEN** an editor drags a corner handle of a selected image
- **THEN** the image grows or shrinks and keeps its proportions

#### Scenario: Arrow to an image
- **WHEN** an editor draws an arrow onto a docking point of an image and then moves the image
- **THEN** the arrow stays docked at the middle of that side

#### Scenario: Duplicating
- **WHEN** an editor duplicates an image
- **THEN** a copy showing the same picture appears beside it

#### Scenario: File missing
- **WHEN** an image element refers to a file that cannot be loaded
- **THEN** the board shows a placeholder of the same size in its place

#### Scenario: Screen reader
- **WHEN** a person moves to an image with the keyboard
- **THEN** it is announced as an image with the name of its file

### Requirement: Image elements are checked by the server
The server SHALL accept an image element only with a position, a width and a height within the limits of other elements, a file name of at most 255 characters, and a reference to an image that was uploaded for the same board. Otherwise it SHALL refuse the element as invalid and store nothing.

#### Scenario: Image survives closing
- **WHEN** a person puts an image on a board, closes the board and opens it again
- **THEN** the image is there at the same place and size

#### Scenario: Image of another board
- **WHEN** a connection sends an image element that refers to an image uploaded for another board
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Unknown image
- **WHEN** a connection sends an image element that refers to no uploaded image
- **THEN** the server answers with a refusal and stores nothing

### Requirement: Exported pictures show images
The PNG export and the preview tile of a board SHALL show its images. An image whose file cannot be loaded SHALL appear as its placeholder.

#### Scenario: Export with an image
- **WHEN** a member exports a board that holds an image
- **THEN** the downloaded PNG shows the picture at its place and size

#### Scenario: Preview with an image
- **WHEN** an editor puts an image on a board and returns to the overview
- **THEN** the tile of the board shows the picture
