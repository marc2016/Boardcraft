## ADDED Requirements

### Requirement: Website presents every built feature
The website SHALL describe every feature that is in the current build, grouped by area, and SHALL show what is still being built only with its state, such as in review, in progress or planned.

#### Scenario: Visitor looks for a feature
- **WHEN** a visitor reads the features on the website
- **THEN** every feature that is built is described there, with at least one picture or recording per area

#### Scenario: Work that is not merged
- **WHEN** the website names work that is not in the current build
- **THEN** it is shown in the roadmap with its state and not among the features

### Requirement: Recordings respect reduced motion
The website SHALL play its recordings of the app only muted, and SHALL NOT start them on its own when the system asks for reduced motion.

#### Scenario: Recording comes into view
- **WHEN** a recording scrolls into view and the system does not ask for reduced motion
- **THEN** it plays muted in a loop, and it pauses when it leaves the view

#### Scenario: Reduced motion requested by the system
- **WHEN** the visitor's system asks for reduced motion
- **THEN** the recordings show their controls and wait to be started

## MODIFIED Requirements

### Requirement: Screenshots can be retaken with one command
The pictures and the recordings of the app in the README and on the website SHALL be produced by a single documented command from the built app, so that they can be brought up to date whenever the look of the app changes.

#### Scenario: Look of the app changed
- **WHEN** a developer runs the documented command after changing the look of the app
- **THEN** the pictures in the README and on the website and the recordings on the website are replaced with current ones
- **AND** no running server is needed for it

#### Scenario: Only some pictures
- **WHEN** a developer names a part of a file name after the command
- **THEN** only the pictures and recordings whose file names contain it are retaken
