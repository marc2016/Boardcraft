# Design

## Context

`connectedCopy(store, source, side, null)` already places an empty copy beside its source with a docked arrow; the docking markers call it. `newLine` makes a line in `store.lineStyle`. `facingSide(element, toward, scene)` picks the side of an element that faces a point. `store.selection` keeps the order in which elements were selected (click, Shift+click, Space with the keyboard focus).

## Decisions

- **Order of the selection decides the direction.** Arrows go from the first selected element to the second, the second to the third, and so on: a chain, the common case for a flow. Locked elements take part, because connecting does not change them.
- **Sides that face each other:** the start docks at `facingSide(from, centre of to)`, the end at `facingSide(to, centre of from)`. Both ends carry `element` and `side`, so the arrow follows the elements like one drawn by hand.
- **No duplicates are checked.** Connecting twice draws a second arrow, as drawing by hand would; undo takes it away.
- **Afterwards the arrows are selected,** so that their style can be changed right away in the bar, and the step is one `store.run`.
- **Alt+Shift+arrow key** for the connected copy: Alt+arrow alone already adds a main topic on a mind-map centre, and plain arrows move the selection. Shift together with Alt keeps both apart. It does nothing for a selection that is not exactly one attachable, unlocked element, and nothing for viewers.

## Risks

- Alt+Shift+arrow keys are used by some screen readers in browse mode; on the board (an `application`) they reach the page.
