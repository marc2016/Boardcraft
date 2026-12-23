## ADDED Requirements

### Requirement: Building timelines
For editors and owners the assistant SHALL be able to create a timeline with milestones, phases and sticky notes at dates, laid out as one made in the app, to change it, and to put notes on dates of it. The assistant SHALL know the day of the request.

#### Scenario: A roadmap
- **WHEN** Ada sends "make a roadmap for the first half of 2027 with the launch on 1 April and a build phase until March"
- **THEN** a timeline from January to June appears with a milestone Launch on 1 April and a phase Build, and one undo removes it

#### Scenario: Notes onto dates
- **WHEN** Ada selects three notes and sends "put these on the timeline in the weeks after the launch"
- **THEN** the three notes sit below the axis at dates after 1 April and the timeline grows to hold them
