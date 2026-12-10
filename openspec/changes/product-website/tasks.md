# Tasks

Recorded after the fact: everything below was built and published before this change was written.

## 1. Website

- [x] 1.1 Create `website/index.html`, `styles.css` and `site.js` in the Boardcraft look, with the status line, the labelled design preview, the section on what runs today, the roadmap and the run instructions; verified in Chromium at 1440 px and 390 px without horizontal overflow and without console errors
- [x] 1.2 Bundle the typeface, its licence, the icon paths and the favicon with the site; verified in the browser that every request goes to the site's own origin
- [x] 1.3 Add the glass switch and the handling of reduced transparency; verified that the switch works with the keyboard and that it is off and disabled under reduced transparency

## 2. Publishing

- [x] 2.1 Add `.github/workflows/pages.yml`, which publishes `website/` on pushes to `main` that change it; verified by the first run on `main`, which finished successfully
- [x] 2.2 Describe the website, how to look at it locally and the required Pages setting in the README

## 3. README and screenshots

- [x] 3.1 Add `frontend/scripts/screenshots.mjs` and the npm script `screenshots`; verified by running it, which wrote the five pictures for the README and the two for the website
- [x] 3.2 Rewrite the top of the README with logo, claim, links, screenshots, what works today, the roadmap and a quick start; verified by rendering the Markdown locally and checking that every picture loads
- [x] 3.3 Describe the screenshot command in the README
