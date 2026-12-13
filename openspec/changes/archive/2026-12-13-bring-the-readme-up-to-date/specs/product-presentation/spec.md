## MODIFIED Requirements

### Requirement: README shows the product
The repository's README SHALL show what Boardcraft looks like and what works today with screenshots of the app, describe every built feature grouped by area, state the stage of the project, list the roadmap with the state of each step, and give a quick start.

#### Scenario: Reader opens the repository
- **WHEN** a reader opens the repository's front page
- **THEN** they see a screenshot of the app, the stage of the project and a way to start it without scrolling through technical reference first

#### Scenario: Reader looks for a feature
- **WHEN** a reader looks in the README for a feature that is in the current build
- **THEN** it is described under "What works today", and work that is not merged appears only in the roadmap with its state
