## ADDED Requirements

### Requirement: Tidying up on request

The assistant SHALL use `tidy_up` to tidy up, sort or reorder many elements, deciding
clusters by meaning itself, and the panel SHALL show the step with the number of
elements tidied.

#### Scenario: Sorting by topic

- **WHEN** a person asks the assistant to sort the ideas on the board by topic
- **THEN** the assistant reads the notes, calls tidy_up with named clusters, and the panel shows "Tidied up N elements"
