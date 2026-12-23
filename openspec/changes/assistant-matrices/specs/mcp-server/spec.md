## ADDED Requirements

### Requirement: 2×2 matrices over MCP
`create_elements` SHALL create a 2×2 matrix from axis names, up to four quadrant titles and colours, with the size of a new matrix in the app, and `update_elements` SHALL change them.

#### Scenario: Five quadrants
- **WHEN** an assistant creates a matrix with five quadrant titles
- **THEN** the call fails with a message that a matrix has up to four, and nothing is created

### Requirement: Sorting notes into a matrix
The tool `sort_into_matrix` SHALL put existing sticky notes by id and new ones by text into named quadrants: a note already in its quadrant stays, the others are laid out in free places of their quadrant.

#### Scenario: Sorting
- **WHEN** an assistant calls `sort_into_matrix` with one existing note for `bottom-right` and a new note for `top-left`
- **THEN** reading the board gives the first note the quadrant `bottom-right` and the new one `top-left`

### Requirement: A matrix grows for its notes
Where the notes of `sort_into_matrix` do not fit, the matrix SHALL grow and what lies in it SHALL keep its place relative to the quadrants. A locked matrix SHALL NOT grow, and the call SHALL fail naming the lock.

#### Scenario: A full quadrant
- **WHEN** an assistant sorts twelve new notes into the top-left quadrant of a matrix of 400 by 300
- **THEN** the matrix is wider or higher, all twelve lie in the top-left quadrant, no two notes overlap, and a note that lay in the bottom-right quadrant still lies there

#### Scenario: Locked
- **WHEN** the matrix is locked and its top-left quadrant has no room for eight more notes
- **THEN** the call fails saying that the matrix is locked, and nothing moves
