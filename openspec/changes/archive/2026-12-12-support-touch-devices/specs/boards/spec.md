# Spec Delta

## ADDED Requirements

### Requirement: Overview on phones and tablets
The overview of boards, with its views, search and folders, SHALL fit a phone and a tablet in portrait and in landscape without the page scrolling sideways, and its controls SHALL take at least 44 × 44 px on a device whose main pointer is coarse.

#### Scenario: Phone in portrait
- **WHEN** a user opens the overview on a phone held upright
- **THEN** the tiles fill the width in one column, and the page scrolls only up and down

#### Scenario: Phone in landscape
- **WHEN** the user turns the phone to landscape
- **THEN** the tiles take two or more columns and the page still does not scroll sideways

#### Scenario: Board menu by finger
- **WHEN** a user taps the menu button of a tile on a phone
- **THEN** the board menu opens and each entry can be hit with a finger
