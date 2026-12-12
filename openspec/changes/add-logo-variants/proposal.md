## Why

Issue: #27

Only the coloured mark exists. A dark scheme (#14), dark browser tab bars, print and
coloured backgrounds need a single-colour mark and one that works on dark ground.

## What Changes

- `LogoMark` and `Logo` take `variant`: `colour` (default, as today), `mono` (one solid
  colour, the text colour) and `inverse` (white, upper note at 60 %, name in white).
- SVG files of the three marks in `frontend/public/assets/logo/` with a short guide.
- The favicon switches to a lighter blue when the browser is dark.

## Capabilities

### New Capabilities

### Modified Capabilities

- `app-shell`: logo variants and a favicon that stays visible in dark tab bars.

## Impact

- Frontend only: `Logo.tsx`, `public/favicon.svg`, `public/assets/logo/`. No visible change in the light app.
