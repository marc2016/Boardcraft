## 1. Scheme

- [x] 1.1 Dark tokens on `:root[data-scheme='dark']`, `--field` and `--success` tokens, `.paper` restoring light tokens
- [x] 1.2 `appearance.ts`: scheme choice light/dark/system, stored per device, applied before first paint, system changes followed
- [x] 1.3 Appearance context and provider expose the scheme

## 2. Interface

- [x] 2.1 Settings → Appearance: "Colour scheme" radio group
- [x] 2.2 Board canvas, board tiles and template tiles use `.paper`

## 3. Tests

- [x] 3.1 e2e: choosing dark, reload, board stays light; Match the system follows the system
- [x] 3.2 Contrast suite runs every page in the dark scheme
