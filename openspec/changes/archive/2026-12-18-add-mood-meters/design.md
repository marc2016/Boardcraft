# Design

## Context

Dot pools (#314) brought anonymous voting: a hidden pointer (`BoardSync.hidePointer`), anonymous elements left out of the shared selection, and history steps without a person. To-do lists change one entry at a time through a `todo` message that the server applies to the stored list, so that a move of the list never takes back somebody's tick. A mood meter needs both: many people change their own slider at the same time, and an anonymous one must not tell who moved which.

## Goals / Non-Goals

**Goals:**
- One slider per person and meter, that only that person moves, also anonymously.
- Answering is one press or drag, also on touch, and can be done with the keyboard.
- Anonymous means nothing on the screen or in the time machine tells whose slider is whose.

**Non-Goals:**
- Hiding the results until a reveal, several scales on one meter, own labels for the ends, or a history of the average. Those can follow as their own issues.
- Hiding the sender from somebody who reads the raw socket messages at the moment of a change.

## Decisions

### 1. One element with its sliders inside

`mood` holds `x`, `y`, `w`, `h`, `named` (true or missing), `locked` and `votes`: a list of `{key, value, name?}`, `value` a whole number from 0 (left) to 100 (right), `name` only on a named meter. Sliders as elements of their own were considered, but then every person would have to find "their" element, selection and copy would treat them as things, and nothing would stop two sliders of one person. Inside the meter, the server changes the list one slider at a time, like the entries of a to-do list.

### 2. Whose slider is whose

The server keeps a random secret in `instance_settings` (`mood_secret`, made on first use). Each connection gets in `init` a `voter` value: HMAC-SHA-256 of the secret and the person (account or guest). The key of that person's slider on a meter is the first 32 hex digits of SHA-256 of `voter + ":" + meter id`. The browser computes the same key to find its own slider; nobody else knows another person's `voter`, so a key tells nothing about the person, and keys on two meters cannot be linked. The server computes the key itself for every change, so nobody can move another person's slider.

### 3. Messages

`{type:'mood', element, op}` with `op` one of `{op:'set', value}`, `{op:'unset'}` (take one's own slider back) and `{op:'clear'}` (take all back). Editors may send it, guests who may edit too. `set` and `unset` work on a locked meter; `clear` does not. A put of a meter that is on the board keeps the stored votes; a new meter (a copy, a paste) starts with none; one brought back by undo keeps the votes sent. The browser shows its own change at once and treats the meter as pending until the echo.

### 4. Look and hit areas

A meter is a light tray with rounded corners: a strip on top (a sixth of the height, at least 14) with grip dots and a person or mask mark, and below it a rounded track with a gradient from red over yellow to green between a sad and a happy face. Sliders are round knobs on the track; knobs closer than their width go to rows above and below the track in turn. Named knobs show initials. The person's own knob has a blue ring; before they answer, it is shown dashed in the middle. A dark tick with "Ø" marks the average. A new meter is two and a half notes wide and 0.85 of a note high. A press on the strip moves the meter; a press on the rest sets one's own slider where the press is, a drag moves it, letting go sends it. The press does not select the meter.

### 5. Anonymity

Pressing on an anonymous meter's scale hides the pointer like a pull from an anonymous pool (until 1.5 s after letting go). The store leaves anonymous meters out of the shared selection. The socket records a `mood` change of an anonymous meter with no account and no guest name.

## Risks / Trade-offs

- Others see the slider at the moment it is let go, while the pointer stays hidden for 1.5 s; with only two people on the board, who answered is still clear. Acceptable, as for dots.
- A meter copied to another board, or imported from a file, keeps keys that belong to nobody there; they show as sliders nobody can move until "Take all back".
