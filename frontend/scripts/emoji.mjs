/**
 * Turns Twemoji (`@iconify-json/twemoji`, CC-BY 4.0) and the emoji data of
 * `emojibase-data` (MIT) into the files the board uses:
 *
 * - `public/assets/emoji/twemoji-<version>/index.json`: what the emoji picker
 *   searches, in English;
 * - `public/assets/emoji/twemoji-<version>/names.json`: the names, keywords
 *   and group names in the other languages of the app, in the order of
 *   `index.json`;
 * - `public/assets/emoji/twemoji-<version>/<key>.svg`: every emoji the set
 *   draws, toned variants included, named by `emojiKey`;
 * - `public/assets/emoji/twemoji-<version>/LICENSE`: the licence and credit;
 * - `../backend/src/main/resources/emoji/emoji.txt`: every emoji the server
 *   accepts. Emoji are only ever added to it, so that one placed once stays
 *   valid after an update of the set; those that are gone are printed.
 *
 * Runs with `npm run icons`, before `vite` in `npm run dev` and `npm run
 * build`. The folder under `public/assets/emoji/` is not checked in; the list
 * is, because the server is built on its own.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  bodyOf,
  emojiIndex,
  emojiKey,
  emojiNames,
  mergedEmoji,
  NAME_LANGUAGES,
  svgFile,
} from './emojiIndex.mjs'

const frontend = join(dirname(fileURLToPath(import.meta.url)), '..')
const modules = join(frontend, 'node_modules')
const read = (...path) =>
  JSON.parse(readFileSync(join(modules, ...path), 'utf8'))

const { version } = read('@iconify-json', 'twemoji', 'package.json')
const twemoji = read('@iconify-json', 'twemoji', 'icons.json')
const chars = read('@iconify-json', 'twemoji', 'chars.json')
const data = read('emojibase-data', 'en', 'data.json')
const messages = read('emojibase-data', 'en', 'messages.json')
const shortcodes = [
  read('emojibase-data', 'en', 'shortcodes', 'github.json'),
  read('emojibase-data', 'en', 'shortcodes', 'cldr.json'),
]

const { index, drawable, groupOrders } = emojiIndex(
  data,
  messages,
  shortcodes,
  twemoji,
  chars,
)

const root = join(frontend, 'public', 'assets', 'emoji')
const target = join(root, `twemoji-${version}`)
const stamp = join(target, 'index.json')

// names.json came later than the rest; a folder without it is written anew.
if (!existsSync(stamp) || !existsSync(join(target, 'names.json'))) {
  rmSync(root, { recursive: true, force: true })
  mkdirSync(target, { recursive: true })
  for (const emoji of drawable) {
    const key = emojiKey(emoji)
    writeFileSync(
      join(target, `${key}.svg`),
      svgFile(bodyOf(twemoji, chars, emoji), key),
    )
  }
  writeFileSync(
    join(target, 'LICENSE'),
    `Emoji graphics: Twemoji, (c) Twitter, Inc. and other contributors,
https://github.com/jdecked/twemoji, licensed under CC-BY 4.0:
https://creativecommons.org/licenses/by/4.0/
Taken from @iconify-json/twemoji ${version}. Each file holds the graphic of one
emoji; ids inside were renamed so that several emoji can share one picture.

Emoji names, keywords and shortcodes: emojibase-data, MIT licence,
https://github.com/milesj/emojibase
`,
  )
  const names = Object.fromEntries(
    NAME_LANGUAGES.map((language) => [
      language,
      emojiNames(
        index,
        groupOrders,
        read('emojibase-data', language, 'data.json'),
        read('emojibase-data', language, 'messages.json'),
      ),
    ]),
  )
  writeFileSync(join(target, 'names.json'), JSON.stringify(names))
  writeFileSync(stamp, JSON.stringify(index))
  console.log(
    `emoji: wrote ${drawable.length} emoji (${index.emoji.length} offered) of Twemoji ${version}`,
  )
}

const listFile = join(
  frontend,
  '..',
  'backend',
  'src',
  'main',
  'resources',
  'emoji',
  'emoji.txt',
)
const before = existsSync(listFile)
  ? readFileSync(listFile, 'utf8').split('\n').filter(Boolean)
  : []
const { all, gone } = mergedEmoji(before, drawable)
const text = `${all.join('\n')}\n`
if (!existsSync(listFile) || readFileSync(listFile, 'utf8') !== text) {
  mkdirSync(dirname(listFile), { recursive: true })
  writeFileSync(listFile, text)
  console.log(`emoji: updated ${listFile}`)
}
if (gone.length > 0) {
  console.warn(
    `emoji: ${gone.length} emoji are no longer drawn by Twemoji ${version}; boards show a placeholder for them: ${gone.join(' ')}`,
  )
}
