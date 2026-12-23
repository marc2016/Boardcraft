## ADDED Requirements

### Requirement: Building 2×2 matrices
For editors and owners the assistant SHALL be able to create a 2×2 matrix with axis names and quadrant titles in the person's language, to change them, and to sort existing and new sticky notes into its quadrants, without covering what lies in it. The panel SHALL show sorting as a step line, and the request SHALL stay one undo step.

#### Scenario: An effort/value matrix
- **WHEN** Ada selects six ideas and sends "make an effort/value matrix of these ideas"
- **THEN** a matrix with the axes Effort and Value appears, each idea lies in one of its quadrants, and the panel shows "Sorted 6 sticky notes into the matrix"

#### Scenario: One undo
- **WHEN** Ada presses undo after that request
- **THEN** the matrix is gone and the six ideas lie where they were
