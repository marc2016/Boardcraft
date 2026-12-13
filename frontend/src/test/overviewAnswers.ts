import type { Board, BoardPage, Folder, FolderList } from '../lib/api'

/**
 * How Boardcraft's server answers the overview a page at a time, worked out
 * from all boards and folders of a person. For the fake servers of the unit
 * and the e2e tests, which keep the whole list.
 */

/** How many boards "Recent" shows at most. */
const RECENT_LIMIT = 12

/** The answer to `GET /api/boards?view=…` from all boards of the person. */
export function answerBoardPage(
  boards: Board[],
  search: URLSearchParams,
): BoardPage {
  const view = search.get('view')
  const folder = search.get('folder')
  const needle = (search.get('query') ?? '').trim().toLowerCase()
  const offset = Number(search.get('offset') ?? 0)
  const limit = Math.min(200, Number(search.get('limit') ?? 48))
  let found: Board[]
  if (view === 'all' && needle !== '') {
    found = [...boards]
  } else if (view === 'all') {
    found = boards.filter((board) => board.folderId === null)
  } else if (view === 'folder') {
    found = boards.filter((board) => board.folderId === folder)
  } else if (view === 'shared') {
    found = boards.filter((board) => board.role !== 'owner')
  } else {
    found = boards
      .filter((board) => board.lastOpenedByMeAt)
      .sort((a, b) => b.lastOpenedByMeAt!.localeCompare(a.lastOpenedByMeAt!))
  }
  if (needle !== '') {
    found = found.filter((board) => board.name.toLowerCase().includes(needle))
  }
  if (view === 'recent') {
    found = found.slice(0, RECENT_LIMIT)
  }
  return { boards: found.slice(offset, offset + limit), total: found.length }
}

/** The answer to `GET /api/folders` from all boards and folders of the person. */
export function answerFolders(boards: Board[], folders: Folder[]): FolderList {
  return {
    folders: folders.map((folder) => ({
      ...folder,
      boards: boards.filter((board) => board.folderId === folder.id).length,
    })),
    boards: boards.length,
  }
}
