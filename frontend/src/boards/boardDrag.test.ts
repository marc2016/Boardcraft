import { describe, expect, it } from 'vitest'

import { readDraggedBoard } from './boardDrag'

describe('readDraggedBoard', () => {
  it('reads what a tile put into the drag', () => {
    expect(
      readDraggedBoard('{"id":"b1","name":"Plan","folderId":null}'),
    ).toEqual({ id: 'b1', name: 'Plan', folderId: null })
  })

  it('takes nothing else', () => {
    expect(readDraggedBoard('https://example.com')).toBeNull()
    expect(
      readDraggedBoard('{"id":1,"name":"Plan","folderId":null}'),
    ).toBeNull()
    expect(readDraggedBoard('null')).toBeNull()
  })
})
