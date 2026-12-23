# Design

## Size

As `placePoll`: twice as wide as a new note, and three tenths of a note's height per row of `rowsFor` (strip 0.6, question 1.3, 1.2 per answer, 0.15 at the bottom). A change of the answers keeps the height of a row, as `changePoll` does.

## Answers by text

The model gives answers as plain texts. When the answers change, an answer whose text the poll already has keeps that answer's id, so its votes stay; the board drops votes for answers that are gone when it checks the poll.

## What is read

| Poll               | voters | votes per answer | names |
| ------------------ | ------ | ---------------- | ----- |
| anonymous          | yes    | yes              | no    |
| named              | yes    | yes              | yes   |
| result hidden      | yes    | no               | no    |

This is what everybody on the board sees of the poll, so reading it tells the model nothing a person on the board could not see. The key of a vote is never sent.
