## ADDED Requirements

### Requirement: Styles come from each item

Where Miro's list of items leaves out the style of a sticky note, shape or text, the import SHALL read it from that item's own endpoint, so that colours, fill and text sizes are kept.

#### Scenario: List without styles

- **WHEN** Miro lists a light blue sticky note without its style
- **THEN** the import asks Miro for that note and the new board holds a blue sticky note
