/**
 * What is on a board. Every element is a plain object that is never changed in
 * place: a change makes a new object, so that drawing, undo and the comparison
 * with what the server sent can rely on identity.
 */

import { currentMessages, translated } from '../i18n'

import { contrast, overWhite, rgbOf, standingOut, type Rgb } from './contrast'
import type {
  ShapeTextSize,
  TextAlign,
  TextFont,
  TextVerticalAlign,
} from './textFormat'

export const NOTE_COLORS = {
  yellow: '#fde68a',
  orange: '#fed7aa',
  pink: '#fbcfe8',
  purple: '#ddd6fe',
  blue: '#bfdbfe',
  green: '#bbf7d0',
} as const
export type NoteColor = keyof typeof NOTE_COLORS

/** Colours for lines, strokes and text. */
export const INK_COLORS = {
  ink: { stroke: '#111827' },
  grey: { stroke: '#6b7280' },
  red: { stroke: '#dc2626' },
  orange: { stroke: '#ea580c' },
  green: { stroke: '#16a34a' },
  blue: { stroke: '#2563eb' },
  purple: { stroke: '#7c3aed' },
} as const
export type InkColor = keyof typeof INK_COLORS

/**
 * The colours of a shape, in the order of the palette: a background and an
 * outline that is darker, or for black the same. The seven ink colours keep
 * their outline, so that a blue shape and a blue line are the same blue.
 */
export const SHAPE_COLORS = {
  white: { stroke: '#9ca3af', fill: '#ffffff' },
  grey: { stroke: INK_COLORS.grey.stroke, fill: '#9ca3af' },
  ink: { stroke: INK_COLORS.ink.stroke, fill: '#111827' },
  red: { stroke: INK_COLORS.red.stroke, fill: '#f87171' },
  orange: { stroke: INK_COLORS.orange.stroke, fill: '#fb923c' },
  yellow: { stroke: '#ca8a04', fill: '#facc15' },
  brown: { stroke: '#7c4a24', fill: '#b8875f' },
  lime: { stroke: '#65a30d', fill: '#a3e635' },
  green: { stroke: INK_COLORS.green.stroke, fill: '#4ade80' },
  teal: { stroke: '#0d9488', fill: '#2dd4bf' },
  cyan: { stroke: '#0891b2', fill: '#67e8f9' },
  blue: { stroke: INK_COLORS.blue.stroke, fill: '#60a5fa' },
  purple: { stroke: INK_COLORS.purple.stroke, fill: '#a78bfa' },
  magenta: { stroke: '#c026d3', fill: '#e879f9' },
  pink: { stroke: '#db2777', fill: '#f472b6' },
} as const
export type ShapeColor = keyof typeof SHAPE_COLORS

/**
 * The colour an icon of each colour name is drawn in. The seven ink colours are
 * those of a line; the others the outline of a shape, darkened where needed to
 * stand out against the white board (3:1); white is white, for dark shapes.
 */
export const ICON_COLORS: Record<ShapeColor, string> = Object.fromEntries(
  (Object.keys(SHAPE_COLORS) as ShapeColor[]).map((color) => [
    color,
    color === 'white'
      ? '#ffffff'
      : Object.hasOwn(INK_COLORS, color)
        ? INK_COLORS[color as InkColor].stroke
        : standingOut(SHAPE_COLORS[color].stroke, '#ffffff', 3),
  ]),
) as Record<ShapeColor, string>

/** The colours of icons, in the order of the shape palette: the neutrals first, then around the circle. */
export const ICON_FIELDS: readonly ShapeColor[] = [
  'white',
  'grey',
  'ink',
  'red',
  'orange',
  'yellow',
  'brown',
  'lime',
  'green',
  'teal',
  'cyan',
  'blue',
  'purple',
  'magenta',
  'pink',
]

/** What the palette of shapes lies on: white, or nearly so behind glass. */
const PALETTE_BACKGROUND = '#ffffff'
/** The pale edge of the field without fill. */
const NO_FILL_EDGE = '#c4c5c9'

/**
 * The edge of a field in the palette, for a colour or for no fill (null): the
 * outline of the colour, darkened where it is too pale to make out the field
 * against the palette, as a part of a control needs (3:1).
 */
export function paletteEdge(color: ShapeColor | null): string {
  return standingOut(
    color === null ? NO_FILL_EDGE : SHAPE_COLORS[color].stroke,
    PALETTE_BACKGROUND,
    3,
  )
}

/** How opaque the background of a shape can be, in percent. */
export const FILL_OPACITIES = [20, 40, 60, 80, 100] as const
export type FillOpacity = (typeof FILL_OPACITIES)[number]
/** The opacity of shapes stored before shapes had one: at it, the backgrounds look like the pale tints they had. */
export const DEFAULT_FILL_OPACITY: FillOpacity = 20

export const COLOR_NAMES: Record<NoteColor | InkColor | ShapeColor, string> =
  translated((texts) => texts.board.colors)

/** The colours of the people on a board. White text on each of them is readable. */
export const PERSON_COLORS = [
  '#1d4ed8',
  '#b91c1c',
  '#15803d',
  '#7e22ce',
  '#c2410c',
  '#0e7490',
  '#be185d',
  '#4d7c0f',
] as const

/** The colour of everything written on an element, unless its background is too dark for it. */
export const TEXT_COLOR = '#111827'
/** The colour of text on a dark background. */
export const LIGHT_TEXT_COLOR = '#ffffff'

export type ShapeKind = 'rectangle' | 'ellipse' | 'diamond'
export const SHAPE_NAMES: Record<ShapeKind, string> = translated(
  (texts) => texts.board.shapes,
)

export type TextSize = 's' | 'm' | 'l'
export const TEXT_SIZES: Record<TextSize, number> = { s: 16, m: 24, l: 36 }

/**
 * What every element's data may carry: a lock that keeps people from moving,
 * changing or deleting it by accident. An unlocked element has no field.
 */
export interface Lockable {
  locked?: true
  /** The group the element belongs to: the id its members share. Missing on ungrouped elements; see `groups.ts`. */
  group?: string
  /**
   * The angle the element is turned by around the centre of its box, in
   * degrees clockwise, from 0 up to 360. Only notes, shapes, free text, icons,
   * emoji and images are turned; missing on upright elements. See `rotation.ts`.
   */
  rotation?: number
}

export interface NoteData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  color: NoteColor
  text: string
  /** The name of the guest who sent the note from a note inbox, if they gave one. */
  guest?: string
  /** Set on notes of a stack: the notes that share it and their `group` lie on one pile; see `stacks.ts`. */
  stacked?: true
  /** The cell of a table the note is sorted into; missing on free notes. See `tables.ts`. */
  cell?: NoteCell
  /** The date on a timeline the note belongs to; missing on free notes. See `timelines.ts`. */
  dated?: NoteDate
}

/** Where a note lies on a timeline: the timeline and the day, as `YYYY-MM-DD`. */
export interface NoteDate {
  timeline: string
  date: string
}

/**
 * Where a note lies in a table: the table, its column, and its row when the
 * table has rows. `order` sorts the notes of a cell, lower first; equal orders
 * fall back on the id.
 */
export interface NoteCell {
  table: string
  column: string
  row?: string
  order: number
}

export interface ShapeData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  shape: ShapeKind
  color: ShapeColor
  fill: boolean
  /** Missing on shapes stored before shapes had it: they are at 20 %. */
  fillOpacity?: FillOpacity
  text: string
  /** The format of the text; each part is missing while it is the default. See `textFormat.ts`. */
  align?: TextAlign
  valign?: TextVerticalAlign
  font?: TextFont
  textSize?: ShapeTextSize
  bold?: true
  italic?: true
  underline?: true
  strike?: true
}

/** Free text. Its height follows from the text and the width. */
export interface TextData extends Lockable {
  x: number
  y: number
  w: number
  color: InkColor
  size: TextSize
  text: string
}

/** A Material Design Icon, always square. */
export interface IconData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** The name of the icon in the set, such as `lightbulb-outline`. */
  icon: string
  color: ShapeColor
}

/** An emoji of the shipped set, always square. */
export interface EmojiData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** The emoji itself, fully qualified, such as `👍🏽` or `🇩🇪`. */
  emoji: string
}

export interface PenData extends Lockable {
  /** x and y in turn. */
  points: number[]
  color: InkColor
  width: number
  /** Drawn see-through, as with a highlighter. Strokes from before it existed have no flag. */
  highlight?: boolean
  /**
   * How hard a stylus pressed at each point, from 0 to 1, one for each point. The
   * stroke is then wider where it was pressed harder. Strokes of a mouse or a finger,
   * highlighter strokes and strokes from before it existed have none.
   */
  pressures?: number[]
  /**
   * The colour the area the stroke encloses is filled with, below its line, as if
   * the stroke were closed from its end to its start. Strokes drawn by hand have
   * none; drawings of the assistant use it for areas of colour. A stroke with
   * pressures has no fill.
   */
  fill?: ShapeColor
  /** How opaque the fill is, in percent; without it the fill is opaque. */
  fillOpacity?: FillOpacity
  /**
   * The sticky note the stroke was drawn on: it moves, is duplicated and is
   * deleted with the note, and is drawn above it, clipped to it. The points stay
   * where they are on the board, so a stroke whose note is gone is simply free.
   * Strokes from before it existed have none.
   */
  note?: string
}

/** A picture uploaded for the board. It shows the image at its box, stretched to it. */
export interface ImageData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** The id of the uploaded image. */
  image: string
  /** The name of the file it came from, for screen readers. */
  name: string
}

/** A provider whose videos are put on a board by a link. */
export type LinkProvider = 'youtube' | 'vimeo'
/** Where a video comes from: a provider, or a file uploaded for the board. */
export type VideoProvider = LinkProvider | 'file'
export const VIDEO_PROVIDER_NAMES: Record<LinkProvider, string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
}

/** The name of where a video comes from, as people read it. */
export function videoSourceName(provider: VideoProvider): string {
  return provider === 'file'
    ? currentMessages().board.video.fileSource
    : VIDEO_PROVIDER_NAMES[provider]
}

/** The narrowest proportions of an uploaded video, width to height, as the server takes them. */
export const VIDEO_MIN_RATIO = 0.25

/**
 * A video of YouTube or Vimeo. The board shows its preview picture, kept as an
 * image of the board, so that nothing is loaded from the provider until
 * somebody plays it. Where a video played for everybody is, is not part of it:
 * the server keeps that apart, as for timers.
 */
export interface VideoData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  provider: VideoProvider
  /** The video's id at its provider, or the id of the uploaded file. */
  video: string
  /** Vimeo's private hash of an unlisted video, or null. */
  hash: string | null
  /** Where it starts, in whole seconds. */
  start: number
  title: string
  /** The preview picture, an image of the board, or null for a placeholder. */
  image: string | null
  /** Played for everybody: editors start, pause and jump, everybody follows. */
  together: boolean
}

/**
 * A card for a web page (#390): its address and what the page says about itself, read
 * once by the server. The preview picture is an image of the board; the site icon a
 * small PNG kept inline. Browsers never load the linked site to show the card.
 */
export interface LinkData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** An http or https address, as the person gave it. */
  url: string
  /** The page's title; empty where it gave none, and the card shows the domain. */
  title: string
  description: string
  /** The site's name, or its host. */
  site: string
  /** The preview picture, an image of the board, or null. */
  image: string | null
  /** The site's icon as a PNG data address, or null. */
  favicon: string | null
}

/** Whether a timer counts down from its set time or up from nothing. */
export type TimerMode = 'countdown' | 'stopwatch'
export const TIMER_MODE_NAMES: Record<TimerMode, string> = translated(
  (texts) => texts.board.timerModes,
)

/**
 * A timer: a box with a label and a clock. Whether and how it runs is not part
 * of it: the server keeps that apart, so that undo and copies never touch a
 * running clock.
 */
export interface TimerData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  label: string
  color: ShapeColor
  mode: TimerMode
  /** The time a countdown is set to, in whole seconds. A stopwatch keeps it for when it is a countdown again. */
  seconds: number
}

/** The direction a branch of a mind map grows in from its centre. */
export type TopicSide = 'left' | 'right' | 'up' | 'down'

export const TOPIC_SIDES: readonly TopicSide[] = ['right', 'left', 'up', 'down']

/**
 * A topic of a mind map. It names the topic it hangs from in `parent`; the
 * topic that names none, or one that is not on the board, is the centre of its
 * map. The branch lines between topics are not stored: they follow from the tree.
 * Position and size are kept like those of a note, written by the layout and by
 * the text; see `mindmap.ts`.
 */
export interface TopicData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  text: string
  parent?: string
  /** The direction of its branch from the centre. Read on main topics only. */
  side: TopicSide
  /** The place among its siblings, lower first; equal orders fall back on the id. */
  order: number
  /** Whether the topics below it are hidden. */
  folded: boolean
  /** The colour of the centre or of a main topic and its branch. Deeper topics take their main topic's. */
  color?: ShapeColor
  /** A mark before the text: an emoji of the set, fully qualified. Never with `icon`. */
  emoji?: string
  /** A mark before the text: an icon of the set, in the colour of the branch. Never with `emoji`. */
  icon?: string
}

/** The mark of a topic: an emoji or an icon drawn before its text. */
export type TopicMark = { emoji: string } | { icon: string }

/** The mark a topic carries, if any. */
export function markOf(
  data: Pick<TopicData, 'emoji' | 'icon'>,
): TopicMark | undefined {
  if (data.emoji !== undefined) {
    return { emoji: data.emoji }
  }
  if (data.icon !== undefined) {
    return { icon: data.icon }
  }
  return undefined
}

/**
 * A parking lot: people park their cursor in it to show that they are done.
 * Who is parked is not part of the element; the store keeps it apart.
 */
export interface ParkingData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** One line, such as "Done". */
  label: string
  color: ShapeColor
}

/**
 * A note inbox: guests scan its QR code and send sticky notes from their phone,
 * which land in the grid below its header. Whether it is open, and its link,
 * are not part of the element; the store keeps them apart.
 */
export interface InboxData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** One line, such as "Add your notes". */
  label: string
  color: ShapeColor
}

/**
 * A note pad: a pile of empty sticky notes of one colour. A drag on its sheet
 * tears off a new note of its colour and size; the pad itself stays. It has no
 * text. See `pads.ts`.
 */
export interface PadData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  color: NoteColor
}

/**
 * A dot pool for dot voting: a tray with a pile of dots for each of its
 * colours. A drag on a pile pulls out a new dot of that colour; the pool
 * itself stays. With `named`, its dots carry the name of the person who
 * pulled them; without, they are anonymous. See `dots.ts`.
 */
export interface DotPoolData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** One to six distinct colours, one column each, in this order. */
  colors: ShapeColor[]
  named?: boolean
}

/** A voting dot: a small round dot in one colour, with the name of who placed it when its pool was named. */
export interface DotData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  color: ShapeColor
  name?: string
}

/** One person's slider on a mood meter: whose (a key only the person can tell), where, and their name on a named meter. */
export interface MoodVote {
  /** 32 hex digits, derived by the server from the person and the meter; see `mood.ts`. */
  key: string
  /** From 0 (left, sad) to 100 (right, happy). */
  value: number
  name?: string
}

/**
 * A mood meter (#323): a scale on which everybody has their own slider. With
 * `named`, sliders carry the name of their person; without, they are
 * anonymous. The sliders change one at a time, through the `mood` message,
 * never with the meter as a whole. See `mood.ts`.
 */
export interface MoodData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  named?: boolean
  votes: MoodVote[]
}

/** One entry of a ranking: its text, and the colour of the note it came from, if it came from one. */
export interface RankEntry {
  id: string
  text: string
  color?: NoteColor
}

/** One person's own order of the entries of a ranking: whose (a key only the person can tell), the entry ids, and their name on a named ranking. */
export interface OwnRank {
  /** 32 hex digits, derived by the server from the person and the ranking, as for mood meters. */
  key: string
  order: string[]
  name?: string
}

/**
 * A ranking (#391): a numbered list of entries that people sort together, or
 * with `own` each person on their own, shown combined by average place. Its
 * height follows from its title and entries at its width, as that of a to-do
 * list. The entries and own orders change one at a time, through the
 * `ranking` message, never with the ranking as a whole. See `ranking.ts`.
 */
export interface RankingData extends Lockable {
  x: number
  y: number
  w: number
  color: NoteColor
  title: string
  entries: RankEntry[]
  /** How many places are highlighted, 0 to 10. */
  top: number
  frozen?: boolean
  own?: boolean
  named?: boolean
  ranks: OwnRank[]
}

/** One answer of a poll. */
export interface PollOption {
  /** Up to 36 letters, digits, `-` or `_`, unique in the poll. */
  id: string
  /** One line of up to 100 characters. */
  text: string
}

/** One person's vote on a poll: whose (a key only the person can tell), the answers chosen, and their name on a named poll. */
export interface PollVote {
  /** 32 hex digits, derived by the server from the person and the poll, as for mood meters. */
  key: string
  /** The ids of the chosen answers: one, or several where the poll allows it. */
  choices: string[]
  name?: string
}

/**
 * A poll (#386): a question with two to ten answers, on which everybody has
 * one vote. `multi` allows several answers per person, `named` shows who
 * voted, `hidden` hides the result until it is shown, `closed` takes no
 * votes. The votes change one at a time, through the `poll` message, never
 * with the poll as a whole. See `poll.ts`.
 */
export interface PollData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** One line of up to 200 characters. */
  question: string
  options: PollOption[]
  multi?: boolean
  named?: boolean
  hidden?: boolean
  closed?: boolean
  votes: PollVote[]
}

/** One entry of a wheel of fortune: a name or a topic. */
export interface WheelEntry {
  id: string
  text: string
}

/** The last spin of a wheel, as the server made it; see `wheel.ts`. */
export interface WheelSpin {
  /** The id of the picked entry. */
  winner: string
  /** The server's time of the spin, in milliseconds since 1970. */
  at: number
  /** Whole turns before the wheel stops, 4 to 6. */
  turns: number
  /** Where in the winner's slice the pointer stops, from 0.15 to 0.85. */
  offset: number
}

/**
 * A wheel of fortune (#388): entries as equal slices, spun by the server,
 * which picks one. With `once`, picked entries are taken out (`out`). `spin`
 * and `out` are set only by the server, through the `wheel` message.
 */
export interface WheelData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  entries: WheelEntry[]
  once?: boolean
  out?: string[]
  spin?: WheelSpin
}

/**
 * A room: a named frame that marks an area of the board, which a group works in
 * during a breakout (#270). It lies below every other element; what lies in it,
 * by its middle, moves with it. Who is in which room is not part of it: the
 * store keeps the breakout apart. A blank name shows as "Room". See `rooms.ts`.
 */
export interface RoomData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  /** One line of up to 40 characters. */
  label: string
  color: ShapeColor
  /**
   * An anonymous area (#322) rather than a room of a breakout: the others do not
   * see the pointer or the selection of whoever works in it. See `anonymousAreas.ts`.
   */
  anonymous?: boolean
}

/** A quadrant of a 2×2 matrix: its title and, from a template, its own colour. */
export interface MatrixQuadrant {
  /** One line of up to 80 characters; may be blank. */
  title: string
  /** Wins over the matrix's colour; missing when the quadrant takes the matrix's. */
  color?: ShapeColor
}

/**
 * A 2×2 matrix (#387): two named axes and four quadrants. It lies below every
 * element apart from rooms; what lies in it, by its middle, moves with it and
 * keeps its free place. The quadrants are, in order, top left, top right,
 * bottom left and bottom right. See `matrix.ts`.
 */
export interface MatrixData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  color: ShapeColor
  /** The name of the axis along the bottom, growing to the right. */
  xAxis: string
  /** The name of the axis up the left side, growing upwards. */
  yAxis: string
  quadrants: MatrixQuadrant[]
  /** The counts of notes in the quadrants are hidden. */
  hideCounts?: true
}

/** A column or a row of a table. Its id stays with it when it is renamed or others are removed. */
export interface TablePart {
  id: string
  name: string
}

/**
 * A table: columns and, if any, rows, whose cells hold sticky notes. The notes
 * name their cell (`NoteData.cell`); the table holds only its structure. Its
 * size follows from its columns and from the notes in its cells, written by
 * the layout; see `tables.ts`. Without rows, each column is one cell.
 */
export interface TableData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  columns: TablePart[]
  rows: TablePart[]
  /** Tints the table and marks its cells, as the colour of a parking lot does. */
  color: ShapeColor
}

/** The unit a timeline is divided into. */
export type TimelineScale = 'day' | 'week' | 'month' | 'quarter'

/** A marker on a timeline. Its id stays with it when it is renamed or moved. */
export interface TimelineMilestone {
  id: string
  title: string
  /** `YYYY-MM-DD`. */
  date: string
}

/** A bar on a timeline from its first to its last day, both included, in one of its lanes. */
export interface TimelinePhase {
  id: string
  title: string
  from: string
  to: string
  /** 0 is the lane right below the axis. */
  lane: number
}

/**
 * A timeline (#389): an axis from `start` to `end`, both included, in a scale,
 * with milestones and phases. Notes name the date they belong to
 * (`NoteData.dated`). Its size follows from its dates, scale and notes, written
 * by the layout; see `timelineLayout.ts`.
 */
export interface TimelineData extends Lockable {
  x: number
  y: number
  w: number
  h: number
  start: string
  end: string
  scale: TimelineScale
  milestones: TimelineMilestone[]
  phases: TimelinePhase[]
  /** Tints the timeline and its phases. */
  color: ShapeColor
}

/** One entry of a to-do list. Its id stays with it when it is moved, written or ticked. */
export interface TodoEntry {
  id: string
  text: string
  done: boolean
}

/**
 * A to-do list. Its height follows from its title and entries at its width,
 * as that of free text. The entries change one at a time (see `todo.ts`), so
 * that changes of different entries by different people never overwrite each
 * other; the server keeps them when the list is stored again as a whole.
 */
export interface TodoData extends Lockable {
  x: number
  y: number
  w: number
  color: NoteColor
  title: string
  /** Whether done entries are hidden, for everybody. */
  hideDone: boolean
  entries: TodoEntry[]
}

/** The four sides of a note, a shape or a text, each with a docking point at its middle. */
export type Side = 'top' | 'right' | 'bottom' | 'left'
export const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left']
export const OPPOSITE: Record<Side, Side> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right',
}

/**
 * An end of a line. With `element` it is attached to that element and follows
 * it; `x` and `y` then hold where it was drawn last, for the day the element is
 * gone. With `side` as well it is docked at the middle of that side; without,
 * it meets the outline wherever the line crosses it.
 */
export interface LineEnd {
  x: number
  y: number
  element?: string
  side?: Side
}

/** A straight line, one that runs only horizontally and vertically, or a smooth curve. */
export type LineRoute = 'straight' | 'elbow' | 'curved'
export const LINE_ROUTES: readonly LineRoute[] = ['straight', 'elbow', 'curved']
export const ROUTE_NAMES: Record<LineRoute, string> = translated(
  (texts) => texts.board.routes,
)

/** What can sit at an end of a line. Arrow is the filled triangle lines always had. */
export type HeadKind =
  'arrow' | 'open' | 'circle' | 'diamond' | 'bar' | 'crowfoot'
export const HEAD_KINDS: readonly HeadKind[] = [
  'arrow',
  'open',
  'circle',
  'diamond',
  'bar',
  'crowfoot',
]
export const HEAD_NAMES: Record<HeadKind, string> = translated(
  (texts) => texts.board.heads,
)

export type LineDash = 'solid' | 'dashed' | 'dotted'
export const LINE_DASHES: readonly LineDash[] = ['solid', 'dashed', 'dotted']
export const DASH_NAMES: Record<LineDash, string> = translated(
  (texts) => texts.board.dashes,
)

/** The widths a line can be given. Medium is the width lines always had. */
export type LineWidth = 'thin' | 'medium' | 'thick'
export const LINE_WIDTHS: Record<LineWidth, number> = {
  thin: 2,
  medium: 3,
  thick: 6,
}
export const LINE_WIDTH_NAMES: Record<LineWidth, string> = translated(
  (texts) => texts.board.lineWidths,
)

export interface LineData extends Lockable {
  from: LineEnd
  to: LineEnd
  color: InkColor
  width: number
  startHead: boolean
  endHead: boolean
  /** Missing on lines stored before lines had a form: they are straight. */
  route?: LineRoute
  /** The kind of the head at the start, when it has one. Missing: an arrow. */
  startKind?: HeadKind
  /** The kind of the head at the end, when it has one. Missing: an arrow. */
  endKind?: HeadKind
  /** Missing on lines stored before lines had a style: they are solid. */
  dash?: LineDash
  /** Words at the middle of the line. Missing when the line has none, never empty. */
  label?: string
}

/** The longest label of a line, as the server allows it. */
export const LINE_LABEL_MAX = 200

export function routeOf(line: LineElement): LineRoute {
  return line.data.route ?? 'straight'
}

export type LineEndName = 'start' | 'end'

/** The head at one end of a line, or `none`. */
export function headOf(line: LineElement, end: LineEndName): HeadKind | 'none' {
  return end === 'start'
    ? line.data.startHead
      ? (line.data.startKind ?? 'arrow')
      : 'none'
    : line.data.endHead
      ? (line.data.endKind ?? 'arrow')
      : 'none'
}

export function dashOf(line: LineElement): LineDash {
  return line.data.dash ?? 'solid'
}

export function fillOpacityOf(shape: ShapeElement): FillOpacity {
  return shape.data.fillOpacity ?? DEFAULT_FILL_OPACITY
}

/** The background of a filled shape as it looks on the board, which is always light. */
export function shapeBackground(color: ShapeColor, opacity: FillOpacity): Rgb {
  return overWhite(rgbOf(SHAPE_COLORS[color].fill), opacity / 100)
}

/** Dark or white, whichever reads better on the shape's background at its opacity. */
export function shapeTextColor(shape: ShapeElement): string {
  if (!shape.data.fill) {
    return TEXT_COLOR
  }
  const background = shapeBackground(shape.data.color, fillOpacityOf(shape))
  return contrast(rgbOf(LIGHT_TEXT_COLOR), background) >
    contrast(rgbOf(TEXT_COLOR), background)
    ? LIGHT_TEXT_COLOR
    : TEXT_COLOR
}

interface Common {
  id: string
  /** The order on the board: higher lies above lower. */
  z: number
  /** How often the server has stored a change to this element; 0 before the first answer. */
  version: number
}

export type NoteElement = Common & { type: 'note'; data: NoteData }
export type ShapeElement = Common & { type: 'shape'; data: ShapeData }
export type TextElement = Common & { type: 'text'; data: TextData }
export type PenElement = Common & { type: 'pen'; data: PenData }
export type LineElement = Common & { type: 'line'; data: LineData }
export type IconElement = Common & { type: 'icon'; data: IconData }
export type EmojiElement = Common & { type: 'emoji'; data: EmojiData }
export type ImageElement = Common & { type: 'image'; data: ImageData }
export type TimerElement = Common & { type: 'timer'; data: TimerData }
export type VideoElement = Common & { type: 'video'; data: VideoData }
export type LinkElement = Common & { type: 'link'; data: LinkData }
export type TopicElement = Common & { type: 'topic'; data: TopicData }
export type ParkingElement = Common & { type: 'parking'; data: ParkingData }
export type TodoElement = Common & { type: 'todo'; data: TodoData }
export type InboxElement = Common & { type: 'inbox'; data: InboxData }
export type PadElement = Common & { type: 'pad'; data: PadData }
export type DotPoolElement = Common & { type: 'dotpool'; data: DotPoolData }
export type DotElement = Common & { type: 'dot'; data: DotData }
export type MoodElement = Common & { type: 'mood'; data: MoodData }
export type RankingElement = Common & { type: 'ranking'; data: RankingData }
export type PollElement = Common & { type: 'poll'; data: PollData }
export type WheelElement = Common & { type: 'wheel'; data: WheelData }
export type TableElement = Common & { type: 'table'; data: TableData }
export type TimelineElement = Common & { type: 'timeline'; data: TimelineData }
export type RoomElement = Common & { type: 'room'; data: RoomData }
export type MatrixElement = Common & { type: 'matrix'; data: MatrixData }
export type BoardElement =
  | NoteElement
  | ShapeElement
  | TextElement
  | PenElement
  | LineElement
  | IconElement
  | EmojiElement
  | ImageElement
  | TimerElement
  | VideoElement
  | LinkElement
  | TopicElement
  | ParkingElement
  | TodoElement
  | InboxElement
  | PadElement
  | DotPoolElement
  | DotElement
  | MoodElement
  | RankingElement
  | PollElement
  | WheelElement
  | TableElement
  | TimelineElement
  | RoomElement
  | MatrixElement
export type ElementType = BoardElement['type']

/** Whether the element is locked against changes. */
export function isLocked(element: BoardElement): boolean {
  return element.data.locked === true
}

/** The element locked or unlocked; itself when it already is. */
export function withLock<T extends BoardElement>(element: T, on: boolean): T {
  if (isLocked(element) === on) {
    return element
  }
  const data = { ...element.data }
  if (on) {
    data.locked = true
  } else {
    delete data.locked
  }
  return { ...element, data } as T
}

/**
 * Whether `after` differs from the locked element `before` in nothing but the
 * lock: the only change a locked element takes from a person.
 */
export function onlyTheLock(
  before: BoardElement,
  after: BoardElement,
): boolean {
  const plain = (element: BoardElement) =>
    JSON.stringify({
      type: element.type,
      z: element.z,
      data: withLock(element, false).data,
    })
  return plain(before) === plain(after)
}

/** Elements that carry text. */
export type TextBoxElement =
  NoteElement | ShapeElement | TextElement | TopicElement

export function hasText(element: BoardElement): element is TextBoxElement {
  return (
    element.type === 'note' ||
    element.type === 'shape' ||
    element.type === 'text' ||
    element.type === 'topic'
  )
}

export function isTopic(
  element: BoardElement | undefined,
): element is TopicElement {
  return element?.type === 'topic'
}

/** Elements with a one-line label that is typed in place: parking lots, note inboxes and rooms. */
export type LabelledElement = ParkingElement | InboxElement | RoomElement

export function isLabelled(
  element: BoardElement | undefined,
): element is LabelledElement {
  return (
    element?.type === 'parking' ||
    element?.type === 'inbox' ||
    element?.type === 'room'
  )
}

/** Elements whose words are typed in place: text boxes, and the label of a parking lot, an inbox or a line. */
export function isEditable(element: BoardElement): boolean {
  return hasText(element) || isLabelled(element) || element.type === 'line'
}

/** Elements that are square and carry no text: icons and emoji. */
export type GlyphElement = IconElement | EmojiElement

export function isGlyph(element: BoardElement): element is GlyphElement {
  return element.type === 'icon' || element.type === 'emoji'
}

/** Elements with four sides, each with a docking point, that a line can be attached to. */
export type BoxElement = TextBoxElement | GlyphElement

export function isBox(element: BoardElement): element is BoxElement {
  return hasText(element) || isGlyph(element)
}

/** Elements that lines attach and dock to: boxes (with text, and icons), images, videos, link cards, timers and to-do lists. */
export type AttachableElement =
  | BoxElement
  | ImageElement
  | VideoElement
  | LinkElement
  | TimerElement
  | TodoElement

export function isAttachable(
  element: BoardElement,
): element is AttachableElement {
  return (
    isBox(element) ||
    element.type === 'image' ||
    element.type === 'video' ||
    element.type === 'link' ||
    element.type === 'timer' ||
    element.type === 'todo'
  )
}

export type Background = 'grid' | 'plain'

/** The side of a new sticky note until an administrator sets another one: six steps of the grid. */
export const DEFAULT_NOTE_SIZE = 144
/** The sides of new sticky notes an administrator can choose from, in steps of the grid. */
export const NOTE_SIZE_RANGE = { min: 96, max: 288, step: 24 } as const
export const SHAPE_SIZE: Record<ShapeKind, { w: number; h: number }> = {
  rectangle: { w: 176, h: 104 },
  ellipse: { w: 160, h: 112 },
  diamond: { w: 152, h: 152 },
}
export const TEXT_WIDTH = 260
/** The width of a new to-do list. */
export const TODO_WIDTH = 260
/** The most entries a to-do list holds, as the server allows. */
export const MAX_TODO_ENTRIES = 200
/** The longest text of an entry, as the server allows. */
export const MAX_TODO_TEXT = 1_000
/** The longest title of a to-do list, as the server allows. */
export const MAX_TODO_TITLE = 200
/** The most entries of a ranking, as the server allows them. */
export const MAX_RANKING_ENTRIES = 50
/** The longest text of an entry of a ranking. */
export const MAX_RANKING_TEXT = 200
/** The longest title of a ranking. */
export const MAX_RANKING_TITLE = 80
/** The most places a ranking highlights. */
export const MAX_RANKING_TOP = 10
/** The side of a new icon. */
export const ICON_SIZE = 48
/** The side of a new emoji: a little larger than an icon, as emoji carry detail. */
export const EMOJI_SIZE = 64
export const STROKE_WIDTH = 3
/** The box of a new timer. */
export const TIMER_SIZE = { w: 200, h: 120 }
/** No timer is made smaller than this, so that its label and its time stay readable. */
export const TIMER_MIN_SIZE = { w: 96, h: 64 }
/** The time a new countdown is set to, in seconds. */
export const TIMER_SECONDS = 5 * 60
/** The longest label of a timer. */
export const TIMER_LABEL_LENGTH = 80

/** The widths the pen can draw in. Medium is the width strokes always had. */
export type PenWidth = 'fine' | 'medium' | 'bold' | 'highlighter'
export const PEN_WIDTHS: Record<PenWidth, number> = {
  fine: 2,
  medium: STROKE_WIDTH,
  bold: 6,
  highlighter: 16,
}
export const PEN_WIDTH_NAMES: Record<PenWidth, string> = translated(
  (texts) => texts.board.penWidths,
)
/** The most points one stroke may have; the server refuses more. */
export const MAX_PEN_POINTS = 5_000
/** How much of its colour a highlighter stroke shows; the rest lets through what lies below. */
export const HIGHLIGHT_OPACITY = 0.35
/** No element is made smaller than this, on either side. */
export const MIN_SIZE = 12

export function newId(): string {
  return crypto.randomUUID()
}

/** The layer an element lies in: rooms lowest, then matrices, then the rest. */
function layerOf(element: BoardElement): number {
  return element.type === 'room' ? 0 : element.type === 'matrix' ? 1 : 2
}

/**
 * The elements from the lowest to the highest. Rooms lie below everything
 * else, whatever their order, and matrices below everything but rooms. Equal
 * orders fall back on the id, the same for everybody.
 */
export function inOrder(elements: Iterable<BoardElement>): BoardElement[] {
  return [...elements].sort((a, b) =>
    layerOf(a) !== layerOf(b)
      ? layerOf(a) - layerOf(b)
      : a.z !== b.z
        ? a.z - b.z
        : a.id < b.id
          ? -1
          : a.id > b.id
            ? 1
            : 0,
  )
}

/** The colour names an element of this type can take: none for an image or an emoji. */
export function colorsFor(type: ElementType): readonly string[] {
  return type === 'note' ||
    type === 'todo' ||
    type === 'pad' ||
    type === 'ranking'
    ? Object.keys(NOTE_COLORS)
    : type === 'shape' ||
        type === 'icon' ||
        type === 'parking' ||
        type === 'inbox' ||
        type === 'timer' ||
        type === 'topic' ||
        type === 'table' ||
        type === 'timeline' ||
        type === 'room' ||
        type === 'matrix' ||
        type === 'dot'
      ? Object.keys(SHAPE_COLORS)
      : type === 'image' ||
          type === 'emoji' ||
          type === 'video' ||
          type === 'link' ||
          type === 'dotpool' ||
          type === 'mood' ||
          type === 'poll' ||
          type === 'wheel'
        ? []
        : Object.keys(INK_COLORS)
}

/** The size of a new parking lot, and the smallest one: room for the label, the count and a row of cursors. */
export const PARKING_SIZE = { w: 320, h: 200 }
export const PARKING_MIN = { w: 160, h: 96 }
/** The longest label of a parking lot. */
export const PARKING_LABEL_MAX = 80
/** The label of a new parking lot, in the language shown. */
export function parkingLabel(): string {
  return currentMessages().board.parkingLabel
}
export const PARKING_COLOR: ShapeColor = 'green'

/** The longest label of a note inbox. */
export const INBOX_LABEL_MAX = 80
/** The label of a new note inbox, in the language shown. */
export function inboxLabel(): string {
  return currentMessages().board.inboxLabel
}
export const INBOX_COLOR: ShapeColor = 'blue'
/** The colour of a new table. */
export const TABLE_COLOR: ShapeColor = 'blue'
/** The colour of a new timeline. */
export const TIMELINE_COLOR: ShapeColor = 'blue'
/** The longest name a guest signs a note with. */
export const GUEST_NAME_MAX = 40

/** Somebody parked in a lot. */
export interface Parked {
  accountId: string
  name: string
}

/** No image is placed larger than this on its longer side. */
export const IMAGE_MAX_SIZE = 640

/** The box of a new video: 16 to 9. */
export const VIDEO_SIZE = { w: 480, h: 270 }
/**
 * A new link card with a preview picture, one with a title but no picture, one with
 * nothing read from the page; and the smallest the server takes.
 */
export const LINK_SIZE = { w: 320, h: 288 }
export const LINK_PLAIN_SIZE = { w: 320, h: 120 }
export const LINK_BARE_SIZE = { w: 320, h: 72 }
export const LINK_MIN_SIZE = { w: 120, h: 48 }
/** The height of the frame at the top of a video, with its title, in board units. It selects and moves the video. */
export const VIDEO_FRAME = 28
/** No video is made smaller than this, so that its frame and play button stay usable. */
export const VIDEO_MIN_SIZE = { w: 160, h: 90 }

/** While a guest has a board open, the guest link through which its images come. */
let guestImages: string | null = null

/** Images come through this guest link until it is set back to null. */
export function setGuestImages(token: string | null) {
  guestImages = token
}

/** Where the file of an uploaded image is. */
export function imageUrl(image: string): string {
  return guestImages === null
    ? `/api/images/${image}`
    : `/api/guest/boards/${encodeURIComponent(guestImages)}/images/${image}`
}

/** The address under which members, or a guest through their link, get an uploaded video file. */
export function videoFileUrl(video: string): string {
  return guestImages === null
    ? `/api/video-files/${video}`
    : `/api/guest/boards/${encodeURIComponent(guestImages)}/video-files/${video}`
}

export function withColor(element: BoardElement, color: string): BoardElement {
  if (!colorsFor(element.type).includes(color)) {
    return element
  }
  if (element.type === 'matrix') {
    // One colour for the whole matrix: the quadrants' own colours from a template go.
    return {
      ...element,
      data: {
        ...element.data,
        color: color as ShapeColor,
        quadrants: element.data.quadrants.map(({ title }) => ({ title })),
      },
    }
  }
  return { ...element, data: { ...element.data, color } } as BoardElement
}

/** The six quick reactions to a sticky note, in the order they are shown. */
export const REACTIONS = [
  'thumbs-up',
  'thumbs-down',
  'heart',
  'party',
  'laugh',
  'thinking',
] as const
export type QuickReaction = (typeof REACTIONS)[number]
/**
 * A reaction: one of the six quick ones by its name, or any other emoji of the
 * shipped set as the emoji itself.
 */
export type Reaction = string

/** No note holds reactions with more different emoji; the server refuses more. */
export const MAX_REACTIONS = 20

export const REACTION_EMOJI: Record<QuickReaction, string> = {
  'thumbs-up': '👍',
  'thumbs-down': '👎',
  heart: '❤️',
  party: '🎉',
  laugh: '😄',
  thinking: '🤔',
}

export const REACTION_NAMES: Record<QuickReaction, string> = translated(
  (texts) => texts.board.reactions,
)

export function isQuickReaction(value: string): value is QuickReaction {
  return (REACTIONS as readonly string[]).includes(value)
}

/** Whether a value from the server can be a reaction: a quick one, or an emoji. */
export function isReaction(value: string): value is Reaction {
  return (
    isQuickReaction(value) ||
    (value.length <= 32 &&
      /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(value))
  )
}

/** The emoji a reaction shows. */
export function reactionEmoji(reaction: Reaction): string {
  return isQuickReaction(reaction) ? REACTION_EMOJI[reaction] : reaction
}

/** The name of a reaction: that of a quick one, otherwise the emoji itself. */
export function reactionName(reaction: Reaction): string {
  return isQuickReaction(reaction) ? REACTION_NAMES[reaction] : reaction
}

/**
 * The reaction an emoji picked in the picker gives: one of the six by its
 * name, so that a picked 👍 joins the quick 👍, otherwise the emoji itself.
 */
export function reactionFor(emoji: string): Reaction {
  const plain = emoji.replace(/\ufe0f/g, '')
  return (
    REACTIONS.find(
      (quick) => REACTION_EMOJI[quick].replace(/\ufe0f/g, '') === plain,
    ) ?? emoji
  )
}

/** Somebody who gave a reaction. */
export interface Reactor {
  accountId: string
  name: string
}
