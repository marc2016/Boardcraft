# Proposal

Issue: #204

## Why

The product website still describes the first plan: a canvas, sharing and accounts, with a roadmap of five finished steps. Since then Boardcraft got release 0.1.0 and a long list of features (mind maps, timers, the time machine, comments, stacks, note pads, guests by QR code, nested and shared folders, a dark scheme, eight languages, backup and restore and more). A visitor cannot tell from the page what the product does today. Marc asked for the page to show every feature in detail, with many screenshots or small animations.

## What Changes

- The website is rewritten around the features on `main`: eight feature sections (canvas, workshop tools, guests by QR code, working together, boards, look and languages, accounts and administration, running it), each with details and screenshots.
- A new section "In motion" shows four short recordings of the real app: typing a mind map, working together live, tearing notes off a pad onto a stack, and the time machine playing a board back. They play on their own while in view; with reduced motion they keep their controls and wait.
- The roadmap shows the first plan, the release and what came since as done, and the work in review, in progress and planned with its state.
- `npm run screenshots` takes the new pictures and the recordings from the built app with mocked server answers, so they can be retaken with one command; a part of a file name retakes only some of them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-presentation`: the website presents every built feature and labels unbuilt work, recordings respect reduced motion, and the one screenshot command also makes the recordings.

## Impact

- `website/` (HTML, CSS, a few lines of JavaScript, new pictures and four WebM videos of about 300 KB each), `frontend/scripts/screenshots.mjs` and `scenes.mjs`, the README pictures retaken, and a line in the README. No app code changes.
