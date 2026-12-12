# Design: Animated sticky notes

## Context

See proposal.md for the why. Today:

- `BoardStore` (`store.ts`) holds immutable elements and calls its listeners on every change; `Canvas.tsx` re-renders `store.all()` inside one `<g>` with the pan and zoom transform, and `ElementView` draws each element in absolute board coordinates (a note is two `<rect>`s at `x, y`).
- Changes reach the store from three places: the person's gestures (`set`, inside a step), undo and redo (`replay`), and others (`applyRemote`, `applyRemoteDeletion`). A full load goes through `reset`.
- Others send moves at most every 50 ms (`SEND_EVERY` in `sync.ts`), so a remote drag arrives as a stream of small jumps.
- Lines are drawn from `linePath(element, store.scene)`: their ends depend on where the attached elements are.
- Every element is rendered; nothing is culled by the view yet.
- `index.css` defines `--ease-spring` and the `pop` keyframes, and turns motion off under `prefers-reduced-motion` for buttons. `e2e/motion.spec.ts` already tests button motion and reduced motion.

## Goals / Non-Goals

**Goals:**
- One small motion layer between the store and the drawing, so that the store stays the single truth for state, hit testing, sync and export.
- Entry, exit and lift for sticky notes; gliding for every element when the change is not made by the person's own pointer.
- An exit hook that #44 can use for its own leave animation.

**Non-Goals:**
- Pop-in and lift for shapes, text, strokes and lines. They glide and fade like notes, but appear and disappear at once. This can be widened later with the same layer.
- Animating the person's own pointer moves, resizes and arrow-key nudges.
- Physics (inertia, throwing), sound, or a setting to switch motion off other than the system's reduced-motion wish.

## Decisions

### 1. The store says where a change came from; a motion layer decides what moves

The store gets a second, light notification: `onChange(listener)` with a list of `{ id, before, after }` and one `cause` for the whole list: `gesture`, `history` or `remote`; `before` or `after` is `null` for an added or removed element. `reset` reports `load` and is never animated. What arrives in one message from the server is wrapped in `store.receive(...)` by `sync.ts`, so that it is reported as one change and the 150-element limit counts per message. The store itself keeps no animation state.

A new module `whiteboard/motion.ts` (plain TypeScript, like the store) is created by `Canvas` and listens to it and keeps, per element that is animating, a short-lived track: start geometry, target geometry, start time, kind (`enter`, `exit`, `glide`). It drives one `requestAnimationFrame` loop while any track is running and stops when none is.

*Alternative:* CSS transitions on a `transform` per element. Rejected for gliding because notes are drawn at absolute `x, y`, and because attached lines are computed from the scene: a CSS-only glide would leave arrows pointing at the target while the note is still on its way. CSS stays in use where nothing depends on the geometry (enter, exit, lift, colour).

### 2. Gliding interpolates the geometry that is drawn, not what is stored

For a glide, the motion layer produces a *displayed* element: the stored element with `x, y, w, h` (boxes) or its points offset (strokes, free line ends) interpolated with an ease-out curve over 220 ms. `Canvas` draws displayed elements and builds a displayed scene for `linePath`, so attached lines follow. Hit testing, selection outlines of the person's own selection, sync and `picture.ts` keep reading the store.

A new target while a glide runs starts the next glide from the currently displayed geometry, which keeps a 50 ms stream of remote moves smooth instead of restarting from the stored value. A stroke or line whose number of points changed is not glided; it is shown at once.

Gestures (`cause: gesture`) never start a glide; if one runs for that element, it is dropped and the element is shown where the store has it.

### 3. Enter and exit with CSS keyframes on a wrapper group

`ElementView` wraps a note in a `<g>` that gets `transform-box: fill-box; transform-origin: center`. Entering adds `data-motion="enter"` for one run of a `note-enter` keyframe (scale 0.85 → 1.04 → 1, with `--ease-spring`, 320 ms). Exiting keeps the removed element in the motion layer as a ghost, drawn with `data-motion="exit"`, `data-exit="shrink"` (`note-exit-shrink`: scale to 0.6 and fade, 220 ms, ease-in) and `pointer-events: none`, then drops it after the duration. A ghost carries `data-leaving` instead of `data-element`, so that it is no element for anything that looks for elements.

The exit animation is a named variant: `motion.exitAs(ids, variant)` before the deletion, default `shrink`. #44 adds its own variant (a keyframe chosen with `[data-exit="<variant>"]`, such as crumple) without touching how ghosts are kept.

*Alternative:* a React animation library. Rejected: one more dependency for three keyframes; the project uses CSS and `tw-animate-css` so far.

### 4. Lift is a class during the move gesture

While a `move` gesture in `Canvas` has started, the moved note ids are in a set the canvas passes down; their wrapper gets `data-lifted`, which moves and blurs the shadow rect and sets `rotate(-2deg) scale(1.03)` with a 150 ms transition. On release the attribute goes away and the transition back uses `--ease-spring`, giving the settle. The tilt is around the note's centre, so the stored position is untouched. Others never see a lift: they only receive positions.

### 5. Colour fades with a CSS transition on `fill`

The note's coloured `<rect>` and shape strokes and fills get `transition: fill 200ms, stroke 200ms`. This works for every cause, including the person's own colour change, because it does not delay anything.

### 6. Reduced motion and big boards

- One media query in `index.css` sets the board's animations and transitions to none, and `motion.ts` reads `matchMedia('(prefers-reduced-motion: reduce)')` (kept live with a change listener) and, when it matches, starts no tracks: entries and glides are skipped, exits drop the ghost at once.
- Culling: the motion layer only starts a track if the element's bounds (before or after) intersect the visible board rectangle (`store` already knows the view). Others jump.
- One change with more than 150 affected elements starts no tracks at all.

Both checks live in `motion.ts`, so they are unit-testable with a fake clock.

## Risks / Trade-offs

- [Displayed and stored geometry differ for up to 220 ms] → A person may press on a note that is still gliding and hit it where it will be. Accepted: 220 ms is short, and hit testing on the truth avoids selecting the wrong element afterwards.
- [Re-rendering every frame while something glides] → Only gliding elements and the lines attached to them get new objects; `ElementView` is memoised on element identity, so the rest of the board does not re-render. The 150-element cap and culling bound the worst case.
- [Ghosts of deleted elements linger] → Each ghost has a timeout fallback, and a `reset` drops all ghosts.
- [Remote stream with a long gap looks like separate glides] → Acceptable; it still never jumps backwards.
- [Tests that check positions right after a remote change] → End-to-end tests that assert positions after a remote move wait for the glide or run with reduced motion; existing tests in `collaboration.spec.ts` are reviewed for this.

## Migration Plan

Frontend-only and stateless; ships with the next release. Rollback is reverting the change.
