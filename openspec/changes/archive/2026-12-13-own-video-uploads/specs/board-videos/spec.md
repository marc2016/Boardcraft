## ADDED Requirements

### Requirement: Uploading a video file
When videos are switched on and the largest video file is above 0, an editor SHALL be able to put an own MP4 or WebM file on a board, from the "Video" dialog or by dropping the file onto the board. The browser SHALL first check that it can play the file and take a still from it as the preview picture; then the file SHALL be uploaded with visible progress and placed in the middle of the view, selected, at the file's proportions.

#### Scenario: Uploading from the dialog
- **WHEN** an editor opens "Video", chooses a 40 MB MP4 file and confirms
- **THEN** a progress bar shows the upload, and afterwards a video element with a still of the file and the file name as its title appears in the middle of the view and is selected

#### Scenario: Dropping a file
- **WHEN** an editor drops a WebM file onto the board
- **THEN** it is uploaded and placed where it was dropped

#### Scenario: Portrait video
- **WHEN** an editor uploads a video recorded upright on a phone
- **THEN** the element is higher than wide, and resizing it keeps those proportions

#### Scenario: A file the browser cannot play
- **WHEN** an editor chooses a file that the browser cannot play, such as a QuickTime file
- **THEN** nothing is uploaded and the dialog says that only MP4 and WebM videos the browser can play are accepted

#### Scenario: Too large
- **WHEN** an editor chooses a file larger than the instance's limit
- **THEN** nothing is uploaded and the dialog names the limit

### Requirement: The server checks uploaded videos
The server SHALL accept a video file only from an editor or owner of the board, SHALL decide its format from its first bytes, SHALL accept only MP4 (except QuickTime) and WebM, SHALL refuse files larger than the instance's limit without keeping them, and SHALL not hold a whole video in memory.

#### Scenario: Viewer
- **WHEN** a viewer sends a video file for a board
- **THEN** the server refuses because the role does not allow it, and stores nothing

#### Scenario: Not a video
- **WHEN** an editor sends a ZIP file as `video/mp4`
- **THEN** the server refuses it as an unsupported format and stores nothing

#### Scenario: Larger than the limit
- **WHEN** an editor sends 201 MB while the limit is 200 MB
- **THEN** the server refuses it as too large and stores nothing

### Requirement: Delivering a video file with seeking
The server SHALL deliver an uploaded video only to members of its board, guests included, so that a player can start without loading the whole file and jump anywhere in it. With an S3 store it SHALL redirect to a signed address of the store that is valid for one hour; with the folder store it SHALL answer range requests itself.

#### Scenario: Jumping in a long video
- **WHEN** a member plays an uploaded video of 150 MB and jumps to its last minute
- **THEN** playback goes on from there without the browser loading the bytes in between

#### Scenario: Not a member
- **WHEN** a person who is not a member of the board asks for its video file
- **THEN** the server answers as if the file did not exist

#### Scenario: Signature expired while playing
- **WHEN** a video from an S3 store has played for longer than an hour and a member jumps in it
- **THEN** the player gets a new address and goes on at the chosen place

### Requirement: Playing an uploaded video
An uploaded video SHALL play inside its element with the browser's own player, alone with the browser's controls or for everybody with the element's own controls, exactly like a video from a link. Nothing SHALL be loaded from any provider. A browser that cannot play the file SHALL show a message in the element instead of the player.

#### Scenario: Playing for everybody
- **WHEN** an editor starts an uploaded video that is played for everybody
- **THEN** it starts at the same position in every browser that has the board open

#### Scenario: Codec not supported here
- **WHEN** a member presses play on an uploaded video their browser cannot decode
- **THEN** the element says that this browser cannot play the video

### Requirement: Uploaded videos are removed and copied like images
Uploaded videos SHALL be removed by the same rule as images: when their board is deleted for good, or a day after their upload when no element of the board, deleted ones included, and no kept step of its history shows them. Copies of boards and templates, and pasting onto another board, SHALL copy the video files as they copy images.

#### Scenario: Uploaded but never placed
- **WHEN** a video was uploaded more than a day ago and no element shows it
- **THEN** the next cleanup removes it from the store

#### Scenario: Pasted onto another board
- **WHEN** an editor copies an uploaded video and pastes it on another board they edit
- **THEN** the other board plays the video from its own copy

## MODIFIED Requirements

### Requirement: Video elements are checked by the server
Besides what it refuses for every element, the server SHALL refuse a video whose provider is not YouTube, Vimeo or an uploaded file, whose video id does not have the provider's form or does not name a video file of the same board, whose start time is negative or longer than 24 hours, whose title is longer than 200 characters, or whose preview picture is not an image of the same board.

#### Scenario: Video survives closing
- **WHEN** a person puts a video on a board, closes the board and opens it again
- **THEN** the video is there with its preview picture at the same place and size

#### Scenario: Other provider
- **WHEN** a connection sends a video element whose provider is `example.com`
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Id that would change the player address
- **WHEN** a connection sends a YouTube video whose id contains `/` or `?`
- **THEN** the server answers with a refusal and stores nothing


#### Scenario: File of another board
- **WHEN** a connection sends a video element with provider `file` that names a video file of another board
- **THEN** the server answers with a refusal and stores nothing
