# Design

## Blocks

`TidyTools.blocks` joins elements with a union-find: members of a group, topics with
their parent, notes with the table of their cell, elements whose centre lies in a room
(rooms of a breakout and anonymous areas; the smallest room wins), and a dot with the
smallest element under its centre. Lines are left out; their docked ends follow. A block
is locked if any member is. Its colour and type are those of its largest member.

## Modes

- `compact`: blocks are taken in rows by their tops (a block whose top lies below the
  middle of the row's first block starts a new row), each row from left to right with
  24 between blocks, rows 48 apart.
- `by_color` / `by_type`: one cluster per colour (notes' colours first, then shapes') or
  per type, without headings.
- `clusters`: the model's clusters in its order, blocks in the order of the ids; a name
  becomes a free text (size l) above the cluster. Blocks of the scope in no cluster form
  a last cluster without heading.

Clusters are grids of about as many columns as rows, laid side by side, four to a row,
96 apart.

## Where it goes

The layout starts at the top left of the tidied blocks. Elements outside the scope and
locked blocks stay; if the laid-out area would overlap one of them, the whole layout is
shifted to the right of everything on the board.

## Limits

`ids` and the ids of a cluster take at most 200 elements, as every tool; without `ids`
the whole board is tidied, whatever its size. The changes are one apply, so one undo
step for the person, and count against the per-minute limit of changes like any tool.

## Not done

Sorting by author: elements do not store who made them.
