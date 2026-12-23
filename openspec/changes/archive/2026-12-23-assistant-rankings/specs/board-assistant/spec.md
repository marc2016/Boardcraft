## ADDED Requirements

### Requirement: Building rankings
For editors and owners the assistant SHALL be able to create a ranking with a title and entries in the order the request gives, sorted together or by each person on their own, and to change its title, highlighted places and flags.

#### Scenario: A ranking of options
- **WHEN** Ada selects four sticky notes with options and sends "make a ranking of these options that everyone sorts on their own"
- **THEN** a ranking with the four options as entries appears, each person sorts it on their own, and one undo removes it
