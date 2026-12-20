# Show the new features in the recordings and the product film

Issue: #379

## Why

The short recordings on the website and the German product film stop at version 0.2.0.
The tools merged since then, which the website now describes (#377), are not seen at
work anywhere: the assistant panel on the board, dot pools, mood meters, anonymous
areas and breakout rooms. The film also still offers the Miro import, which the app
hides for now (#282).

## What Changes

- Five new recordings, made by `npm run screenshots` like the others: the assistant
  writes actions onto a retro, dot voting from a pool, a mood meter, an anonymous area
  that hides pointers, and breakout rooms with a timer. The mock server of the command
  learns mood meters, breakouts, hidden pointers and answers of the assistant.
- The website shows the five recordings first in "In motion", with captions and
  descriptions in all eight languages.
- The product film gets scenes for the five features, drops the Miro import, and is
  spoken, mixed and subtitled again (4:20 instead of 3:17); the website's film, its
  subtitles and its description follow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-presentation`: the recordings and the film show the main features of the
  current build.

## Impact

- `frontend/scripts/screenshots.mjs`, `frontend/scripts/scenes.mjs`
- `website/index.html`, `website/i18n/*.json`, `website/assets/` (five new WebM
  recordings, the film and its subtitles)
