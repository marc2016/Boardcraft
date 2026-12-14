## Context

A person's view is passed on as its middle and size in board units (`x`, `y`, `w`, `h`). A
follower fitted that size into the own window, so a smaller window meant a smaller zoom, down to
the minimum of 10 %.

## Decisions

- **Same zoom, same middle** (Marc's choice over "fill the screen" and "fit everything"). The
  zoom is sent along as `zoom`, since the size alone does not tell it without the other window.
- **Optional field.** The server passes `zoom` on only when it is a finite number above 0 and at
  most 1000, and drops it otherwise; the view itself still goes through. A view without it, from
  an older app, is fitted as before, so mixed versions keep working.
- The view sent at the end of a breakout keeps its four numbers; it is not followed.
