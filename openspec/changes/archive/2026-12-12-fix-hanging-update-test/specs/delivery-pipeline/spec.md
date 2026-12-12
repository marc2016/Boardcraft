# Spec Delta

## ADDED Requirements

### Requirement: Script tests cannot hang
The test of the setup and update scripts SHALL stop a run that still waits for input after one minute and count it as failed, and the CI job that runs it SHALL be stopped after ten minutes, so that a waiting test fails the check instead of holding up the runs that follow it on main.

#### Scenario: Script asks more than the test answers
- **WHEN** the update script asks more questions in the test's terminal than the test types answers for
- **THEN** that run is stopped after a minute, the test names the command and fails, and the CI check reports failure
