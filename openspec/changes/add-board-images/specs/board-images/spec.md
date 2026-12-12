# Spec Delta

## Purpose

Lets editors upload image files for a board and has the server keep them in an S3-compatible object store, deliver them only to members of the board and remove them once nothing uses them.

## ADDED Requirements

### Requirement: Image storage is configured by environment
The server SHALL keep image files in an S3-compatible object store given by environment variables: endpoint address, region, bucket, access key, secret key and whether to use path-style addresses. Image storage SHALL be off unless configured, a setting with an empty value SHALL count as not given, and the server SHALL report to the web app whether images are available.

#### Scenario: Nothing configured
- **WHEN** the server part starts without any image storage setting
- **THEN** it starts, and reports to the web app that images are not available

#### Scenario: Store configured
- **WHEN** the server part starts with endpoint, bucket, access key and secret key of an S3-compatible store
- **THEN** it reports to the web app that images are available

#### Scenario: Incomplete configuration
- **WHEN** the server part starts with some but not all of endpoint, bucket, access key and secret key
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the missing settings

#### Scenario: Store not reachable at start
- **WHEN** the server part starts with a complete configuration while the store is not reachable
- **THEN** it starts, and everything except uploading and showing images works

### Requirement: Uploading an image
An editor or owner of a board SHALL be able to upload an image file for that board. The server SHALL accept PNG, JPEG, GIF and WebP files of at most 10 MB, SHALL decide the format from the content of the file and not from what the browser claims, and SHALL answer with the identity of the stored image and its width and height in pixels.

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
- **WHEN** an editor uploads an SVG file, a PDF, or a text file sent as `image/png`
- **THEN** the server refuses it as an unsupported format and stores nothing

#### Scenario: Images not available
- **WHEN** image storage is not configured and an editor tries to upload an image
- **THEN** the server refuses because images are not available

#### Scenario: Store not reachable
- **WHEN** an editor uploads an image while the object store cannot be reached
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
The server SHALL remove an image from the object store and from its records once no element of its board, deleted ones included, has referred to it for at least a day after its upload, and SHALL remove all images of a board that is deleted for good. An image that an element of its board still refers to SHALL be kept, so that undoing a deletion brings the picture back.

#### Scenario: Uploaded but never placed
- **WHEN** an image was uploaded more than a day ago and no element refers to it
- **THEN** the next cleanup removes it from the store

#### Scenario: Image element deleted
- **WHEN** an editor deletes an image element and undoes it an hour later
- **THEN** the image shows again

#### Scenario: Board deleted for good
- **WHEN** a board is deleted for good, by its owner or when its time in the trash is over
- **THEN** the next cleanup removes all its images from the store
