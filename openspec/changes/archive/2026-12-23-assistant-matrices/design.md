# Design

## Quadrants by name

Quadrants are named `top-left`, `top-right`, `bottom-left`, `bottom-right`, the names `read_board` already gives a note's quadrant. The schema lists them as an enum; the server also takes 1 to 4 from callers that skip the schema. Titles come as a plain list of strings, so that the schema has no union types (Gemini refuses those); own colours come as a second list `quadrantColors`.

## Layout in a quadrant

The geometry is that of `matrixLayout.ts`: an axis band of 44 at the left and the bottom, the rest split in the middle, a title line of 40 at the top of each quadrant and 12 around its content. Notes go into a grid of slots of the largest note's size with a gap of 16, row by row; a slot that overlaps anything else in the matrix is skipped, so existing content is never covered.

## Growing

When a quadrant has fewer free slots than notes, the matrix grows by two note widths (one column in each half) or two note heights, whichever keeps the quadrants squarer, until every quadrant fits, at most 60 times. Everything in the matrix (by its middle, not rooms or matrices, not lines, not locked elements) is moved like `keptInPlace` in `matrix.ts`: its middle keeps its relative place in the quadrant area. A locked matrix is not grown.

## A note leaves where it was

A sorted note leaves its table cell, its date on a timeline, its group and its stack, and stands upright, as a note dropped into a matrix by hand.
