# Slider for how strong the glass look is

Issue: #383

## Why

The glass look can only be on or off. Marc would like to choose how much of the board
shows through: a little for calm reading, more for a light, airy look.

## What Changes

- Under the glass look switch in the appearance settings, a slider "Strength" sets how
  strong the glass look is, from nearly opaque to clearly see-through, in steps of 10 %.
- The middle position (50 %) is today's look and the default, so nobody sees a change
  until they move the slider.
- Stronger glass is more translucent and blurs what lies beneath a little more, so that
  text stays readable; the denser surfaces that open over the page (dialogs) stay as
  they are.
- The slider takes effect at once while it moves, is kept in the browser like the
  switch, and is greyed out while the glass look is off or the system asks for reduced
  transparency.
- **BREAKING** for the spec only: the requirement "Appearance setting with two states"
  becomes a switch plus a strength.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `appearance`: the glass look gets a strength besides on and off.

## Impact

- `frontend/src/appearance/` (choice, storage, applying it), `index.css` (glass tokens
  computed from the strength), the appearance settings section, the eight message files.
- No server change, nothing stored on the server.
