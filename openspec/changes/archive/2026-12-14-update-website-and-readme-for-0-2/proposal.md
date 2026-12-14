# Bring the website and README up to date for 0.2.0

Issue: #260

## Why

Release 0.2.0 brought guest links (#13), uploads of own videos (#120), a chat on every
board (#241), several owners per board (#263), highlights that others jump to (#242),
bringing people to one's view (#272), breakout rooms (#270) and a toolbar that can be
placed anywhere (#266). The roadmap already names most of them as done, but the
features on the website and in the README do not describe them yet. At the same time
both advertise the import from Miro, which the app hides for now (#282, #283), because
connecting Miro does not work yet.

## What Changes

- The website's features describe guest links, uploaded videos, the chat, highlights,
  bringing people to one's view, breakout rooms, several owners and the freely placed
  toolbar, and no longer the import from Miro.
- The guests section becomes "Guests without an account", with a new screenshot of the
  guest links of a board and its guests, taken by the screenshots command.
- The README's "What works today" says the same, shows the new picture, and its
  operator section on the Miro import says that the import is hidden in the app for now.
- The rule that the website shows only what is built gets a scenario for features
  that the app hides.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-presentation`: a feature that the app hides is not presented as a feature.

## Impact

- `website/index.html`, `README.md`, `frontend/scripts/screenshots.mjs`,
  `website/assets/app-guest-links.png`. No change to the app.
