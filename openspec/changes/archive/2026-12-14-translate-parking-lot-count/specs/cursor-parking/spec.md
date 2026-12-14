## ADDED Requirements

### Requirement: Count in the person's language
The count of a lot SHALL be written in the language the person has chosen for the app, with the form of the words that the numbers call for in that language.

#### Scenario: German
- **WHEN** a person who uses the app in German sees a lot in which one of three people is parked
- **THEN** the lot shows "1 von 3 fertig"

#### Scenario: French plural
- **WHEN** a person who uses the app in French sees a lot in which two of three people are parked
- **THEN** the lot shows "2 sur 3 ont terminé"
