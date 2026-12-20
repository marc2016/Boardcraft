## MODIFIED Requirements

### Requirement: Website presents every built feature
The website SHALL describe every feature that is in the current build, grouped by area, and SHALL show what is still being built only with its state, such as in review, in progress or planned. A feature that is built but hidden in the app SHALL NOT be presented as a feature. A feature that works only after it is set up, such as with a key or a setting of the administrator, SHALL say what it needs.

#### Scenario: Visitor looks for a feature
- **WHEN** a visitor reads the features on the website
- **THEN** every feature that is built is described there, with at least one picture or recording per area

#### Scenario: Work that is not merged
- **WHEN** the website names work that is not in the current build
- **THEN** it is shown in the roadmap with its state and not among the features

#### Scenario: Feature hidden in the app
- **WHEN** a feature is merged but the app hides it from people for now
- **THEN** neither the website nor the README presents it among the features

#### Scenario: Feature that needs to be set up
- **WHEN** the website describes a feature that works only once a key is stored or an administrator switches it on, such as the assistant panel
- **THEN** its description says what has to be set up and by whom
