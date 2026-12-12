# board-pdf-export Specification

## Purpose

TBD - created by archiving change export-board-as-pdf. Update Purpose after archive.

## Requirements

### Requirement: Exporting a board as PDF

Every member SHALL be able to export a board that is not empty as PDF from the board
menu. The PDF SHALL show the board as vector graphics, with its text as text in the
app's typeface and its images embedded, and SHALL be named after the board.

#### Scenario: The whole board on one page

- **WHEN** a member chooses "Export as PDF…" and keeps "The whole board on one page"
- **THEN** the print dialog opens with the whole board on one page of its own proportions, ready to be saved as PDF

#### Scenario: Empty board

- **WHEN** the board is empty
- **THEN** the board menu offers no PDF export

### Requirement: Paper sizes for printing

The export SHALL offer A4, A3 and Letter in portrait and landscape. With a paper size,
the board SHALL be printed at its own size and split onto as many pages as it needs,
at most 64; a board that would need more SHALL be made smaller until it fits.

#### Scenario: A wide board on A4

- **WHEN** a member exports a board about twice as wide as an A4 landscape page on A4 landscape
- **THEN** the board is split onto two pages side by side
