/**
 * What `emoji.mjs` makes of `emojibase-data` and `@iconify-json/twemoji`, kept
 * apart so that the unit tests can check it against the installed packages.
 */

/** The languages of the app besides English, whose emoji names `names.json` holds. */
export const NAME_LANGUAGES = ['de', 'fr', 'es', 'it', 'nl', 'pl', 'pt']

/** The group of emoji that only build others: skin-tone swatches, hair. */
const COMPONENT_GROUP = 2

/**
 * The name of an emoji's file: its code points in lower-case hex, at least
 * four digits each, joined by `-`, without the variation selector U+FE0F. The
 * web app derives the same name from the stored string (`emoji.ts`).
 */
export function emojiKey(emoji) {
  return [...emoji]
    .map((char) => char.codePointAt(0).toString(16).padStart(4, '0'))
    .filter((hex) => hex !== 'fe0f')
    .join('-')
}

/** The SVG body Twemoji has for an emoji, or undefined. */
export function bodyOf(twemoji, chars, emoji) {
  let name = chars[emojiKey(emoji)]
  for (let depth = 0; name !== undefined && depth < 4; depth++) {
    const icon = twemoji.icons[name]
    if (icon !== undefined) {
      return icon.body
    }
    name = twemoji.aliases?.[name]?.parent
  }
  return undefined
}

/**
 * The body made safe to stand next to others in one picture: its ids, and
 * the references to them, get the emoji's key in front.
 */
export function prefixedBody(body, key) {
  return body
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="e${key}-${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#e${key}-${id})`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#e${key}-${id}"`)
}

/** A standalone SVG file of one emoji. */
export function svgFile(body, key) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 36 36">${prefixedBody(body, key)}</svg>`
}

/** The tone of a variant, 1 to 5, when it has one tone throughout. */
function singleTone(skin) {
  if (typeof skin.tone === 'number') {
    return skin.tone
  }
  return Array.isArray(skin.tone) && skin.tone.every((t) => t === skin.tone[0])
    ? skin.tone[0]
    : undefined
}

function shortcodesOf(hexcode, ...lists) {
  const codes = []
  for (const list of lists) {
    const value = list[hexcode]
    for (const code of Array.isArray(value) ? value : value ? [value] : []) {
      if (!codes.includes(code)) {
        codes.push(code)
      }
    }
  }
  return codes
}

/**
 * The search index of the picker and every emoji that can be drawn.
 *
 * `index.groups` holds the group names, `index.emoji` per offered emoji
 * `[emoji, label, keywords, shortcodes, group, tones?]`, in the order of
 * Unicode, where `tones` holds the five toned forms (the base for a tone the
 * set does not draw). `drawable` lists every emoji and toned variant the set
 * draws, components left out.
 */
export function emojiIndex(data, messages, shortcodes, twemoji, chars) {
  const drawable = []
  const groups = []
  const groupAt = new Map()
  const emoji = []
  const can = (value) => bodyOf(twemoji, chars, value) !== undefined
  for (const entry of [...data].sort((a, b) => a.order - b.order)) {
    if (
      entry.group === undefined ||
      entry.group === COMPONENT_GROUP ||
      !can(entry.emoji)
    ) {
      continue
    }
    drawable.push(entry.emoji)
    for (const skin of entry.skins ?? []) {
      if (can(skin.emoji)) {
        drawable.push(skin.emoji)
      }
    }
    if (!groupAt.has(entry.group)) {
      const message = messages.groups.find((g) => g.order === entry.group)
      groupAt.set(entry.group, groups.length)
      groups.push(capitalised(message?.message ?? 'Other'))
    }
    const row = [
      entry.emoji,
      entry.label,
      entry.tags ?? [],
      shortcodesOf(entry.hexcode, ...shortcodes),
      groupAt.get(entry.group),
    ]
    if (entry.skins !== undefined) {
      const tones = [1, 2, 3, 4, 5].map((tone) => {
        const skin = entry.skins.find(
          (s) => singleTone(s) === tone && can(s.emoji),
        )
        return skin?.emoji ?? entry.emoji
      })
      if (tones.some((value) => value !== entry.emoji)) {
        row.push(tones)
      }
    }
    emoji.push(row)
  }
  return {
    index: { groups, emoji },
    drawable,
    groupOrders: [...groupAt.keys()],
  }
}

/**
 * The names of the offered emoji in another language: the group names, and
 * per emoji of `index` its name and keywords, in the order of `index`. An
 * emoji the language does not name gets an empty name.
 */
export function emojiNames(index, groupOrders, data, messages) {
  const byEmoji = new Map(data.map((entry) => [entry.emoji, entry]))
  return {
    groups: groupOrders.map((order, at) => {
      const message = messages.groups.find((g) => g.order === order)
      return message === undefined
        ? index.groups[at]
        : capitalised(message.message)
    }),
    emoji: index.emoji.map(([value]) => {
      const entry = byEmoji.get(value)
      return [entry?.label ?? '', entry?.tags ?? []]
    }),
  }
}

function capitalised(text) {
  return text
    .split(' ')
    .map((word) =>
      word === '&' ? word : word[0].toUpperCase() + word.slice(1),
    )
    .join(' ')
}

/** Every emoji the server takes: those it took before and those drawable now, sorted. */
export function mergedEmoji(before, drawable) {
  const current = new Set(drawable)
  const gone = before.filter((value) => !current.has(value))
  const all = [...new Set([...before, ...current])].sort()
  return { all, gone }
}
