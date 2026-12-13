## MODIFIED Requirements

### Requirement: Browser tab shows the Boardcraft logo
The web app SHALL identify itself in the browser tab with the Boardcraft mark as its icon and "Boardcraft" in its title. The icon SHALL use a lighter blue when the browser uses a dark scheme, so that it stays visible in a dark tab bar.

#### Scenario: Tab icon
- **WHEN** a user opens the web app in a browser tab
- **THEN** the tab shows the Boardcraft mark as its icon and a title containing "Boardcraft"

#### Scenario: Dark tab bar
- **WHEN** a user whose browser uses a dark scheme opens the web app
- **THEN** the tab icon is drawn in a lighter blue

## ADDED Requirements

### Requirement: Logo variants

The Boardcraft mark SHALL exist in three variants: in colour (the accent blue with a
lighter upper note, the default), in one solid colour, and in white for dark or coloured
backgrounds. The web app's logo SHALL offer all three, and the repository SHALL contain
each as an SVG file.

#### Scenario: Single colour

- **WHEN** the logo is shown in the single-colour variant
- **THEN** both notes are drawn solid in the colour of the surrounding text

#### Scenario: Dark background

- **WHEN** the logo is shown in the variant for dark backgrounds
- **THEN** the mark and the name are white
