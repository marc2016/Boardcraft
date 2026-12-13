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
breaks the rules, holds more than 5,000 elements, is larger than 100 MB, or comes from
a newer format version, and SHALL create no board then.

#### Scenario: A file from a newer version

- **WHEN** a person imports a file whose format version is newer than the server's
- **THEN** the import is refused with a message to update the instance, and no board is created
