## Context

`routeEnds` in `frontend/src/whiteboard/geometry.ts` turns the two stored ends of a
line into the points and sides its route runs between. A docked end (`side` set) is
always placed at the middle of its side, whatever lies behind it.

## Goals / Non-Goals

**Goals:** a docked arrow does not cross its own element after something is moved;
the docked side comes back when the elements are moved back.

**Non-Goals:** routing around other elements on the board; changing which side is
stored when an end is docked.

## Decisions

- **Decided while drawing, not stored.** The side shown is worked out from the
  current places of the elements each time the line is drawn. Storing a new side
  would turn a move into a change of the line, would need a step in the history and
  in the sync, and would lose the side the person chose. Drawing it is cheap and
  every client draws the same.
- **When a side counts as turned away.** In the element's own frame (so turned
  elements work), the other end's aim lies behind the side when it is past the line
  through that side towards the inside. A straight line from the middle of a side to
  such a point always enters the element. Elbow routes leave by a stub and go around,
  curves leave along the side's normal: both only cross or loop around the element
  when the aim lies past its opposite side as well, so they switch only then.
- **Which side is shown instead.** `facingSide`, the side a line from the centre
  towards the other end leaves through, which loose ends and elbow ends already use.
- **Both ends at once.** Each end decides with the other end's aim as stored (its
  docking point or its element's centre), then the aims are worked out again from the
  shown sides for the route. One pass is enough: both ends then face each other.

## Risks / Trade-offs

- A deleted element frees the end where it is drawn, so the freed end keeps the
  shown side's place, not the stored side's. That is where the person saw it.
