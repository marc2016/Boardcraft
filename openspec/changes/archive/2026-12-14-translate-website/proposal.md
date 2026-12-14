# Translate the website into the eight languages of the app

Issue: #298

## Why

The app speaks English, German, French, Spanish, Italian, Dutch, Polish and
Portuguese, but the product website on GitHub Pages is only in English. Visitors who
would use the app in their own language meet a page they may not read well.

## What Changes

- The website is published in all eight languages: English at the root, every other
  language in its own folder (`de/`, `fr/`, …), each a complete static page.
- `website/index.html` stays the English page and works as it is; every visible text,
  `alt`, `aria-label` and meta description on it carries a key. The translations live
  in `website/i18n/<code>.json`.
- A script without dependencies, `scripts/build-website.mjs`, writes all languages and
  checks that every language has every text, keeps the markup of the English text, and
  was updated when the English changed. CI runs the check; the Pages workflow runs the
  build.
- A language menu in the header switches languages without JavaScript. A first-time
  visitor of the English page is sent to the browser's language; a choice in the menu
  is remembered.
- The pages link each other with `hreflang`, and the Latin Extended part of the Inter
  typeface ships with the site, for Polish letters.

## Capabilities

### Modified Capabilities

- `product-presentation`: a new requirement that the website is in the languages of
  the app.

## Impact

- `website/`: keys on `index.html`, the language menu, `i18n/`, a second font file,
  styles for the menu and for longer texts, and the language redirect in `site.js`.
- `scripts/build-website.mjs` and its test, `.github/workflows/pages.yml`,
  `.github/workflows/ci.yml`.
- README and AGENTS.md describe how to add a text to the website.
