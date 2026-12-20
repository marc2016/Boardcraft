import { hostOf } from './linkAddress'
import type { LinkData } from './model'
import { LINE_HEIGHT, PLAIN_FACE, wrapText, type Face } from './text'

/** The space around the text of a card, in board units. */
export const LINK_PADDING = 12
/** The side of the button that opens the link, in board units at zoom 1. */
export const LINK_OPEN_SIZE = 28
export const SITE_SIZE = 11
export const TITLE_SIZE = 14
const DESCRIPTION_SIZE = 12
export const ICON_SIZE = 14
/** Preview pictures are made for 1.91 : 1, as Open Graph asks. */
const PICTURE_RATIO = 1.91
/** The least room the text keeps below a picture. */
const TEXT_ROOM = 72
const BOLD_FACE: Face = { ...PLAIN_FACE, weight: 600 }

/** Where the parts of a card lie, in board units. */
export interface LinkLayout {
  /** The height of the picture at the top, 0 without one. */
  picture: number
  site: { y: number; text: string }
  title: { y: number; lines: string[] }
  description: { y: number; lines: string[]; size: number }
}

/** The lines that fit, the last one ending in "…" where text was left out. */
export function fitted(
  text: string,
  width: number,
  size: number,
  most: number,
  face: Face = PLAIN_FACE,
): string[] {
  if (most <= 0 || text.trim() === '') {
    return []
  }
  const lines = wrapText(text.replace(/\s+/g, ' ').trim(), width, size, face)
  if (lines.length <= most) {
    return lines
  }
  const kept = lines.slice(0, most)
  let last = kept[most - 1]
  while (
    last.length > 1 &&
    wrapText(`${last}…`, width, size, face).length > 1
  ) {
    last = last.slice(0, -1)
  }
  kept[most - 1] = `${last.trimEnd()}…`
  return kept
}

/**
 * How a card is laid out: the picture across the top where there is one and
 * room for it, then the site with its icon, the title in bold and the
 * description, as many lines of each as fit. A card without a title shows the
 * domain as its title and the address below it.
 */
export function linkLayout(data: LinkData, pictured: boolean): LinkLayout {
  const { w, h } = data
  const picture = pictured
    ? Math.max(0, Math.min(Math.round(w / PICTURE_RATIO), h - TEXT_ROOM))
    : 0
  const inner = Math.max(1, w - 2 * LINK_PADDING)
  const plain = data.title.trim() === ''
  const siteText = data.site.trim() !== '' ? data.site : hostOf(data.url)
  let y = picture + LINK_PADDING
  // A card with nothing read from its page names the domain once, as its title.
  const site = {
    y,
    text: plain && siteText === hostOf(data.url) ? '' : siteText,
  }
  if (site.text !== '') {
    y += SITE_SIZE * LINE_HEIGHT + 4
  }
  const titleLine = TITLE_SIZE * LINE_HEIGHT
  const room = h - LINK_PADDING - y
  const titleText = plain ? hostOf(data.url) : data.title
  // The button that opens the link sits at the top right corner of a card without picture.
  const titleWidth =
    picture === 0 && room < 2 * titleLine ? inner - LINK_OPEN_SIZE : inner
  const titleLines = fitted(
    titleText,
    titleWidth,
    TITLE_SIZE,
    Math.min(2, Math.floor(room / titleLine)),
    BOLD_FACE,
  )
  const title = { y, lines: titleLines }
  y += titleLines.length * titleLine + (titleLines.length > 0 ? 2 : 0)
  const descriptionSize = DESCRIPTION_SIZE
  const descriptionLine = descriptionSize * LINE_HEIGHT
  const descriptionText = plain ? data.url : data.description
  const descriptionLines = fitted(
    descriptionText,
    inner,
    descriptionSize,
    Math.floor((h - LINK_PADDING - y) / descriptionLine),
  )
  return {
    picture,
    site,
    title,
    description: { y, lines: descriptionLines, size: descriptionSize },
  }
}
