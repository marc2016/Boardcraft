# Docked arrows switch sides instead of crossing their element

Issue: #302

## Why

An arrow docked at a side keeps that side wherever its elements are moved. Once the
other end lies behind that side, for example when a note docked at its top is moved
below the other end, the arrow runs back through its own element. That hides the
element's text and makes the board hard to read.

## What Changes

- A docked end is drawn at the side that faces the other end while its own side
  turns away from it so that the line would cross the element.
- The end stays docked at its side: the board stores nothing new, and the end goes
  back to its side as soon as that side faces the other end again.
- A straight line switches as soon as the other end lies behind the side. Elbow and
  curved lines first run out of the side and turn, so they switch only once the other
  end lies behind the whole element.

## Capabilities

### Modified Capabilities

- `whiteboard-canvas`: the requirement "Arrows bind to elements" says when a docked
  end is shown at another side.

## Impact

- `frontend/src/whiteboard/geometry.ts`: `routeEnds` picks the side shown for each
  docked end before it routes the line.
- No change to the stored data, the server or the translations.
