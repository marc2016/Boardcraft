import { describe, expect, it } from 'vitest'

import { foldersIn, pathName, pathTo, withInside } from './folders'

const folders = [
  { id: 'c', name: 'Clients', parentId: null },
  { id: 'a', name: 'Acme', parentId: 'c' },
  { id: 'o', name: 'Offers', parentId: 'a' },
  { id: 'p', name: 'Private', parentId: null },
]

describe('folders inside folders', () => {
  it('finds the path from the top level', () => {
    expect(pathTo(folders, 'o').map((folder) => folder.id)).toEqual([
      'c',
      'a',
      'o',
    ])
    expect(pathName(folders, 'o')).toBe('Clients / Acme / Offers')
    expect(pathTo(folders, 'gone')).toEqual([])
  })

  it('lists what lies in a folder', () => {
    expect(foldersIn(folders, null).map((folder) => folder.id)).toEqual([
      'c',
      'p',
    ])
    expect(foldersIn(folders, 'c').map((folder) => folder.id)).toEqual(['a'])
  })

  it('finds every folder inside one', () => {
    expect([...withInside(folders, 'c')].sort()).toEqual(['a', 'c', 'o'])
    expect([...withInside(folders, 'p')]).toEqual(['p'])
  })
})
