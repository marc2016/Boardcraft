## ADDED Requirements

### Requirement: Printable 3D logo

The repository SHALL contain a 3D model of the Boardcraft mark that can be printed in its
colours, generated from a source that follows the geometry of the SVG mark. Each printable
file SHALL hold the plate and the two notes as separate parts, so that a multi-colour
printer can print each part in its own filament.

#### Scenario: Multi-colour print

- **WHEN** a person opens a 3MF file of the logo in a slicer
- **THEN** it loads as one object with a plate, an upper note and a lower note as parts

#### Scenario: Regenerate

- **WHEN** the mark or a print setting changes and `docs/logo-3d/build.sh` runs
- **THEN** the STL and 3MF files are rebuilt from the OpenSCAD source
