# board-files Specification

## Purpose

TBD - created by archiving change export-and-import-boards. Update Purpose after archive.

## Requirements

### Requirement: Exporting a board as a file

Every member of a board SHALL be able to download it as a Boardcraft file named after
the board with the extension `.boardcraft`. The file SHALL hold the board's name, its
background, every element as stored and the images the elements show, in a documented
format with a version number. It SHALL NOT hold members, roles, invite links,
reactions or the history.

#### Scenario: A viewer exports

- **WHEN** a viewer chooses "Export as Boardcraft file" in the board menu
- **THEN** the browser downloads the board as a `.boardcraft` file

#### Scenario: Not a member

- **WHEN** a person who is not a member asks for the file of a board
- **THEN** the server answers as if the board did not exist

### Requirement: Importing a board from a file

A signed-in person SHALL be able to import a Boardcraft file from the overview. The
import SHALL create a new board owned by that person with the name, background,
elements and images of the file, checked by the same rules as changes made on the
board. Arrows SHALL stay docked to the elements they were docked to.

#### Scenario: Importing an exported board

- **WHEN** a person imports a file exported from another board
- **THEN** a new board of theirs opens with the same elements and images

#### Scenario: Unknown element types

- **WHEN** the file holds elements of a type this version does not know
- **THEN** those elements are left out, the rest is imported, and the overview says how many were left out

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

### Requirement: Miro backup files are refused with their own reason

The import SHALL recognise a Miro backup file (`.rtb`), whose board Miro encrypts, and
SHALL refuse it with a message in the person's language that points to the import by
link. The overview SHALL not upload a file named `*.rtb`; the server SHALL refuse a file
that holds a `canvas.json` and no `board.json`. Every refusal of the file import SHALL be
shown in the person's language.

#### Scenario: A Miro backup file

- **WHEN** a person imports a Miro backup file (`.rtb`)
- **THEN** the import is refused with a message that Miro encrypts its backups and that the board can be imported by its link with "Import from Miro", and no board is created

#### Scenario: A renamed Miro backup

- **WHEN** a client sends a Miro backup under another name
- **THEN** the server refuses it with the reason `miro_backup_file`, and no board is created

#### Scenario: A broken file in German

- **WHEN** a person whose language is German imports a file that is not a Boardcraft file
- **THEN** the overview says so in German
