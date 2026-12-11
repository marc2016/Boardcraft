# Proposal

## Why

Boardcraft had no public face: the repository's README was a technical note, and there was nothing to send to someone who wants to know what the product is and how far it has come. The owner asked for a product website on GitHub Pages and for a README with screenshots.

This change records that work after the fact. It was built on request without a proposal; the artifacts here describe what exists so that later changes have a specification to modify.

## What Changes

- Add a **product website** in `website/`, published to GitHub Pages at `https://marc2016.github.io/Boardcraft/`. It is plain HTML, CSS and a few lines of JavaScript without a build step.
- The website uses **Boardcraft's own look**: the drafting-board backdrop, floating surfaces, the glass look with a switch at the top of the page, and the button motion. It follows the system's wish for reduced transparency and reduced motion.
- The website is **honest about the stage of the project**: a status line says "early development", the board shown in the hero is labelled as a design preview, the pictures of the app are real screenshots, and the roadmap marks each step as done or planned.
- The website ships its typeface and icons itself and makes **no request to any other service**.
- A workflow publishes `website/` to GitHub Pages on every push to the default branch that changes it.
- **Rewrite the top of the README**: logo, claim, CI state, links to the website, a screenshot of the app, what works today, the glass look on and off, the app on a phone, the roadmap and a quick start. The technical sections stay below.
- Add a **screenshot script** (`npm run screenshots` in `frontend/`) that retakes the pictures for the README and for the website from the built app, so they are not made by hand.

### Assumptions (decided by the author, not confirmed by the owner)

- The website and the README are in English, like the app.
- The website does not call Boardcraft "open source", because the repository has no licence.
- The instructions build Boardcraft from the source; the published images are covered by the README.

### Open points

- **Licence**: the repository has none. Until it has, neither the website nor the README can say under which terms Boardcraft may be used.
- **Language**: whether the website should also exist in German.

## Capabilities

### New Capabilities

- `product-presentation`: how Boardcraft presents itself to people who do not run it yet: the public website and the repository's README, and how truthful and current they are kept.

### Modified Capabilities

None.

## Impact

- **New folder** `website/` (`index.html`, `styles.css`, `site.js`, `assets/`) and `docs/screenshots/`.
- **New workflow** `.github/workflows/pages.yml`. It needs the repository setting Settings → Pages → Source to be "GitHub Actions".
- **Frontend**: `frontend/scripts/screenshots.mjs` and the npm script `screenshots`. The app itself does not change.
- **README.md**: new top part; a section on the website and one on the screenshots.
- **Maintenance**: the website repeats the design tokens of the app in its own stylesheet and describes the roadmap in its own words. Both have to be updated by hand when the app's look or the roadmap changes; the pictures are updated by the script.
