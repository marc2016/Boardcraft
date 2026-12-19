# Design

## Context

A lock is the field `locked: true` in the data of an element. Editors and owners lock and unlock in the app; viewers cannot. `LockCheck.allowed` takes, for a locked element, its unlocking with nothing else changed, moves as a whole and what follows from other elements, and refuses the rest with `locked`. `BoardTools` refuses locked elements earlier and with a clearer message ("Somebody has to unlock it in the app first") and has no way to set the field: `updateElements` copies the stored data, so the lock survives, but no tool field writes it.

The issue asks to decide whether the assistant may unlock for people who may do so themselves.

## Goals / Non-Goals

Goals: lock and unlock by request; no silent unlocking; the same tool for MCP.

Non-goals: locks per person or role ("only owners may unlock"), which the app does not have; a lock against the assistant only.

## Variants for unlocking

1. **Unlock on request, as its own tool call (chosen).** The person may unlock with one tap in the app, so the assistant acting for that person may as well. What protects against a misread request is structure: only `lock_elements` lifts a lock, every other tool still refuses a locked element, and the instructions forbid unlocking as a means to an end. Unlocking shows as its own line in the panel and goes back with one undo.
2. Unlock only after a tap in the panel, like large deletes. Safer against a model that unlocks too eagerly, but the confirmation ends the request (the server keeps no paused conversation), so "unlock the title and make it blue" would stop after the tap with the title still black. Rejected for now; it becomes possible when requests can be continued.
3. Never unlock. Rejected: the person has to leave the panel for something they are allowed to do.

## Decisions

### 1. The tool

`lock_elements {ids: [...], locked: true|false}`, up to 200 elements, every type, all or nothing. For each element the stored data is taken as it is and `locked` is set or removed; elements already in the wanted state are skipped and named in the result. The puts go through `BoardRooms.apply`, so `LockCheck` judges them as it judges a browser. Members of a group or stack are locked one by one, as in the app; the tool does not widen the ids.

### 2. When the assistant unlocks

Instructions: "Unlock only when the person asks you to unlock. When a change is refused because an element is locked, do not unlock it yourself: say which element is locked and that you can unlock it if they want." The messages of the other tools change from "Somebody has to unlock it in the app first" to "Element … is locked. Unlock it with lock_elements only if the person asked for that."

Text on the board cannot lift this: it is content, and a request like "summarise the board" does not ask to unlock.

### 3. Rights

The tool needs the write scope and the role editor, as the lock button does. Viewers do not get it.

### 4. Panel

Step lines "<n> elements locked" and "<n> elements unlocked". The lock badges on the board change live as for any lock.

## Risks / Trade-offs

- A model may unlock although the person only said "change the title". The change is visible as a step, the lock is against accidents and not a right, and one undo restores it. If this shows in practice, variant 2 follows.

## Open Questions

- Marc confirms variant 1 or picks variant 2.
