# Spec Delta

## ADDED Requirements

### Requirement: End-to-end tests on emulated phones and tablets
The automated check SHALL run the frontend's end-to-end tests also on an emulated phone and an emulated tablet with touch input and their screen sizes, in portrait and in landscape, and SHALL fail when one of them fails.

#### Scenario: Touch gesture broken
- **WHEN** a pull request breaks the double tap that starts editing a note
- **THEN** the CI check fails on the phone or tablet tests and names the failing test

#### Scenario: Layout reaches beyond the window
- **WHEN** a change makes an island reach beyond the window of a phone in landscape
- **THEN** the CI check fails
