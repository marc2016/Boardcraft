import { afterEach, describe, expect, it, vi } from 'vitest'

import jsPackage from '@mdi/js/package.json?raw'
import svgPackage from '@mdi/svg/package.json?raw'
import metaFile from '@mdi/svg/meta.json?raw'
import namesFile from '../../../backend/src/main/resources/icons/mdi-names.txt?raw'
// @ts-expect-error The build script is plain JavaScript.
import { iconIndex, mergedNames } from '../../scripts/iconIndex.mjs'

import {
  forgetIcons,
  ICON_SET_VERSION,
  iconPath,
  iconUrl,
  loadIcons,
  pathOfSvg,
} from './icons'

interface MetaIcon {
  name: string
  aliases: string[]
  tags: string[]
  deprecated: boolean
}

const versionOf = (file: string) =>
  (JSON.parse(file) as { version: string }).version
const meta = JSON.parse(metaFile) as MetaIcon[]

afterEach(() => forgetIcons())

describe('the icon set', () => {
  it('is the same version for the app, the board and the files', () => {
    expect(versionOf(jsPackage)).toBe(ICON_SET_VERSION)
    expect(versionOf(svgPackage)).toBe(ICON_SET_VERSION)
  })

  it('is known to the server by every name, including deprecated icons and logos', () => {
    const names = namesFile.split('\n').filter(Boolean)
    const known = new Set(names)
    expect(meta.filter((icon) => !known.has(icon.name))).toEqual([])
    expect(names).toEqual([...names].sort())
  })

  it('offers neither deprecated icons nor logos in the picker', () => {
    const index = iconIndex(meta) as {
      categories: string[]
      icons: [string, string[], number[]][]
    }
    const offered = new Set(index.icons.map(([name]) => name))
    expect(offered.has('lightbulb-outline')).toBe(true)
    expect(offered.has('github')).toBe(false)
    expect(index.categories).not.toContain('Brand / Logo')
    for (const icon of meta.filter((icon) => icon.deprecated)) {
      expect(offered.has(icon.name), icon.name).toBe(false)
    }
  })

  it('never forgets a name the server took before', () => {
    const { names, gone } = mergedNames(
      ['old-icon', 'server'],
      [{ name: 'server' }, { name: 'rocket' }],
    ) as { names: string[]; gone: string[] }
    expect(names).toEqual(['old-icon', 'rocket', 'server'])
    expect(gone).toEqual(['old-icon'])
  })
})

describe('loading icons', () => {
  it('takes the path out of an icon file', () => {
    expect(
      pathOfSvg(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1,2L3,4Z" /></svg>',
      ),
    ).toBe('M1,2L3,4Z')
    expect(pathOfSvg('<svg></svg>')).toBeNull()
  })

  it('fetches each icon once and marks those the app does not have', async () => {
    const fetch = vi.fn((url: string) =>
      Promise.resolve(
        url === iconUrl('server')
          ? new Response('<svg><path d="M0,0Z"/></svg>')
          : new Response('', { status: 404 }),
      ),
    )
    vi.stubGlobal('fetch', fetch)

    await loadIcons(['server', 'server', 'no-such-icon'])
    await loadIcons(['server'])

    expect(iconPath('server')).toBe('M0,0Z')
    expect(iconPath('no-such-icon')).toBe('missing')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('does not fetch a name that cannot be a file', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await loadIcons(['../secret'])
    expect(iconPath('../secret')).toBe('missing')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('tries again after the connection failed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    )
    await loadIcons(['server'])
    expect(iconPath('server')).toBeUndefined()

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('<svg><path d="M1Z"/></svg>'))),
    )
    await loadIcons(['server'])
    expect(iconPath('server')).toBe('M1Z')
  })
})
