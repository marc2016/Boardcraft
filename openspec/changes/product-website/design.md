# Design

## Context

See proposal.md for the motivation. This document records the decisions behind what was built.

## Goals / Non-Goals

**Goals:**

- A page that can be published from the repository as it is, without a build.
- The same look as the app, so the website already shows what Boardcraft feels like.
- Nothing on the page that the product does not deliver yet, unless it is labelled.

**Non-Goals:**

- No blog, documentation site or changelog.
- No analytics, no cookies, no contact form.
- No shared stylesheet between app and website.

## Decisions

### Plain files, no generator

`website/` holds `index.html`, `styles.css`, `site.js` and `assets/`. The page is one document; a static-site generator would add a build step and a dependency for no benefit. The icons are inlined as SVG paths from Material Design Icons, the typeface is the Latin subset of Inter as one `woff2` file with its licence next to it. All paths are relative, because the site is served from a sub-path (`/Boardcraft/`).

*Alternative*: building the page with the frontend's toolchain to share its tokens. Rejected: the website would then break whenever the app's build changes, and it has to stay publishable on its own.

### The look is repeated, not shared

`styles.css` repeats the tokens of `frontend/src/index.css` (colours, radius, shadow, grid, glass surface, spring easing). The glass look is switched with the same `data-glass` attribute on the root element. The switch on the page keeps the choice in memory only; nothing is stored in the visitor's browser. Under `prefers-reduced-transparency: reduce` the surfaces are opaque and the switch is disabled.

### Honest content

- The hero shows a board built from HTML and CSS, captioned "Design preview. The board itself is not built yet".
- The section "What you can run right now" shows two screenshots of the real app.
- The roadmap lists the five steps with a "Done" or "Planned" badge.
- The word "open source" is not used, because the repository has no licence.

### Publishing with GitHub Pages from a workflow

`.github/workflows/pages.yml` uploads `website/` as the Pages artifact and deploys it. It runs on pushes to `main` that touch `website/**` or the workflow itself, and on manual dispatch. The repository's Pages source has to be "GitHub Actions".

*Alternative*: serving from a `gh-pages` branch or from `/docs`. Rejected: a second branch to keep in step, or a folder name that says "documentation" for something that is not.

### Screenshots from a script

`frontend/scripts/screenshots.mjs` serves the built app with Vite's preview server, opens it in Chromium through Playwright, answers `/api/info` with what a build from source reports (`0.0.0-dev`), and writes five pictures to `docs/screenshots/` and two to `website/assets/`. Reduced motion is emulated so that nothing is caught mid-animation. `npm run screenshots` builds first.

### README

The top of the README is laid out with a small amount of HTML that GitHub renders (centred logo, claim, links, hero screenshot). Below it: what works today, the glass look on and off, the app on a phone, the roadmap as a table and a quick start. The technical sections are unchanged in content.

## Risks / Trade-offs

- [The website's tokens drift from the app's] → they are few; the README section on the website says where they live.
- [The roadmap exists in the README, on the website and in the proposals] → a change that finishes a roadmap step updates the first two as part of its tasks.
- [Pictures go stale] → one command retakes them.
- [The Pages source is not set to "GitHub Actions"] → the workflow fails visibly; its header comment names the setting.

## Open Questions

- Which licence the repository gets, and with it whether the website may call Boardcraft open source.
