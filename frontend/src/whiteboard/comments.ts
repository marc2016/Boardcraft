/**
 * Comments: short texts of people on elements of a board. They are kept by
 * the server apart from the elements, like reactions, and are not part of the
 * history of the board: a comment is written and deleted, not undone.
 */

import type { BoardElement } from './model'

/** The longest comment, in characters, as the server allows it. */
export const COMMENT_LENGTH = 2000

/** One comment, as the server has it. */
export interface BoardComment {
  id: string
  element: string
  accountId: string
  name: string
  text: string
  /** When it was written, in milliseconds since 1970. */
  at: number
}

/** Whether an element takes comments: every element but lines and pen strokes. */
export function canComment(element: BoardElement | undefined): boolean {
  return (
    element !== undefined && element.type !== 'line' && element.type !== 'pen'
  )
}

/** What the server's refusals of comments mean, in words. */
export const COMMENT_REFUSALS: Record<string, string> = {
  too_many_comments: 'This element holds as many comments as it can.',
  forbidden: 'Only its writer and the owner of the board can delete a comment.',
}
