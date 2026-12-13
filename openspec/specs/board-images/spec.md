# board-images Specification

## Purpose

Lets editors upload image files for a board and has the server keep them in an S3-compatible object store or a folder of its own, deliver them only to members of the board and remove them once nothing uses them.

## Requirements

### Requirement: Image storage is configured by environment
The server SHALL keep image files either in an S3-compatible object store or in a folder of its own file system, chosen by environment variables: for S3 the endpoint, region, bucket, access key, secret key and path-style addresses; for the file system the folder. Image storage SHALL be off unless one of them is configured, a setting with an empty value SHALL count as not given, and the server SHALL report to the web app whether images are available.

#### Scenario: Nothing configured
- **WHEN** the server part starts without any image storage setting
- **THEN** it starts, and reports to the web app that images are not available

#### Scenario: S3 store configured
- **WHEN** the server part starts with endpoint, bucket, access key and secret key of an S3-compatible store
- **THEN** it keeps images in that store and reports to the web app that images are available

#### Scenario: Folder configured
- **WHEN** the server part starts with a folder for images and no S3 settings
- **THEN** it keeps images in that folder and reports to the web app that images are available

#### Scenario: Both configured
- **WHEN** the server part starts with a folder for images and S3 settings
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error saying that only one kind of image storage can be used

#### Scenario: Incomplete S3 configuration
- **WHEN** the server part starts with some but not all of endpoint, bucket, access key and secret key
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the missing settings

#### Scenario: Folder not writable
- **WHEN** the server part starts with a folder for images that does not exist and cannot be created, or that it cannot write to
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the folder

#### Scenario: Store not reachable at start
- **WHEN** the server part starts with a complete S3 configuration while the store is not reachable
- **THEN** it starts, and everything except uploading and showing images works

### Requirement: Images in the published containers by default
The compose files of the repository SHALL configure the server to keep images in a folder on a volume next to the database files, so that a new installation and local development have images without an object store. Switching to an S3-compatible store SHALL need only the S3 settings and an empty folder setting.

#### Scenario: New installation
- **WHEN** an administrator installs Boardcraft with the published compose file and sets no image storage setting of their own
- **THEN** images are available and their files are kept in the folder `./files` next to the compose file

#### Scenario: Development
- **WHEN** a developer starts the server with `./mvnw spring-boot:run` or the whole application with Docker Compose
- **THEN** images are available without an object store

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

### Requirement: Delivering an image to members only
The server SHALL deliver an image file only to a signed-in member of the board it belongs to, in any role, with the format it was stored with. The answer SHALL tell the browser not to guess another format, SHALL forbid running anything in it, and MAY be kept by the browser, because an image never changes.

#### Scenario: Member
- **WHEN** a viewer of a board asks for an image of that board
- **THEN** the server delivers the file with its format

#### Scenario: Not a member
- **WHEN** a signed-in person who is not a member of the board asks for one of its images
- **THEN** the server answers that there is nothing at this address

#### Scenario: Not signed in
- **WHEN** somebody who is not signed in asks for an image
- **THEN** the server refuses because nobody is signed in

#### Scenario: Board in the trash
- **WHEN** a member asks for an image of a board that is in the trash
- **THEN** the server answers that there is nothing at this address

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

### Requirement: Images copied for pasting
When image elements or videos with a preview of the board are pasted from another board, the server SHALL copy their images to the target board under new ids before the elements are placed, provided the person may edit the target board and see the boards the images come from. If an image cannot be copied, the other elements SHALL still be pasted and the person SHALL be told.

#### Scenario: A photo to another board
- **WHEN** an editor copies an image element on one board and pastes it on another board they edit
- **THEN** the other board shows the photo, and its members see it although they are not members of the first board

#### Scenario: Not allowed
- **WHEN** a request asks to copy an image of a board the person cannot see
- **THEN** it is refused and nothing is copied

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

### Requirement: The file store keeps videos
The file store that keeps images SHALL also keep uploaded videos, next to the images of their board, so that the folder of the published containers and a backup of it hold them without further settings. For an S3 store, an optional public address SHALL name where browsers reach the store, when it differs from the address the server uses.

#### Scenario: Folder store
- **WHEN** an administrator uses the published compose file and editors upload videos
- **THEN** the videos are kept in `./files` and `deploy/backup.sh` saves them with the images

#### Scenario: Store with an internal address
- **WHEN** the server reaches the S3 store at `http://minio:9000` and `BOARDCRAFT_S3_PUBLIC_ENDPOINT` is `https://files.example.org`
- **THEN** browsers play uploaded videos from `https://files.example.org`
