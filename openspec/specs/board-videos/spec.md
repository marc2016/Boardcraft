# board-videos Specification

## Purpose

Lets editors put YouTube and Vimeo videos on a board, shows them without contacting the provider until somebody plays them, and lets a video be watched by everybody on the board at the same moment.

## Requirements

### Requirement: Adding a video from a link
When videos are switched on, an editor SHALL be able to put a video on a board by pasting a YouTube or Vimeo link into the dialog of the toolbar's "Video" button. The video SHALL appear in the middle of the view, 480 wide and 270 high, and SHALL be selected. Viewers and instances with videos switched off SHALL not be offered this.

#### Scenario: Link in the dialog
- **WHEN** an editor activates "Video", pastes `https://www.youtube.com/watch?v=dQw4w9WgXcQ` and confirms
- **THEN** a video element showing that video's preview picture and title appears in the middle of the view and is selected

#### Scenario: Link forms that are accepted
- **WHEN** an editor enters a `youtu.be` short link, a YouTube Shorts or embed link, a link with a start time, a `vimeo.com/<number>` link or an unlisted Vimeo link with its hash
- **THEN** the video is recognised, and a start time in the link is kept

#### Scenario: Not a video link
- **WHEN** an editor enters a link to another site, a YouTube playlist without a video or a Vimeo channel
- **THEN** nothing is put on the board and the dialog says that only YouTube and Vimeo videos can be shown

#### Scenario: Viewer
- **WHEN** a viewer opens a board
- **THEN** the toolbar has no "Video" button

### Requirement: Pasting a video link onto the board
When videos are switched on, an editor SHALL be able to paste a YouTube or Vimeo link onto the board with Ctrl+V or ⌘V; the video SHALL be placed as one added with the dialog. While a text is being edited, pasting SHALL go into the text as before. Pasting other text SHALL do what it did before.

#### Scenario: Pasting a link
- **WHEN** an editor copies a YouTube link in the browser's address bar and presses Ctrl+V on the board
- **THEN** a video element for that video appears in the middle of the view and is selected

#### Scenario: While typing
- **WHEN** an editor pastes a YouTube link while editing the text of a sticky note
- **THEN** the link goes into the note as text and no video is placed

### Requirement: Preview picture and title without contacting the provider
When a video is added, the server SHALL look up its title and preview picture at the provider once and keep the picture as an image of the board. The board, its export and its preview tile SHALL show the video from what is kept, so that no browser contacts YouTube or Vimeo before somebody plays the video. If the lookup fails or images are not available, the element SHALL show a neutral placeholder with the provider's name.

#### Scenario: Opening a board with a video
- **WHEN** a member opens a board with a video and plays nothing
- **THEN** the browser loads nothing from YouTube, Vimeo or their picture servers

#### Scenario: Provider not reachable
- **WHEN** an editor adds a video while the server cannot reach the provider
- **THEN** the video element is placed with a placeholder naming the provider and the link, and it can still be played

#### Scenario: Private video
- **WHEN** an editor adds a link to a video the provider does not show to the public
- **THEN** the dialog says that the video is not available and nothing is put on the board

### Requirement: What a video element shows
A video element SHALL show its preview picture filling the box, its title at the top in one line, the provider's name, and a large play button in the middle. It SHALL be selected, moved, resized at its proportions, duplicated, ordered, deleted, undone and attached to lines like an image. It SHALL have no text of its own and no colour.

#### Scenario: Resizing
- **WHEN** an editor drags a corner of a selected video
- **THEN** it keeps its proportions of 16 to 9

#### Scenario: Screen reader
- **WHEN** a person moves to a video with the keyboard
- **THEN** it is announced as a video with its title and provider, and the play button can be reached and activated with the keyboard

### Requirement: Playing a video alone
Activating the play button SHALL replace the preview picture with the provider's privacy-enhanced player inside the element and start it, for that person only, at the start time of the link. Playing, pausing and jumping in such a player SHALL be no change of the board and SHALL not reach anybody else. Viewers SHALL be able to play videos alone too.

#### Scenario: Pressing play
- **WHEN** a member activates the play button of a video that is not played for everybody
- **THEN** the video plays inside the element for that member only, and the others still see the preview picture

#### Scenario: Privacy-enhanced player
- **WHEN** a YouTube video is played
- **THEN** the player comes from `www.youtube-nocookie.com`, and a Vimeo player is asked not to track (`dnt=1`)

#### Scenario: Stopping
- **WHEN** a member activates the close button in the video's frame, or the element is deleted
- **THEN** the player is closed and the preview picture shows again

### Requirement: Working with a playing video
While a video plays, the element SHALL keep a frame at its top that selects and moves it, and moving, resizing and zooming SHALL move the player with it without stopping it. A player whose element is smaller than 160 by 90 pixels on the screen SHALL be paused and show the preview picture.

#### Scenario: Moving while it plays
- **WHEN** an editor drags a playing video by its frame
- **THEN** the video moves and keeps playing

#### Scenario: Zoomed out
- **WHEN** a person zooms out until a playing video is 120 pixels wide on the screen
- **THEN** the video pauses for that person and shows its preview picture

### Requirement: Playing a video for everybody
An editor SHALL be able to switch a video to "Play for everybody", as an ordinary change of the element that can be undone. Then editors and the owner SHALL start, pause and jump with the element's own controls, and everybody on the board SHALL see the video at the same position, within about two seconds, also after joining late or reloading. Viewers SHALL follow without controlling.

#### Scenario: Starting for everybody
- **WHEN** an editor presses play on a video played for everybody
- **THEN** the video starts at the same position in every browser that has the board open

#### Scenario: Jumping
- **WHEN** an editor drags the position bar of a video played for everybody to 2:30
- **THEN** every browser jumps to 2:30

#### Scenario: Joining late
- **WHEN** a person opens the board 40 seconds after an editor started a video for everybody at 0:00
- **THEN** the person's player starts at about 0:40

#### Scenario: Viewer
- **WHEN** a viewer has a board open with a video played for everybody
- **THEN** the viewer sees it play and pause with the others and has no controls for it

#### Scenario: Sound blocked by the browser
- **WHEN** a browser does not allow a video to start with sound without a click
- **THEN** the video starts without sound for that person, and a button "Turn sound on" is shown on it

#### Scenario: Switching back
- **WHEN** an editor switches "Play for everybody" off while the video plays
- **THEN** it stops for everybody and shows its preview picture

### Requirement: Playing for everybody is no change of the board
Starting, pausing and jumping in a video played for everybody SHALL NOT be undo steps and SHALL NOT change when the board was last worked on. The playing state SHALL be kept while somebody has the board open and SHALL be forgotten, paused at the start, when nobody has it open any more. Copies of a video SHALL not be playing.

#### Scenario: Undo after playing
- **WHEN** an editor moves a video, starts it for everybody and activates "Undo"
- **THEN** the video goes back to its old place and keeps playing

#### Scenario: Board left alone
- **WHEN** everybody closes a board while its video plays for everybody, and somebody opens it later
- **THEN** the video shows its preview picture and is not playing

### Requirement: Videos in pictures of the board
The exported image and the preview tile of a board SHALL show a video with its preview picture, its title and a play symbol, or its placeholder, and never a player.

#### Scenario: Export
- **WHEN** a member exports a board while a video plays
- **THEN** the image shows the video's preview picture with a play symbol at its place and size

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

### Requirement: Videos follow the instance setting
While an administrator has switched videos off, the server SHALL refuse link lookups and video elements its board does not hold yet, the web app SHALL offer no "Video" button and SHALL not turn pasted links into videos, and existing video elements SHALL show their preview picture without a play button. They SHALL still be moved and deleted.

#### Scenario: Switched off with videos on a board
- **WHEN** an administrator switches videos off and a member opens a board with a video
- **THEN** the video shows its preview picture without a play button, and nothing is loaded from the provider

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
