# Design

## Context

Note pads (`pads.ts`) already give out new elements by a drag: a press on the sheet starts a `move` gesture with `tear`, the first move creates the note inside the same undo step and moves it. Dots follow the same path. Elements are JSON checked by `ElementCheck`, so the new types need no migration. Pointers go out as `cursor` messages at most 20 times a second; the selection as `selection`; the history stores each step with the account or guest name the socket knows.

## Goals / Non-Goals

**Goals:**
- Pulling a dot is as quick as tearing off a note, also on touch.
- Anonymous means nothing on the board, in the live pointers, selections or the time machine tells who placed a dot.

**Non-Goals:**
- Limiting how many dots a person may take, or counting votes per element. Those can follow as their own issues.
- Dots that stick to a note and move with it.
- Hiding the sender from somebody who reads the raw socket messages: the server still tells each browser which connection sent a change, as for every element, but no screen shows it.

## Decisions

### 1. Two element types

`dotpool` holds `x`, `y`, `w`, `h`, `colors` (one to six distinct shape colours, in the order chosen) and `named` (true or missing). `dot` holds `x`, `y`, `w`, `h`, `color` (a shape colour) and `name` (the display name, only on a named dot, at most 80 characters). The name is written by the browser of the person who pulls the dot, from their own display name or guest name. A server stamp was considered, but someone moving another person's dot would then have to keep the name unchanged anyway, and anyone who can edit the board can write any text on it already.

### 2. Look and hit areas

A pool is a light tray with rounded corners: a strip on top (a sixth of the height, at least 14) with grip dots and a small person or mask mark for named or anonymous, and below it one column per colour, each with a little pile of three dots in that colour. A press on a column pulls a dot of its colour; a press on the strip moves the pool, as on a pad. A new pool is 144 by 144, like a new note. A dot is a circle of 36 by default, resizable while staying round; a named dot shows up to two initials in white or dark, whichever reads better on its colour.

### 3. Pulling

The pull is the pad's gesture with a different maker: `pulledDot(pool, column, me, z)` makes the dot centred on the pointer, inside the same step, and moves it. A locked pool still gives dots. Viewers pull nothing. For one selected pool, Enter and "Take a dot" in the selection bar put a dot of its first colour beside it.

### 4. Settings

For one selected pool the selection bar shows the colour palette of shapes as toggles (at least one stays on) and a toggle "Show names on dots". Changing them changes only dots pulled from then on.

### 5. Anonymity

- **Pointer.** `BoardSync.hidePointer(ms)` sends `{type:'cursor', hidden:true}` at once and holds back pointer positions until the time is over; the server passes the message on to the others, whose stores drop that pointer. The pull of an anonymous dot hides the pointer from the press until 1.5 s after the release.
- **Selection.** The store leaves anonymous dots out of the selection it shares, always, so that selecting one never shows a coloured outline with a name.
- **History.** The socket records a put or delete in which every element is a dot without a name with no account and no guest name, so the time machine says "somebody".

## Risks / Trade-offs

- An old browser that does not know `hidden` ignores the message and keeps showing the last pointer near the pool until it fades; the newer one hides it. Acceptable, browsers update on their own.
- A dot moved together with other elements in one step is recorded with the person, because the step is not only dots.
