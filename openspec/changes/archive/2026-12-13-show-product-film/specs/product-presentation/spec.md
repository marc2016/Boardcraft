## ADDED Requirements

### Requirement: Product film plays only when started
The website SHALL offer a product film with voice and music that walks through the features, SHALL start it only when the visitor presses play, SHALL NOT load it before that, and SHALL offer subtitles in English and German.

#### Scenario: Visitor opens the website
- **WHEN** a visitor opens the website
- **THEN** the film shows a poster picture and its controls, does not play and is not downloaded

#### Scenario: Visitor starts the film
- **WHEN** the visitor presses play
- **THEN** the film plays with sound, and subtitles in English or German can be turned on in the player
