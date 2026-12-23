## ADDED Requirements

### Requirement: Building polls
For editors and owners the assistant SHALL be able to create a poll with a question and two to ten answers, and to change its question, answers and settings without losing the votes of answers that stay.

#### Scenario: A poll on request
- **WHEN** Ada sends "make a poll: pizza, sushi or salad for lunch?"
- **THEN** a poll with that question and three answers appears, open for votes, and one undo removes it

### Requirement: The assistant reads polls
What the assistant reads of a poll SHALL be what the board shows of it: how many voted and, unless the result is hidden, the votes per answer, and on a named poll who chose what. While the result is hidden, the votes SHALL NOT be sent.

#### Scenario: The result
- **WHEN** five people voted on a visible poll and a viewer asks "what won the lunch poll?"
- **THEN** the assistant names the answer with the most votes and their number

#### Scenario: A hidden result
- **WHEN** the poll's result is hidden and Ada asks what won
- **THEN** the assistant says how many voted and that the result is hidden
