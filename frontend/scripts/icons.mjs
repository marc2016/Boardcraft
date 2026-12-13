/**
 * Turns the Material Design Icons of `@mdi/svg` into the files the board uses:
 *
 * - `public/assets/icons/mdi-<version>/index.json`: what the icon picker
 *   searches, without deprecated icons and brand logos;
 * - `public/assets/icons/mdi-<version>/<name>.svg`: every icon, also the
 *   deprecated ones and the logos, so that every name the server takes can be
 *   drawn;
 * - `public/assets/icons/mdi-<version>/LICENSE`: the licence of the icons;
 * - `../backend/src/main/resources/icons/mdi-names.txt`: every name the server
 *   accepts. Names are only ever added to it, so that an icon placed once stays
 *   valid after an update of the set; the names that are gone from the set are
 *   printed.
 *
 * Runs before `vite` in `npm run dev` and `npm run build`. The folder under
 * `public/assets/icons/` is not checked in; the list of names is, because the
 * server is built on its own.
 */

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { iconIndex, mergedNames } from './iconIndex.mjs'

const frontend = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(frontend, 'node_modules', '@mdi', 'svg')
const { version } = JSON.parse(
  readFileSync(join(source, 'package.json'), 'utf8'),
)
const meta = JSON.parse(readFileSync(join(source, 'meta.json'), 'utf8'))

const root = join(frontend, 'public', 'assets', 'icons')
const target = join(root, `mdi-${version}`)
const stamp = join(target, 'index.json')

if (!existsSync(stamp)) {
  rmSync(root, { recursive: true, force: true })
  mkdirSync(target, { recursive: true })
  cpSync(join(source, 'svg'), target, { recursive: true })
  cpSync(join(source, 'LICENSE'), join(target, 'LICENSE'))
  console.log(`icons: wrote ${meta.length} icons of @mdi/svg ${version}`)
}
// The index is written every time, so that new words of iconWords.mjs arrive
// without a new version of the set.
const index = JSON.stringify(iconIndex(meta))
if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== index) {
  writeFileSync(stamp, index)
}

const namesFile = join(
  frontend,
  '..',
  'backend',
  'src',
  'main',
  'resources',
  'icons',
  'mdi-names.txt',
)
const before = existsSync(namesFile)
  ? readFileSync(namesFile, 'utf8').split('\n').filter(Boolean)
  : []
const { names, gone } = mergedNames(before, meta)
const text = `${names.join('\n')}\n`
if (!existsSync(namesFile) || readFileSync(namesFile, 'utf8') !== text) {
  mkdirSync(dirname(namesFile), { recursive: true })
  writeFileSync(namesFile, text)
  console.log(`icons: updated ${namesFile}`)
}
if (gone.length > 0) {
  console.warn(
    `icons: ${gone.length} names are no longer in @mdi/svg ${version}; boards show a placeholder for them: ${gone.join(', ')}`,
  )
}
