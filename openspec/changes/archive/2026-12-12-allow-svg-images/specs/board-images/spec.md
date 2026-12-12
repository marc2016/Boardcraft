## MODIFIED Requirements

### Requirement: Uploading an image
An editor or owner of a board SHALL be able to upload an image file for that board. The server SHALL accept PNG, JPEG, GIF, WebP and SVG files of at most 10 MB, SHALL decide the format from the content of the file and not from what the browser claims, and SHALL answer with the identity of the stored image and its width and height in pixels.

#### Scenario: Successful upload
- **WHEN** an editor uploads a PNG of 2 MB for a board
- **THEN** the server stores it and answers with its identity, its width and its height

#### Scenario: Viewer
- **WHEN** a viewer of a board tries to upload an image for it
- **THEN** the server refuses because the role does not allow it, and stores nothing

#### Scenario: Not a member
- **WHEN** a person who is not a member of a board tries to upload an image for it
- **THEN** the server answers as if the board did not exist, and stores nothing

#### Scenario: Too large
- **WHEN** an editor uploads a file larger than 10 MB
- **THEN** the server refuses it as too large and stores nothing

#### Scenario: Not an accepted image
- **WHEN** an editor uploads a PDF, an SVG document that declares entities, or a text file sent as `image/png`
- **THEN** the server refuses it as an unsupported format and stores nothing

#### Scenario: Images not available
- **WHEN** image storage is not configured and an editor tries to upload an image
- **THEN** the server refuses because images are not available

#### Scenario: Store not reachable
- **WHEN** an editor uploads an image while the S3 store cannot be reached or the folder cannot be written
- **THEN** the server answers that the image could not be stored, and no image is recorded

## ADDED Requirements

### Requirement: SVG images are cleaned before they are stored

The server SHALL store an uploaded SVG only after removing everything that could run,
load from elsewhere or link away: scripts, event handler attributes, `foreignObject`,
animation elements, links other than references within the image, `url(…)` references
to other places, `@import` rules and embedded images other than `data:` PNG, JPEG, GIF
or WebP. It SHALL take the size in pixels from `width` and `height`, else from the view
box, else 300 by 150.

#### Scenario: An SVG with a script

- **WHEN** an editor uploads an SVG with a rectangle, a script and an `onload` handler
- **THEN** the stored image has the rectangle and neither the script nor the handler

#### Scenario: Size from the view box

- **WHEN** an editor uploads an SVG with `viewBox="0 0 40 20"` and no width or height
- **THEN** the server answers with a width of 40 and a height of 20

### Requirement: Images are delivered so that nothing in them runs

The server SHALL deliver every image with `X-Content-Type-Options: nosniff` and a
content security policy that sandboxes it and forbids scripts and loading from other
places, allowing only inline styles and `data:` images.

#### Scenario: Opening an SVG directly

- **WHEN** a member opens the address of an SVG image in a browser tab
- **THEN** the answer is sandboxed and no script in it could run
