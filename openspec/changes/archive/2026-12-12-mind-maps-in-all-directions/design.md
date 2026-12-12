# Design

## Context

A topic stores `side: 'left' | 'right'`, but only main topics use it: `forestOf` hands the side of a main topic down to its whole branch. `layoutOf` in `mindmap.ts` places the centre's children per side and then recurses with x beside the parent and y stacked by the heights of the sub-branches. `sideForNewMain` picks the side with fewer topics for Tab and Enter on the centre. `anchor`, `branchPath` and `topicControls` in `mindmapControls.ts` only know a right and a left edge. `topicTowards` maps the arrow keys with "towards the centre" being the key opposite the side. `dropBranch` in `mindmapActions.ts` picks left or right by comparing the drop point with the middle of the centre. The server (`ElementCheck.java`) accepts only `left` and `right`.

See proposal.md for why, and `specs/mind-maps/spec.md` for the behaviour.

## Goals / Non-Goals

**Goals:**

- One layout routine for all four directions, so that right and left keep exactly today's positions and up and down are its mirror along the other axis.
- Existing maps look and behave exactly as before.

**Non-Goals:**

- A branch further out turning to another direction than its main topic.
- Per-map layout modes (all downwards, org chart, …).
- Moving a branch to another direction with the keyboard.

## Decisions

### 1. Extend the side, keep its name

`TopicSide` becomes `'left' | 'right' | 'up' | 'down'`; the stored field stays `side`. No migration: every stored topic already holds a valid value. Code that reads the side keeps falling back to `'right'` for anything it does not know, which is also what an older browser does with `up` and `down` until it reloads.

*Alternative:* a new field `direction`. Rejected: two fields that mean the same would have to be kept in step, and the server already checks `side` against a set.

### 2. Layout along a main axis and a cross axis

A small helper describes a direction by its axis (`horizontal` for right and left, `vertical` for up and down) and its sign (+1 for right and down, −1 for left and up). `layoutOf` becomes axis-agnostic: the *extent* of a topic along the cross axis is its height on a horizontal branch and its width on a vertical one; sub-branches are stacked along the cross axis with today's gaps; a child is placed one gap beyond its parent along the main axis, before it when the sign is −1. For right and left the computation is the one of today, so existing positions do not move (a unit test pins today's positions of a mixed map).

Vertical gaps along the main axis use their own constants (`MAIN_GAP_V`, `GAP_V`, a little smaller than the horizontal ones since topics are wider than tall); the cross gaps between side-by-side branches reuse `MAIN_GAP_Y` and `GAP_Y`. The exact values are tuned by eye in the e2e screenshots.

*Alternative:* lay vertical branches out as small horizontal maps hanging above/below the centre (children left and right of their topic). Rejected: the spec asks that a branch grows in its direction, and that alternative is what the right and left sides already give.

### 3. Vertical branches clear the sides, the sides do not move

Right and left are laid out first, as today. Then the stack of branches below the centre is centred on the centre's middle x and starts one main gap below the centre's bottom; if its x-span overlaps a topic already placed on the right or left whose bottom lies lower, the start moves down below the lowest such topic plus a main gap. One pass is enough, since moving down does not change the x-span. Above is the mirror image.

*Alternative:* push the right and left stacks apart to make room. Rejected: adding a branch below would move every topic on the sides, which is restless and changes existing maps.

### 4. Who chooses the direction

Tab and Enter on the centre keep `sideForNewMain`, which now counts only the right and left. Up and down are only ever chosen by the editor: Alt+arrow on the centre, a touch button, or a drop. That keeps the typing flow of today and never puts a branch where the editor did not ask for one.

### 5. Alt+arrow keys

`keys.ts` returns early on `altKey` today, so Alt+arrow is unused on the board. The topic handler runs before that return for Alt+arrow with the centre selected and an editor's rights, and calls `addChild(store, centre, direction)`, which gets an optional direction. With anything else selected Alt+arrow does nothing, as now.

On Windows and Linux Alt+Left/Right is the browser's back and forward; the handler calls `preventDefault()` on keydown, which stops that in Chrome, Edge and Firefox. On a Mac Option+arrow has no browser meaning.

*Alternatives:* Ctrl+arrow (taken by macOS for switching desktops, never reaches the page), Shift+arrow (reads as "extend the selection"), Shift+Tab (moves the focus backwards).

### 6. Arrow keys, lines and buttons by direction

- `topicTowards`: the key opposite to the branch's direction goes to the parent, the key of the direction to the first visible child, the two cross keys to the previous (left/up) and next (right/down) sibling. From the centre every arrow key goes to the first main topic in its direction.
- `anchor`: on a vertical branch an outgoing line leaves the middle of the top or bottom edge and an incoming one meets the middle of the edge facing the parent. A topic further out than the main topics stands on its underline; on a vertical branch the line meets the middle of the underline from below and leaves from the middle of the top edge above, or the other way round on a branch below.
- `branchPath`: on a vertical branch the cubic curve bends along y (control points at the middle y) instead of along x.
- Fold button: one offset beyond the outgoing anchor in the branch's direction.
- Touch buttons: the child button beyond the outgoing edge; the sibling button after the topic along the cross axis (below it on the sides, right of it above and below the centre). A selected centre gets four child buttons, one per side; a `TopicControl` of kind `child` gains an optional `side`.

### 7. Dropping a dragged branch

The direction of a drop relative to the centre is decided by how far the point lies outside the centre's box along each axis: `outX = |dx| − w/2`, `outY = |dy| − h/2`; vertical when `outY > outX`, otherwise horizontal, then the sign of the larger one. Measuring outside the box instead of by angle keeps a drop just below the right end of a wide centre on the right. The same rule decides the side when a branch is dropped onto the centre. Reordering among siblings uses the cross axis: y on the sides, x above and below.

### 8. Server

`TOPIC_SIDES` gains `up` and `down`. Frontend and backend ship in one release.

## Risks / Trade-offs

- [Wide vertical branches make a map very wide] → they only exist when the editor chooses them; the gaps are tuned to keep them compact.
- [Alt+Left/Right navigates back in a browser that ignores `preventDefault`] → checked by hand in Chrome, Firefox and Edge; e2e asserts the page is still there after the key.
- [A browser on the old version draws up/down branches on the right, overlapping] → lasts until it reloads; the server does not refuse the values, so nothing is lost.
- [Overlap between up/down branches and very tall side branches] → decision 3, covered by a layout unit test that checks no two topic boxes of a map overlap.

## Migration Plan

None for data. Deploy backend and frontend together, as usual. Rollback: an older version shows up/down topics as on the right; the stored values stay valid for the next deploy.
