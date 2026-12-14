## Context

The website is plain HTML, CSS and a few lines of JavaScript in `website/`, uploaded
to GitHub Pages as it is. It has about 170 texts, many with inline markup such as
`<strong>`, `<em>`, `<code>` and links.

## Decisions

- **Static pages per language, built at deploy time.** Each language gets a full page
  in its own folder, so the page is readable without JavaScript and by search engines.
  The build runs in the Pages workflow; generated pages are not committed.
- **English stays in the HTML.** `index.html` remains the real English page, so it
  can be opened without a build. Texts are marked with `data-t="<key>"` (content) and
  `data-t-<attribute>="<key>"` (attribute). A keyed element must not contain another
  element of its own name; the build checks it.
- **Translations hold HTML.** A translation replaces the element's content and must
  keep the same tags with the same attributes, in any order, so that a link or a
  `<code>` cannot get lost.
- **Changed English fails the check.** `website/i18n/en.json` is the English the
  translations were made from. A key whose English differs, or a new key, fails
  `--check` until every language is updated and `--update-english` is run.
- **Relative addresses.** Pages one folder down get `../` before every local `href`,
  `src` and `poster`, so assets stay shared and the site works under any base path.
- **Language choice.** The menu is a `<details>` element with links, marked with
  `hreflang` and `aria-current`. `site.js` stores a click in `localStorage`; on the
  English page only, a stored choice or else the first supported browser language
  other than English replaces the location, keeping the hash.
- **Longer words.** The glass switch loses its label below 1080 px and the section
  links leave the bar below 960 px; on a laptop screen of little height the hero is a
  little tighter, so the buttons stay on the first screen in every language.
- **The film stays as it is**: German voice, English and German subtitles.

## Risks

- Translations were written for this change and not reviewed by native speakers;
  the terms follow the ones listed at the top of each language file of the app.
