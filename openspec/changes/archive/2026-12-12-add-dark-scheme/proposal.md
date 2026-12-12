# Add a dark colour scheme

Issue: #14

## Why

Boardcraft is light only. People who work in a dark room or prefer dark screens get a bright page around their boards. Issue #14 asks for a dark scheme.

## What Changes

- New setting "Colour scheme" in Settings → Appearance with three choices: Light (default), Dark and Match the system.
- The dark scheme darkens the shell, the islands and bars on a board, dialogs, menus and forms. The board itself stays light paper, as do board thumbnails and template tiles, so that colours drawn on a board look the same for everybody.
- The choice is kept per browser like the glass look, applied before the first paint, and never sent to the server.
- A browser that darkens pages by force still leaves the app alone: the page declares `color-scheme: only light` or `dark only` to match the shown scheme.

## Capabilities

### New Capabilities

### Modified Capabilities

- `appearance`: the light-only requirement becomes a choice of colour scheme, with light as the default.

## Impact

Frontend only: `index.css` tokens, `appearance.ts`, the appearance context and provider, `AppearanceSection`, `.paper` on the board, board tiles and template tiles. No server or migration change.
