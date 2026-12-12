## ADDED Requirements

### Requirement: Profile picture

A signed-in person SHALL be able to set, change and remove a profile picture in the
profile settings. After choosing an image file they SHALL choose the section that is
kept by moving and zooming it, with the pointer or the keyboard, before it is saved.
The picture SHALL be shown in a circle.

#### Scenario: Choosing a section

- **WHEN** a person chooses a photo, zooms in, moves it and saves
- **THEN** the chosen square section becomes their profile picture

#### Scenario: Removing

- **WHEN** a person removes their picture
- **THEN** their initials are shown again everywhere

### Requirement: The picture replaces the initials

Wherever the web app shows a person's initials in an avatar (the account menu, the
members of a board and the people on a board), it SHALL show their profile picture
instead when they have one, and the initials while it loads or if it cannot be loaded.
Pictures SHALL be visible to everybody signed in and to nobody else.

#### Scenario: On a shared board

- **WHEN** a person with a picture opens a board that others have open
- **THEN** the others see the picture in the list of people on the board

### Requirement: Pictures the server takes

The server SHALL take as profile picture only a PNG, JPEG, GIF or WebP image of at most
512 KB and at most 1024 pixels on each side, and SHALL refuse anything else.

#### Scenario: An SVG

- **WHEN** a person sends an SVG file as their picture
- **THEN** the server refuses it and the picture stays as it was
