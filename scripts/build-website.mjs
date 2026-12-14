#!/usr/bin/env node
// Builds the product website in all languages of the app.
//
// website/index.html is the English page and works as it is. Every text a
// visitor sees carries a key: data-t="<key>" for the content of an element,
// data-t-<attribute>="<key>" for an attribute such as alt or aria-label. The
// other languages are in website/i18n/<code>.json, one text per key. The
// build writes the English page to <out>/ and every other language to
// <out>/<code>/, with links, pictures and scripts pointing back to the shared
// files.
//
// website/i18n/en.json holds the English texts the translations were made
// from. When an English text changes, the build fails until every language
// has been brought up to date and en.json with it (--update-english).
//
//   node scripts/build-website.mjs                  build into _site/
//   node scripts/build-website.mjs --out <dir>      build into <dir>
//   node scripts/build-website.mjs --check          only check the translations
//   node scripts/build-website.mjs --update-english write the current English texts to en.json
//   --base-url <url>   address of the published site, for the links between the languages
//
// No dependencies, so that it runs with a bare Node.js.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'website')
const I18N = join(SOURCE, 'i18n')

/** The languages of the app, in the order of its language menu. English is the source. */
export const LANGUAGES = ['en', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'pt']

function parseArgs(argv) {
  const args = { out: join(ROOT, '_site'), check: false, updateEnglish: false, baseUrl: '' }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--check') args.check = true
    else if (arg === '--update-english') args.updateEnglish = true
    else if (arg === '--out') args.out = resolve(argv[++i])
    else if (arg === '--base-url') args.baseUrl = argv[++i] || ''
    else throw new Error(`Unknown argument: ${arg}`)
  }
  if (args.baseUrl && !args.baseUrl.endsWith('/')) args.baseUrl += '/'
  return args
}

const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const encodeAttribute = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const normalize = (text) => text.replace(/\s+/g, ' ').trim()

/** The tags in a piece of HTML with their attributes, sorted, to see that a translation keeps them. */
const markup = (html) =>
  (html.match(/<\/?[a-z][^>]*>/gi) || []).map((tag) => tag.replace(/\s+/g, ' ')).sort()

/**
 * Finds every translatable text in the page: its key, where it is and its English.
 * Element content is replaced up to the element's closing tag, so a keyed element
 * must not contain an element of its own name.
 */
export function findTexts(html) {
  const texts = []
  const opening = /<([a-z][a-z0-9]*)(\s[^>]*)?>/gi
  let match
  while ((match = opening.exec(html))) {
    const [tag, name, attributes = ''] = match
    const start = match.index
    for (const attribute of attributes.matchAll(/\sdata-t-([a-z-]+)="([^"]+)"/g)) {
      const [, target, key] = attribute
      const value = new RegExp(`\\s${target}="([^"]*)"`).exec(attributes)
      if (!value) throw new Error(`<${name}> has data-t-${target}="${key}" but no ${target}`)
      const from = start + 1 + name.length + value.index + ` ${target}="`.length
      texts.push({ key, kind: 'attribute', from, to: from + value[1].length, english: decode(value[1]) })
    }
    const content = /\sdata-t="([^"]+)"/.exec(attributes)
    if (content) {
      const key = content[1]
      const from = start + tag.length
      const to = html.indexOf(`</${name}>`, from)
      if (to === -1) throw new Error(`<${name} data-t="${key}"> is not closed`)
      if (new RegExp(`<${name}[\\s>]`, 'i').test(html.slice(from, to))) {
        throw new Error(`<${name} data-t="${key}"> contains another <${name}>`)
      }
      texts.push({ key, kind: 'content', from, to, english: normalize(html.slice(from, to)) })
    }
  }
  return texts
}

/** The English text of every key; a key used twice must have the same text. */
export function englishTexts(texts) {
  const english = {}
  for (const { key, english: text } of texts) {
    if (key in english && english[key] !== text) {
      throw new Error(`Key ${key} is used for two different texts`)
    }
    english[key] = text
  }
  return english
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

/** Every problem with the translations, as lines for a person to fix. */
export function checkTranslations(english, snapshot, translations) {
  const problems = []
  const keys = Object.keys(english)
  for (const key of keys) {
    if (!(key in snapshot)) problems.push(`en.json: no English for ${key}; translate it and run --update-english`)
    else if (snapshot[key] !== english[key]) {
      problems.push(`en.json: the English of ${key} changed; update every language and run --update-english`)
    }
  }
  for (const key of Object.keys(snapshot)) {
    if (!(key in english)) problems.push(`en.json: ${key} is no longer on the page; run --update-english`)
  }
  for (const [code, messages] of Object.entries(translations)) {
    for (const key of keys) {
      if (typeof messages[key] !== 'string' || !messages[key].trim()) {
        problems.push(`${code}.json: missing ${key}`)
      } else if (markup(messages[key]).join() !== markup(english[key]).join()) {
        problems.push(`${code}.json: ${key} does not keep the tags of the English text`)
      }
    }
    for (const key of Object.keys(messages)) {
      if (!(key in english)) problems.push(`${code}.json: ${key} is not on the page`)
    }
  }
  return problems
}

const LOCAL = /^(?![a-z][a-z0-9+.-]*:|#|\/|\?)/i

/** Writes one language of the page. */
export function render(html, texts, code, messages, { baseUrl = '' } = {}) {
  let page = html
  for (const text of [...texts].sort((a, b) => b.from - a.from)) {
    if (code === 'en') continue
    const value = messages[text.key]
    const replacement = text.kind === 'attribute' ? encodeAttribute(value) : value
    page = page.slice(0, text.from) + replacement + page.slice(text.to)
  }
  page = page.replace(/\sdata-t(?:-[a-z-]+)?="[^"]*"/g, '')
  page = page.replace(/<html lang="en"/, `<html lang="${code}"`)

  // The current language in the menu.
  page = page.replace(/ aria-current="page"/g, '')
  page = page.replace(new RegExp(`(<a [^>]*hreflang="${code}")`), '$1 aria-current="page"')

  if (code !== 'en') {
    page = page.replace(/ data-root="true"/, '')
    // Every page but the English one lives one folder down.
    page = page.replace(/\s(href|src|poster)="([^"]*)"/g, (all, name, url) =>
      LOCAL.test(url) ? ` ${name}="${url === './' ? '../' : `../${url}`}"` : all,
    )
  }

  if (baseUrl) {
    const address = (lang) => (lang === 'en' ? baseUrl : `${baseUrl}${lang}/`)
    const links = [
      `<link rel="canonical" href="${address(code)}" />`,
      ...LANGUAGES.map((lang) => `<link rel="alternate" hreflang="${lang}" href="${address(lang)}" />`),
      `<link rel="alternate" hreflang="x-default" href="${address('en')}" />`,
    ]
    page = page.replace(/(\n\s*)<link rel="icon"/, (all, indent) => `${indent}${links.join(indent)}${all}`)
  }
  return page
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const html = readFileSync(join(SOURCE, 'index.html'), 'utf8')
  const texts = findTexts(html)
  const english = englishTexts(texts)

  if (args.updateEnglish) {
    writeFileSync(join(I18N, 'en.json'), `${JSON.stringify(english, null, 2)}\n`)
    console.log(`Wrote ${Object.keys(english).length} English texts to website/i18n/en.json`)
    return
  }

  const snapshot = readJson(join(I18N, 'en.json'))
  const translations = Object.fromEntries(
    LANGUAGES.filter((code) => code !== 'en').map((code) => {
      const file = join(I18N, `${code}.json`)
      return [code, existsSync(file) ? readJson(file) : {}]
    }),
  )
  const problems = checkTranslations(english, snapshot, translations)
  if (problems.length) {
    console.error(`The website's translations are not complete:\n  ${problems.join('\n  ')}`)
    process.exit(1)
  }
  if (args.check) {
    console.log(`All ${Object.keys(english).length} texts are translated into ${LANGUAGES.length - 1} languages.`)
    return
  }

  rmSync(args.out, { recursive: true, force: true })
  cpSync(SOURCE, args.out, { recursive: true, filter: (path) => path !== I18N })
  for (const code of LANGUAGES) {
    const folder = code === 'en' ? args.out : join(args.out, code)
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'index.html'), render(html, texts, code, translations[code], args))
  }
  console.log(`Built the website in ${LANGUAGES.length} languages into ${args.out}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main()
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
