// Tests for build-website.mjs: node --test scripts/build-website.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { checkTranslations, englishTexts, findTexts, render } from './build-website.mjs'

const PAGE = `<!doctype html>
<html lang="en" data-glass="on" data-root="true">
  <head>
    <title data-t="meta.title">Hello</title>
    <link rel="icon" href="assets/favicon.svg" />
  </head>
  <body>
    <p data-t="intro">
      Read the <a href="https://example.com/docs">docs</a> and <strong>start</strong>.
    </p>
    <img src="assets/a.png" data-t-alt="picture" alt="A &quot;board&quot;" />
    <a href="#top" data-t-aria-label="top" aria-label="To the top">Top</a>
    <a href="./" hreflang="en" aria-current="page">English</a>
    <a href="de/" hreflang="de">Deutsch</a>
    <script src="site.js"></script>
  </body>
</html>
`

const GERMAN = {
  'meta.title': 'Hallo',
  intro: 'Lies die <a href="https://example.com/docs">Doku</a> und <strong>leg los</strong>.',
  picture: 'Ein „Board“ & mehr',
  top: 'Nach oben',
}

test('finds texts in content and attributes', () => {
  const english = englishTexts(findTexts(PAGE))
  assert.deepEqual(english, {
    'meta.title': 'Hello',
    intro: 'Read the <a href="https://example.com/docs">docs</a> and <strong>start</strong>.',
    picture: 'A "board"',
    top: 'To the top',
  })
})

test('a key used for two texts is an error', () => {
  const html = '<p data-t="same">One</p><p data-t="same">Two</p>'
  assert.throws(() => englishTexts(findTexts(html)), /two different texts/)
})

test('reports missing, changed and broken translations', () => {
  const english = englishTexts(findTexts(PAGE))
  const problems = checkTranslations(
    english,
    { ...english, top: 'Up' },
    { de: { ...GERMAN, intro: 'Lies die Doku.', extra: 'x' }, fr: {} },
  )
  assert.ok(problems.includes('en.json: the English of top changed; update every language and run --update-english'))
  assert.ok(problems.includes('de.json: intro does not keep the tags of the English text'))
  assert.ok(problems.includes('de.json: extra is not on the page'))
  assert.ok(problems.includes('fr.json: missing meta.title'))
  assert.deepEqual(checkTranslations(english, english, { de: GERMAN }), [])
})

test('renders a language one folder down', () => {
  const page = render(PAGE, findTexts(PAGE), 'de', GERMAN, { baseUrl: 'https://example.org/site/' })
  assert.match(page, /<html lang="de" data-glass="on">/)
  assert.match(page, /<title>Hallo<\/title>/)
  assert.match(page, /<p>Lies die <a href="https:\/\/example.com\/docs">Doku<\/a> und <strong>leg los<\/strong>.<\/p>/)
  assert.match(page, /alt="Ein „Board“ &amp; mehr"/)
  assert.match(page, /<img src="..\/assets\/a.png"/)
  assert.match(page, /<a href="#top" aria-label="Nach oben">/)
  assert.match(page, /<a href="..\/" hreflang="en">English<\/a>/)
  assert.match(page, /<a href="..\/de\/" hreflang="de" aria-current="page">Deutsch<\/a>/)
  assert.match(page, /<script src="..\/site.js">/)
  assert.match(page, /<link rel="canonical" href="https:\/\/example.org\/site\/de\/" \/>/)
  assert.match(page, /<link rel="alternate" hreflang="x-default" href="https:\/\/example.org\/site\/" \/>/)
  assert.doesNotMatch(page, /data-t|data-root/)
})

test('renders English at the root and keeps its texts', () => {
  const page = render(PAGE, findTexts(PAGE), 'en', {})
  assert.match(page, /data-root="true"/)
  assert.match(page, /<img src="assets\/a.png" alt="A &quot;board&quot;" \/>/)
  assert.match(page, /<a href="\.\/" hreflang="en" aria-current="page">English<\/a>/)
  assert.doesNotMatch(page, /data-t|rel="canonical"/)
})
