## MODIFIED Requirements

### Requirement: Unused images are removed
The server SHALL remove an image from its storage and from its records once no element of its board, deleted ones included, has referred to it for at least a day after its upload, and SHALL remove all images of a board that is deleted for good. An image that an element of its board still refers to SHALL be kept, so that undoing a deletion brings the picture back. The preview picture of a video element SHALL count as an image that the element refers to.

#### Scenario: Uploaded but never placed
- **WHEN** an image was uploaded more than a day ago and no element refers to it
- **THEN** the next cleanup removes it from the store

#### Scenario: Image element deleted
- **WHEN** an editor deletes an image element and undoes it an hour later
- **THEN** the image shows again

#### Scenario: Preview picture of a video
- **WHEN** a video element was added more than a day ago and is still on the board
- **THEN** the cleanup keeps its preview picture

#### Scenario: Board deleted for good
- **WHEN** a board is deleted for good, by its owner or when its time in the trash is over
- **THEN** the next cleanup removes all its images from the store

### Requirement: Copied boards bring their images
When a board is duplicated, published as a template or started from a template, the server SHALL copy the images that its elements show (deleted elements left out), preview pictures of videos included, to the new board under new ids and SHALL point the copied elements at them, so that every board owns the images it shows. If a file cannot be copied, the copy SHALL fail as a whole.

#### Scenario: Duplicated board
- **WHEN** an editor duplicates a board with an image and the original is later deleted for good
- **THEN** the duplicate still shows the image, and only members of the duplicate get it

#### Scenario: Board started from a template
- **WHEN** someone starts a board from a template that shows an image
- **THEN** the new board shows the image from its own copy

#### Scenario: Template with a video
- **WHEN** someone starts a board from a template that shows a video
- **THEN** the new board shows the video's preview picture from its own copy
