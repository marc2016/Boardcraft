# Proposal

Issue: #109

## Why

With the device or browser in dark mode, an open board is shown dark, turns light at once when a sticky note is selected and dark again when it is deselected. Boardcraft has no dark scheme of its own (that is #14). It declares `color-scheme: light`, which does not stop a browser from darkening the page by force (Chrome's auto dark mode, Samsung Internet's dark mode). That darkening is a heuristic applied while painting, so the page ends up in a mix of both schemes that changes with what is painted, such as the selection bar.

## What Changes

- The web app declares `color-scheme: only light`, in its meta tag and on the root element, the standard way to opt out of forced darkening. Every page then looks the same in every scheme, until #14 brings a real dark scheme.
- An end-to-end test opens a board in Chromium with forced dark mode and checks that the floating bars and the selection bar stay light, before and after a note is selected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `appearance`: the light colour scheme also holds when the browser darkens pages by force.

## Impact

- `frontend/index.html`, `frontend/src/index.css`
- `frontend/e2e/appearance.spec.ts`
