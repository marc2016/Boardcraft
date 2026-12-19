## ADDED Requirements

### Requirement: Format of text in shapes
`create_elements` and `update_elements` SHALL take the format of a shape's text (`align`, `valign`, `font`, `textSize`, `bold`, `italic`, `underline`, `strike`) with the values the app stores, and `read_board` SHALL return the parts of a shape's format that differ from the default. Setting a part to its default SHALL store the shape without that part.

#### Scenario: Setting and reading
- **WHEN** an assistant updates a shape with `font: "mono"` and `bold: true` and reads the board
- **THEN** the shape is returned with `font: "mono"` and `bold: true`

#### Scenario: Back to the default
- **WHEN** an assistant updates that shape with `bold: false`
- **THEN** the shape is stored without `bold`

#### Scenario: Not a shape
- **WHEN** an assistant updates a sticky note with `bold: true`
- **THEN** the call fails with a message that a note has no text format, and nothing changes
