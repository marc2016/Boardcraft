# Design

## Context

`ElementCheck.shape` keeps eight optional fields: `align` (left, center, right), `valign` (top, middle, bottom), `font` (sans, serif, mono, hand), `textSize` (s, m, l, xl) and the flags `bold`, `italic`, `underline`, `strike`, kept only when true. A missing field is the default: centred both ways, sans, M, plain. A free text has `size` (s, m, l) and a colour. Notes, topics and the other kinds have no format; a full note shrinks its text by itself (#336).

`BoardTools.updateElements` copies the stored data and overwrites named fields, so it keeps a format today but cannot set one. `summary` does not show it.

## Goals / Non-Goals

Goals: the assistant sets everything the panel "Text format" sets, for many shapes in one step, and reads it.

Non-goals: format for part of a text (the app has one format per shape); format for notes, free texts and topics, which the app does not have; fonts beyond the four.

## Decisions

### 1. The fields carry the names of the stored data

The tools take `align`, `valign`, `font`, `textSize`, `bold`, `italic`, `underline`, `strike` on elements of type `shape`. The existing `size` stays the size of a free text; using one name for both would hide that a shape knows XL and a text does not. The schema lists the values as enums, in the plain form Gemini takes.

### 2. Setting a default removes the field

`bold: false` removes the flag, and `align: "center"`, `valign: "middle"`, `font: "sans"`, `textSize: "m"` remove their field, so that a shape formatted back to the default is stored as one that never had a format, as the app does it. A format field on an element that is not a shape is an error naming the element and what it can take instead ("a note has no text format").

### 3. Reading

`summary` adds the format fields of a shape that are set. Defaults are left out to keep the board summary short.

### 4. Locks and undo

Nothing new: a locked shape refuses the change as any other, and the change is part of the request's undo step.

### 5. Instructions

One sentence in the assistant's instructions and in the description of `update_elements`: which kinds have which format, and that the assistant says so when asked for a format a kind does not have, instead of rebuilding a note as a shape.

## Risks / Trade-offs

- The issue also names notes and free texts. The app cannot format them, so the tools cannot either; the follow-up issue covers the feature for people and tools together.

## Open Questions

None.
