## MODIFIED Requirements

### Requirement: Broken or too large files are refused

The server SHALL refuse a file that is not a Boardcraft file, holds an element that
breaks the rules, holds more than 5,000 elements, is larger than 2 GB, holds an image
larger than 10 MB or a video larger than the instance's limit, or comes from a newer
format version, and SHALL create no board then. The server SHALL read the file from a
stream and SHALL not hold it in memory as a whole.

#### Scenario: A file from a newer version

- **WHEN** a person imports a file whose format version is newer than the server's
- **THEN** the import is refused with a message to update the instance, and no board is created

#### Scenario: A video above the limit

- **WHEN** a person imports a file with a video of 300 MB on an instance whose limit is 200 MB
- **THEN** the import is refused with a message naming the limit, and no board is created

## ADDED Requirements

### Requirement: Board files hold uploaded videos

The exported file SHALL hold the uploaded videos the board's elements show, and the
export SHALL be written as a stream. Importing it SHALL store those videos for the new
board. If the instance takes no uploaded videos, the videos SHALL keep their preview
picture and title, SHALL stay movable, and SHALL say that they cannot be played here
when somebody plays them.

#### Scenario: Export and import with a video

- **WHEN** a person exports a board with an uploaded video of 80 MB and imports the file
- **THEN** the new board plays the video from its own copy

#### Scenario: Instance without uploads

- **WHEN** a person imports a file with an uploaded video on an instance whose administrator switched uploads off
- **THEN** the board is created, the video shows its preview picture, and pressing play says that the video cannot be played here
