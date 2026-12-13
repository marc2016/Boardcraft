import type { Folder } from '@/lib/api'

/** The folder and the folders it lies in, from the top level down to it. */
export function pathTo(folders: readonly Folder[], id: string): Folder[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]))
  const path: Folder[] = []
  let current = byId.get(id)
  while (current !== undefined && !path.includes(current)) {
    path.unshift(current)
    current = current.parentId === null ? undefined : byId.get(current.parentId)
  }
  return path
}

/** The folders that lie directly in a folder, or at the top level for null. */
export function foldersIn(
  folders: readonly Folder[],
  parentId: string | null,
): Folder[] {
  return folders.filter((folder) => (folder.parentId ?? null) === parentId)
}

/** The folder and every folder inside it, at any depth. */
export function withInside(
  folders: readonly Folder[],
  id: string,
): Set<string> {
  const ids = new Set([id])
  let grown = true
  while (grown) {
    grown = false
    for (const folder of folders) {
      if (
        folder.parentId !== null &&
        ids.has(folder.parentId) &&
        !ids.has(folder.id)
      ) {
        ids.add(folder.id)
        grown = true
      }
    }
  }
  return ids
}

/** The name of a folder with the folders it lies in, such as "Clients / Acme". */
export function pathName(folders: readonly Folder[], id: string): string {
  return pathTo(folders, id)
    .map((folder) => folder.name)
    .join(' / ')
}

/**
 * Whether the person may put boards and folders into the folder, or at the top
 * level for null: their own folders, and folders shared with them as an editor.
 */
export function organises(
  folder: Pick<Folder, 'owner' | 'role'> | null | undefined,
): boolean {
  return !folder?.owner || folder.role === 'editor'
}
