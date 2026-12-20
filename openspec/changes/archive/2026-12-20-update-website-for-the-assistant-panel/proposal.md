# Bring the website and README up to date with the assistant panel

Issue: #377

## Why

Since the website was last brought up to date for 0.2.0 (#260), a lot was merged: the
assistant panel on the board (#143) and its extensions (#338 to #348, #356 to #362,
#329), dot pools (#314), mood meters (#323), anonymous areas (#322), formatted text in
shapes (#296), guests who react to sticky notes (#308) and join a guest link with their
account (#307), side panels that move and resize (#357), text that shrinks to fit a
full sticky note (#336), the right mouse button that moves the board (#306), blocked
disposable email addresses (#318) and an administration in sections (#319). The website
and the README describe none of them, and the website still says that guests cannot
react. Its roadmap still names the assistant panel as planned.

## What Changes

- A new area on the website, "The assistant on the board", describes the panel: a key
  per board or for the server, what it builds and changes, pictures and spoken
  requests, answers that point to elements, summaries, conclusions and the results
  document as a PDF, tidying up, questions with options, other boards after a tap, and
  how it keeps to the person's rights and privacy. It gets a new screenshot of the
  panel next to a voting board.
- The workshop area describes dot pools, mood meters and anonymous areas and gets a new
  screenshot of a board with them.
- The canvas, guests, working-together and administration areas name the smaller
  additions, and the guests area no longer says that guests cannot react.
- The area about the MCP server says that it is for assistants outside Boardcraft.
- The roadmap names what came after 0.2.0 as built and keeps only open work as planned.
- The README's "What works today" and gallery say the same.
- The rule that the website shows every built feature gets a scenario for features that
  need a key or a setting first.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-presentation`: a feature that works only once it is set up says what it
  needs.

## Impact

- `website/index.html`, `website/i18n/*.json`, `README.md`,
  `frontend/scripts/screenshots.mjs`, `frontend/scripts/scenes.mjs`, two new pictures
  in `website/assets/`. No change to the app.
