# polls Specification

## Purpose

Polls on a board: a question with fixed answers, on which everybody votes and sees the result live, with names or anonymously.

## Requirements

### Requirement: Placing a poll
An editor SHALL be able to place a poll with the tool "Poll" (key Y). A new poll SHALL ask "Question?" with the answers "Yes" and "No" in the language of the person who places it, and SHALL be anonymous, allow one answer per person, show its result and be open. A poll SHALL show a strip on top, its question, and a row for each answer.

#### Scenario: Placing a poll
- **WHEN** an editor chooses Poll and clicks on the board
- **THEN** an open, anonymous poll with two answers and no votes lies there, selected

### Requirement: Voting
Everybody who can edit the board SHALL have one vote on each poll. A tap on an answer row SHALL choose that answer; a tap on the chosen answer SHALL take the vote back; on a poll that allows one answer, a tap on another answer SHALL move the vote there. On a poll that allows several, each tap SHALL add or take away that answer. The tap SHALL NOT select the poll. Viewers SHALL NOT vote, and nobody SHALL change another person's vote.

#### Scenario: Voting
- **WHEN** Ada taps "Yes"
- **THEN** the poll holds Ada's vote for "Yes", and Bob sees one vote for "Yes"

#### Scenario: Changing one's vote
- **WHEN** Ada voted "Yes" and taps "No"
- **THEN** the poll holds one vote of Ada's, for "No"

#### Scenario: Several answers
- **WHEN** a poll allows several answers and Ada taps "A" and then "B"
- **THEN** Ada's vote holds "A" and "B"

#### Scenario: A viewer
- **WHEN** a viewer taps an answer
- **THEN** no vote is placed

### Requirement: Live result
Each answer row SHALL show the number of its votes and its share of the people who voted, in percent, and SHALL fill from the left in proportion to that share. The strip SHALL show how many voted. The person's own choices SHALL be marked. A change of a vote SHALL show to everybody on the board at once. The poll's name for screen readers SHALL say its question, how many voted and the leading answer.

#### Scenario: Shares
- **WHEN** three people vote "Yes" and one votes "No"
- **THEN** "Yes" shows 3 and 75 %, "No" shows 1 and 25 %, and the strip says four votes

### Requirement: Hidden result
An editor SHALL be able to hide a poll's result. While it is hidden, the rows SHALL show neither counts, shares nor fill, and the strip SHALL still say how many voted; the person's own choices SHALL stay marked. Showing the result again SHALL show it to everybody.

#### Scenario: Revealing
- **WHEN** a poll's result is hidden, five people voted, and an editor shows the result
- **THEN** everybody sees the counts and the shares of the five votes

### Requirement: Named or anonymous
A poll's settings SHALL choose whether it shows who voted. On a named poll, each answer row SHALL show the initials of up to three of its voters and how many more, with their names to screen readers. On an anonymous poll, the others SHALL NOT see the pointer of a person over the poll or while voting, the poll SHALL NOT be shown to others as selected by someone, and the board's history SHALL name nobody for a vote.

#### Scenario: Anonymous vote in the history
- **WHEN** Ada votes on an anonymous poll
- **THEN** the step in the history names nobody

### Requirement: Closing and starting again
An editor SHALL be able to close a poll: then nobody SHALL be able to vote or take a vote back, and the poll SHALL show that it is closed. An editor SHALL be able to open it again. Starting again SHALL take back all votes and open the poll. A locked poll SHALL still take votes, and SHALL NOT be started again.

#### Scenario: A closed poll
- **WHEN** a poll is closed and Ada taps an answer
- **THEN** no vote changes

#### Scenario: Starting again
- **WHEN** an editor starts a closed poll with ten votes again
- **THEN** the poll is open and holds no votes

### Requirement: Editing question and answers
For one selected poll, the selection bar SHALL offer its settings: the question, the answers (from two up to ten, each up to 100 characters), several answers or one, showing names, hiding the result, closing or opening, starting again, and the person's own vote as check boxes for the keyboard. Adding or removing an answer SHALL change the poll's height so that each row keeps its size.

#### Scenario: Adding an answer
- **WHEN** an editor adds the answer "Maybe" to a poll with "Yes" and "No"
- **THEN** the poll shows three rows and is one row higher

#### Scenario: Removing an answer with votes
- **WHEN** an editor removes the answer "No", which two people chose
- **THEN** their votes for "No" are gone

### Requirement: Votes kept by the server
The server SHALL check a poll's data: two to ten answers with unique ids and text up to 100 characters, a question up to 200 characters, at most 500 votes with unique keys. The server SHALL derive the key of the sender's vote from the person and the poll, SHALL refuse choices of answers that do not exist and more than one choice when the poll allows one, and SHALL keep the stored votes when the poll is stored again.

#### Scenario: Moving a poll keeps its votes
- **WHEN** Ada moves a poll while Bob votes on it
- **THEN** the poll holds Bob's vote at its new place

#### Scenario: A copy starts empty
- **WHEN** an editor duplicates a poll with votes
- **THEN** the copy holds no votes

### Requirement: Polls in pictures
A poll SHALL be drawn in the board picture and in PNG and PDF export as it shows on the board, with its result as far as it is shown.

#### Scenario: Export
- **WHEN** a board with a poll showing its result is exported as PNG
- **THEN** the picture shows the question, the answers and their bars
