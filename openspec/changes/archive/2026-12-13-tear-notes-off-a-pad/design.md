# Design: tear notes off a pad

## Context

Notes are elements of type `note` with a box and one of six colours. Stacks (#41) are notes that share a group and carry `stacked`. The server keeps only the fields a type has (`ElementCheck`) and board files list the types they keep (`BoardFiles`). Tools live in `toolbarLayout.ts`; the person can rearrange them, and new tools appear after the one before them.

## Goals / Non-Goals

Goals: a pad element; a drag from it makes a note; the pad stays and can still be moved; keyboard way to get a note; works with touch and a pen like any drag.

Non-goals: a limited number of sheets, pads that hold prepared texts, pads for shapes or other elements, guests on a phone (they have the note inbox).

## Decisions

**A type of its own, not a flagged note.** A pad is not a note: it has no text and no reactions, cannot be stacked or put in an inbox, and a drag on it does not move it. A flag on notes would need exceptions in all of those places; a new type `pad` with `x, y, w, h, color` needs none, and old clients simply skip an unknown type. The server checks it like a note box with a note colour; it can be locked and grouped, it is not turned.

**Drag on the sheet tears, the glued strip moves.** Like a real pad, the top strip (the glue, about a sixth of the height, at least 14 board units) is where it is held; the rest is the sheet. A press on the sheet that becomes a drag creates a note of the pad's colour and size under the pointer, at the same offset the pointer has on the pad, and drags it as a new note is dragged today; on release it is stored as one step and goes into edit mode. A press without a drag selects the pad. A press on the strip, or a drag of a selection that holds the pad when the press is on another element, moves it as usual. Alternatives were "drag a selected pad to move it" (conflicts with tearing twice in a row) and a modifier key (not on touch).

**The new note acts as a dropped note.** On release over another note the stack drop of #41 applies, so a pad feeds stacks. Snapping applies as for moving a note.

**Keyboard and menu.** "Tear off a note" in the selection bar (one pad selected) and the menu, and Enter on a selected pad, put the note to the right of the pad with a gap of 24, or below if something lies there already in the same way new notes are placed, then select it and open its editor.

**Look.** The top sheet in the note colour, two sheet edges below it (as on a stack), and the strip in the darker back colour of the note (`NOTE_BACK_COLORS`). A dashed line under the strip shows where a sheet tears off. For editors the sheet has a grab cursor and the strip a move cursor. Its accessible name is "Yellow note pad".

**Tool.** "Note pad" (B) comes after "Note inbox" in the toolbar, with the workshop tools, so that the order of the tools people already arranged is not shifted near the front. It places a pad in the colour last chosen for notes.

**Size.** Placed at the size new notes get. It can be resized like a note; torn notes take its size.

**Locked pads.** Locking keeps the pad in place and its colour fixed; tearing does not change the pad, so it stays allowed. A facilitator can lock pads in a template.

## Risks / Trade-offs

- A person who wants to move the pad and grabs the sheet gets a note; undo removes it in one step, and the strip has a move cursor.
- Older clients do not show pads; a board edited by them keeps the pad untouched, since the server stores elements one by one.
