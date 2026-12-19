# Design

## Decision

Marc chose (Dec 19) "text smaller, then grow": shrink down to a readable minimum, and
only past it let the note grow. Other options were shrinking without limit, and keeping
today's growing note.

## How

`textLayout` lays out a note through `noteLayout`: it wraps the text at 16 px and, while
the lines are higher than the text area and the size is above `NOTE_MIN_FONT_SIZE` (10),
wraps again one pixel smaller. At most seven wraps; widths are cached in `text.ts`.

Everything that draws or edits note text already reads `fontSize` from `textLayout`: the
board, the editing field, the board picture and PDF. `grownToFitText` measures the
needed height with the layout's size, so it grows a note only when 10 px does not fit.

The size is never stored, so every client and every export agrees on it without a model
change, and old boards need no migration.

## Notes made elsewhere

Notes from the assistant and MCP tools (`BoardTools.createElements`), Miro imports and
old clients are stored with any height; nothing grows them, because growing happens
where text is typed. So the drawn layout goes on shrinking below 10 px, down to 4 px,
until the text fits, while `grownToFitText` stops at 10 px and grows the note from
there. Such a note never spills its text; made larger, its text grows back.
