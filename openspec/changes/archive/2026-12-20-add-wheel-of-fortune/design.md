# Design

## Context

Elements whose state changes through the server, not through a put of the whole element, exist already: to-do lists change one entry at a time (`todo`), mood meters one slider at a time (`mood`), timers and videos keep a shared clock (`timer`, `video`) read through `store.clock`, the server's time. A wheel of fortune needs a pick that nobody can fake and that every browser shows the same, at the same time.

## Goals / Non-Goals

**Goals:**
- One pick, made by the server, seen by everybody as the same spin landing on the same entry.
- Filling a wheel quickly: by typing, from the people on the board, from selected sticky notes.
- A spin is one press, also on touch, and works with the keyboard.

**Non-Goals:**
- Weighted entries, sounds, several winners at once, or a list of past picks. They can follow as issues of their own.
- Images or colours chosen per entry: slices take their colours in turn.

## Decisions

### 1. One element with entries and the last spin

`wheel` holds `x`, `y`, `w`, `h`, `locked`, `entries` (a list of `{id, text}`, at most 100, text one line of at most 80 characters), `once` (true or missing), `out` (ids of entries taken out, only with `once`) and `spin` (`{winner, at, turns, offset}`: the picked entry, the server's time of the spin in milliseconds, whole turns from 4 to 6, and where in the winner's slice the pointer stops, from 0.15 to 0.85). Editors change entries and `once` with an ordinary put; `spin` and `out` belong to the server: a put of a wheel that is on the board keeps the stored ones, a new wheel (a copy, a paste) starts without, and one brought back by undo keeps what was sent.

### 2. The server picks

`{type:'wheel', element, op}` with `op` `{op:'spin'}` or `{op:'reset'}`. Editors may send it, guests who may edit too; viewers may not, so that a session is not taken over by people who only watch. For `spin` the server takes the entries that are not out, picks one with `SecureRandom`, writes `spin` and, with `once`, adds the winner to `out`. A spin while the last one still turns (less than 5 s ago), or on a wheel without entries left, changes nothing. `reset` removes `out` and `spin`. Both work on a locked wheel: a lock keeps entries and place, not the drawing of lots. The history records the person.

### 3. Slices and where the wheel stops

The slices are the entries that are not out, plus the winner of the last spin even when it is out, so that it keeps its slice until the next spin; all slices are equal, in the order of the entries, the first starting at the top, clockwise. The pointer sits at the top. The wheel rests turned clockwise by `360 − (i + offset) · 360 / n` degrees, `i` the winner's slice of `n`. Every browser computes this from the same data, so all agree without more messages.

### 4. The spin as it is seen

While `serverNow − at` is below 5 s, the wheel turns from where it rested before by `turns` full turns plus the way to its new rest, easing out (quartic), so it slows down visibly at the end. A browser that comes in during a spin starts from the top. With reduced motion, in exports and in the board picture, the wheel rests at once. When it rests, the line below the wheel names the pick, and screen readers hear it once. Each frame only turns one group of the drawing.

### 5. Filling and the settings

For one selected wheel, the selection bar gets "Wheel settings": a text field with one entry per line (lines keep the ids of entries with the same text, so that a pick and `out` survive editing), "Add people on the board" (the names of everybody present, without doubles), "Each only once", "Spin" and "Start over". When the selection is one wheel and sticky notes, the same settings offer "Add the selected notes". The button in the middle of the wheel spins it with one press, which does not select the wheel; the rest of the wheel selects and moves it as usual.

### 6. Look

A wheel is a round disc with a thin white rim and a soft shadow, the slices in eight light colours in turn with dark text along the radius, cut with an ellipsis; a dark pointer on top; a white button in the middle with a turning arrow. Below the disc, a line in the board's font shows "Tap to spin" before the first spin, nothing while it turns, and the pick afterwards. A new wheel is two and a half notes wide and a little higher than wide.

## Risks / Trade-offs

- A browser whose clock measurement is off by a moment starts the spin a moment early or late; it still stops on the same entry.
- Editing entries during a spin changes the slices under the turning wheel; the winner is kept by id, and where it is gone the line below says nothing.
