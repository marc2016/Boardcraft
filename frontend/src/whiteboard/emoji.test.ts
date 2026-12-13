import { afterEach, describe, expect, it } from 'vitest'

import twemojiPackage from '@iconify-json/twemoji/package.json?raw'
import twemojiIcons from '@iconify-json/twemoji/icons.json?raw'
import twemojiChars from '@iconify-json/twemoji/chars.json?raw'
import emojiData from 'emojibase-data/en/data.json?raw'
import emojiMessages from 'emojibase-data/en/messages.json?raw'
import germanData from 'emojibase-data/de/data.json?raw'
import germanMessages from 'emojibase-data/de/messages.json?raw'
import github from 'emojibase-data/en/shortcodes/github.json?raw'
import cldr from 'emojibase-data/en/shortcodes/cldr.json?raw'
import emojiFile from '../../../backend/src/main/resources/emoji/emoji.txt?raw'
import {
  emojiIndex,
  emojiKey as scriptKey,
  emojiNames,
  mergedEmoji,
  prefixedBody,
  // @ts-expect-error The build script is plain JavaScript.
} from '../../scripts/emojiIndex.mjs'
import { server } from '@/test/server'

import {
  bodyOfSvg,
  EMOJI_BASE,
  EMOJI_SET_VERSION,
  emojiBody,
  emojiKey,
  forgetEmoji,
  loadEmoji,
} from './emoji'
import {
  emojiIndexFrom,
  emojiLabel,
  groupName,
  searchEmoji,
  toned,
  withNames,
  type EmojiIndexFile,
} from './emojiSearch'
import { readEmojiChoice, withRecentEmoji } from './emojiChoice'
import { isReaction, reactionFor } from './model'

const built = () =>
  emojiIndex(
    JSON.parse(emojiData),
    JSON.parse(emojiMessages),
    [JSON.parse(github), JSON.parse(cldr)],
    JSON.parse(twemojiIcons),
    JSON.parse(twemojiChars),
  ) as { index: EmojiIndexFile; drawable: string[]; groupOrders: number[] }

describe('the emoji set', () => {
  it('is the version the board looks for', () => {
    expect((JSON.parse(twemojiPackage) as { version: string }).version).toBe(
      EMOJI_SET_VERSION,
    )
  })

  it('is known to the server with every emoji the set draws', () => {
    const lines = emojiFile.split('\n').filter(Boolean)
    const known = new Set(lines)
    const { drawable } = built()
    expect(drawable.filter((emoji) => !known.has(emoji))).toEqual([])
    expect(lines).toEqual([...lines].sort())
  })

  it('offers flags, toned forms and no components', () => {
    const { index, drawable } = built()
    const offered = new Set(index.emoji.map(([emoji]) => emoji))
    expect(offered.has('🇩🇪')).toBe(true)
    expect(offered.has('🎉')).toBe(true)
    expect(offered.has('🏽')).toBe(false)
    expect(offered.size).toBeGreaterThan(1800)
    const wave = index.emoji.find(([emoji]) => emoji === '👋')!
    expect(wave[5]).toEqual(['👋🏻', '👋🏼', '👋🏽', '👋🏾', '👋🏿'])
    expect(drawable).toContain('👋🏾')
    expect(index.groups).toContain('Smileys & Emotion')
  })

  it('keeps emoji the server took before', () => {
    expect(mergedEmoji(['🫥', '🎉'], ['🎉', '👍'])).toEqual({
      all: ['👍', '🎉', '🫥'].sort(),
      gone: ['🫥'],
    })
  })

  it('renames the ids of a drawing so that two emoji can share a picture', () => {
    expect(
      prefixedBody(
        '<clipPath id="a"><path d="M0 0"/></clipPath><g clip-path="url(#a)"><use href="#a"/></g>',
        '1f1e9',
      ),
    ).toBe(
      '<clipPath id="e1f1e9-a"><path d="M0 0"/></clipPath><g clip-path="url(#e1f1e9-a)"><use href="#e1f1e9-a"/></g>',
    )
  })
})

describe('emoji keys', () => {
  it('name a file by the code points without the variation selector', () => {
    expect(emojiKey('❤️')).toBe('2764')
    expect(emojiKey('#️⃣')).toBe('0023-20e3')
    expect(emojiKey('👋🏾')).toBe('1f44b-1f3fe')
    expect(emojiKey('🇩🇪')).toBe('1f1e9-1f1ea')
    for (const emoji of ['❤️', '#️⃣', '👩‍💻', '🏳️‍🌈']) {
      expect(emojiKey(emoji)).toBe(scriptKey(emoji))
    }
  })
})

describe('loading emoji', () => {
  afterEach(() => forgetEmoji())

  it('keeps the inside of a fetched file and marks a missing one', async () => {
    server.on(
      'GET',
      `${EMOJI_BASE}1f389.svg`,
      () => new Response('<svg viewBox="0 0 36 36"><path d="M1 1"/></svg>'),
    )
    await loadEmoji(['🎉', '🫠'])
    expect(emojiBody('🎉')).toBe('<path d="M1 1"/>')
    expect(emojiBody('🫠')).toBe('missing')
  })

  it('does not look up what is not an emoji', async () => {
    await loadEmoji(['<script>', 'ab'])
    expect(emojiBody('<script>')).toBe('missing')
    expect(emojiBody('ab')).toBe('missing')
  })

  it('reads the inside of an SVG file', () => {
    expect(bodyOfSvg('<svg a="b"><g/></svg>\n')).toBe('<g/>')
    expect(bodyOfSvg('nothing')).toBeNull()
  })
})

describe('emoji names in other languages', () => {
  it('names every offered emoji and group in German, in the order of the index', () => {
    const { index, groupOrders } = built()
    const names = emojiNames(
      index,
      groupOrders,
      JSON.parse(germanData),
      JSON.parse(germanMessages),
    ) as { groups: string[]; emoji: [string, string[]][] }
    expect(names.emoji).toHaveLength(index.emoji.length)
    expect(names.emoji.filter(([name]) => name === '')).toEqual([])
    expect(names.groups).toContain('Flaggen')
    const rocket = index.emoji.findIndex(([emoji]) => emoji === '🚀')
    expect(names.emoji[rocket][0]).toBe('Rakete')
  })
})

describe('searching emoji', () => {
  const index = emojiIndexFrom({
    groups: ['Smileys & Emotion', 'People & Body'],
    emoji: [
      ['🥳', 'partying face', ['celebration', 'party'], ['partying_face'], 0],
      ['😀', 'grinning face', ['happy'], ['grinning'], 0],
      [
        '👍',
        'thumbs up',
        ['yes', '+1'],
        ['+1', 'thumbsup'],
        1,
        ['👍🏻', '👍🏼', '👍🏽', '👍🏾', '👍🏿'],
      ],
      ['🎉', 'party popper', ['party', 'tada'], ['tada'], 0],
    ],
  })
  const found = (query: string) =>
    searchEmoji(index, query).map((entry) => entry.emoji)

  it('puts emoji found by name before those found by keyword', () => {
    expect(found('party')).toEqual(['🥳', '🎉'])
    expect(found('celebration')).toEqual(['🥳'])
  })

  it('finds emoji by shortcode, the exact one first', () => {
    expect(found(':+1')).toEqual(['👍'])
    expect(found(':tad')).toEqual(['🎉'])
    expect(found('thumbsup')).toEqual(['👍'])
  })

  const named = withNames(index, {
    de: {
      groups: ['Smileys & Emotionen', 'Menschen & Körper'],
      emoji: [
        ['feiernder Smiley', ['Feier', 'Party']],
        ['grinsendes Gesicht', ['fröhlich']],
        ['Daumen hoch', ['gut', 'ja']],
        ['Konfettibombe', ['Feier', 'Party']],
      ],
    },
    fr: {
      groups: ['Smileys et émotions', 'Personnes et corps'],
      emoji: [
        ['visage festif', ['fête']],
        ['visage souriant', ['content']],
        ['pouce vers le haut', ['oui']],
        ['cotillons', ['fête']],
      ],
    },
  })
  const foundIn = (query: string) =>
    searchEmoji(named, query).map((entry) => entry.emoji)

  it('finds emoji by names and keywords of every language', () => {
    expect(foundIn('daumen')).toEqual(['👍'])
    expect(foundIn('pouce')).toEqual(['👍'])
    expect(foundIn('feier')).toEqual(['🥳', '🎉'])
    expect(foundIn('party')).toEqual(['🥳', '🎉'])
    expect(foundIn('grinning')).toEqual(['😀'])
  })

  it('ignores accents and case', () => {
    expect(foundIn('FROHLICH')).toEqual(['😀'])
    expect(foundIn('fete')).toEqual(['🥳', '🎉'])
    expect(foundIn('fête')).toEqual(['🥳', '🎉'])
  })

  it('names emoji and groups in a language, English where it has none', () => {
    expect(emojiLabel(named.byEmoji.get('👍')!, 'de')).toBe('Daumen hoch')
    expect(emojiLabel(named.byEmoji.get('👍')!, 'it')).toBe('thumbs up')
    expect(groupName(named, 1, 'fr')).toBe('Personnes et corps')
    expect(groupName(index, 1, 'fr')).toBe('People & Body')
  })

  it('puts on a skin tone only where the emoji has one', () => {
    expect(toned(index.byEmoji.get('👍')!, 4)).toBe('👍🏾')
    expect(toned(index.byEmoji.get('🎉')!, 4)).toBe('🎉')
    expect(toned(index.byEmoji.get('👍')!, 0)).toBe('👍')
  })
})

describe('what the picker remembers', () => {
  it('starts on the emoji tab without a tone', () => {
    expect(readEmojiChoice()).toEqual({ tab: 'emoji', tone: 0, recent: [] })
  })

  it('drops what is broken', () => {
    localStorage.setItem(
      'boardcraft.board.emoji',
      JSON.stringify({ tab: 'x', tone: 9, recent: ['🎉', 'abc', 3] }),
    )
    expect(readEmojiChoice()).toEqual({
      tab: 'emoji',
      tone: 0,
      recent: ['🎉'],
    })
  })

  it('puts the emoji used last first', () => {
    expect(withRecentEmoji(['🎉', '👍'], '👍')).toEqual(['👍', '🎉'])
  })
})

describe('reactions with any emoji', () => {
  it('give a quick reaction by its name and any other as the emoji', () => {
    expect(reactionFor('👍')).toBe('thumbs-up')
    expect(reactionFor('❤')).toBe('heart')
    expect(reactionFor('❤️')).toBe('heart')
    expect(reactionFor('🚀')).toBe('🚀')
    expect(isReaction('🚀')).toBe(true)
    expect(isReaction('party')).toBe(true)
    expect(isReaction('rocket')).toBe(false)
  })
})
