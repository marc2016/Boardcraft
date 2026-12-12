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
An image SHALL be selected, moved, duplicated, reordered, deleted and undone like the other elements. Dragging a corner of a single selected image SHALL keep its proportions; dragging a side SHALL stretch it. An image SHALL have no text and no colour. Where its file cannot be shown, a placeholder SHALL stand in its place.

#### Scenario: Resizing at a corner
- **WHEN** an editor drags a corner handle of a selected image
- **THEN** the image grows or shrinks and keeps its proportions

#### Scenario: Duplicating
- **WHEN** an editor duplicates an image
- **THEN** a copy showing the same picture appears beside it

#### Scenario: File missing
- **WHEN** an image element refers to a file that cannot be loaded
- **THEN** the board shows a placeholder of the same size in its place

#### Scenario: Screen reader
- **WHEN** a person moves to an image with the keyboard
- **THEN** it is announced as an image with the name of its file

### Requirement: Pasting images from the clipboard
When images are available, an editor SHALL be able to paste an image from the clipboard onto the board with Ctrl+V or ⌘V, or with "Paste" from the browser's menu. Image data, such as a screenshot, and copied image files SHALL both be accepted. The image SHALL be placed as one chosen with the "Image" button: in the middle of the view, at its proportions, selected. While a text is being edited, pasting SHALL go into the text as before.

#### Scenario: Screenshot
- **WHEN** an editor takes a screenshot to the clipboard and presses Ctrl+V or ⌘V on the board
- **THEN** the screenshot appears in the middle of the view at its proportions and is selected

#### Scenario: Copied image file
- **WHEN** an editor copies a JPEG file in the file manager and pastes it on the board
- **THEN** the picture appears in the middle of the view and is selected

#### Scenario: Image copied in the browser
- **WHEN** an editor uses "Copy image" on a picture in another tab and pastes it on the board
- **THEN** the picture appears in the middle of the view and is selected

#### Scenario: Several images
- **WHEN** an editor pastes two copied image files at once
- **THEN** both appear side by side in the middle of the view and are selected

#### Scenario: While typing text
- **WHEN** an editor is typing the text of a sticky note and pastes
- **THEN** the pasted text goes into the note, and no image is placed

#### Scenario: Clipboard without an image
- **WHEN** an editor pastes while the clipboard holds no image
- **THEN** nothing is put on the board

#### Scenario: Viewer
- **WHEN** a viewer pastes an image on the board
- **THEN** nothing is put on the board

### Requirement: Docking points on images
Every image SHALL have the four docking points of the other elements, at the middles of its top, right, bottom and left sides, shown and used as on a shape: arrows SHALL be drawn from them with the select and the arrow tool, end on them docked, and stay docked while the image is moved or resized. Lines let go elsewhere on an image SHALL attach loosely to its outline.

#### Scenario: Markers on an image
- **WHEN** an editor with the select tool moves the pointer over an image
- **THEN** four markers appear just outside the middle of its four sides

#### Scenario: Arrow from an image
- **WHEN** an editor drags from the right marker of an image onto the left marker of a sticky note
- **THEN** an arrow connects the middle of the image's right side with the middle of the note's left side

#### Scenario: Arrow to an image
- **WHEN** an editor drags from the bottom marker of a shape onto the top marker of an image and then moves and resizes the image
- **THEN** the arrow stays docked at the middle of the image's top side

#### Scenario: Loosely attached
- **WHEN** an editor draws an arrow and lets its end go in the middle of an image
- **THEN** the end meets the image's outline on the way towards the other end, and follows the image when it is moved

#### Scenario: Image deleted
- **WHEN** an image that an arrow is docked to is deleted
- **THEN** the arrow remains and that end becomes free where it was

### Requirement: Connected element from an image
When an arrow drawn from a docking point of an image is let go on the empty board, or a marker of an image is clicked without dragging, a sticky note of the standard size in the colour chosen last SHALL be placed at the end of the arrow instead of a copy of the image, placed and connected as a connected copy is, with its text ready for typing, as one step.

#### Scenario: Click on a marker of an image
- **WHEN** an editor clicks the right marker of an image without dragging
- **THEN** a sticky note appears to the right of the image at a fixed distance, an arrow connects the middle of the image's right side with the middle of the note's left side, and the note's text can be typed at once

#### Scenario: Dragging to the empty board
- **WHEN** an editor drags from the bottom marker of an image and lets go on the empty board
- **THEN** a sticky note appears with the middle of its top side where the pointer was let go, and the arrow is docked there

### Requirement: Hovered docking point stands out
On every element that has docking points, the marker under the pointer SHALL stand out from the other markers before anything is pressed: it SHALL grow and be filled with the accent colour, so that the editor sees which point a drag or a click will use. It SHALL return to normal when the pointer leaves it. With reduced motion, the change SHALL happen without animation.

#### Scenario: Pointer over a marker
- **WHEN** an editor moves the pointer over the right marker of a shape
- **THEN** that marker grows and is filled with the accent colour, and the other three markers stay as they are

#### Scenario: Pointer leaves the marker
- **WHEN** the pointer moves from the marker back onto the shape
- **THEN** the marker returns to its normal size and look, and all four markers stay shown

#### Scenario: Every kind of element
- **WHEN** an editor moves the pointer over a marker of a sticky note, a text or an image
- **THEN** that marker stands out in the same way

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion and an editor moves the pointer over a marker
- **THEN** the marker stands out at once, without growing gradually

#### Scenario: Touch screen
- **WHEN** an editor uses a touch screen, where there is no pointer to hover
- **THEN** the markers look as before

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
