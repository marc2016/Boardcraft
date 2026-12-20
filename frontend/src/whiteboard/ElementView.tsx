import {
  mdiAccountOutline,
  mdiEmoticonHappyOutline,
  mdiEmoticonSadOutline,
  mdiHelpBoxOutline,
  mdiIncognito,
  mdiImageOutline,
  mdiParking,
  mdiPlus,
} from '@mdi/js'
import { memo, useState, type ReactNode } from 'react'

import {
  arrowHead,
  fromPathKey,
  headShape,
  pathLength,
  trimmedPath,
  hasPressures,
  strokeOutline,
  strokePath,
  textLayout,
  textPlacement,
  type TextLayout,
  labelOnPath,
  LINE_LABEL_BACKGROUND,
  LINE_LABEL_PADDING,
  LINE_LABEL_SIZE,
} from './geometry'
import { turnOf } from './rotation'
import { EMOJI_VIEWBOX, useEmojiBody } from './emoji'
import { useIconPath } from './icons'
import { lookOf, markBox } from './mindmap'
import {
  HIGHLIGHT_OPACITY,
  ICON_COLORS,
  INK_COLORS,
  NOTE_COLORS,
  SHAPE_COLORS,
  STROKE_WIDTH,
  TEXT_COLOR,
  VIDEO_FRAME,
  videoSourceName,
  dashOf,
  fillOpacityOf,
  headOf,
  imageUrl,
  shapeBackground,
  shapeTextColor,
  type BoardElement,
  type EmojiElement,
  type IconElement,
  type ImageElement,
  type NoteElement,
  type InboxElement,
  type ParkingElement,
  type RoomElement,
  type PadElement,
  type DotElement,
  type DotPoolElement,
  type MoodElement,
  paletteEdge,
  type TableElement,
  type TimelineElement,
  type ShapeColor,
  type TextBoxElement,
  type TodoElement,
  type TopicElement,
  type VideoElement,
} from './model'
import { INBOX_LABEL_SIZE, inboxLabelBox, qrBox, zoneBox } from './inbox'
import { notePaper, noteRadius } from './note'
import {
  bayBox,
  labelBox,
  PARKING_LABEL_SIZE,
  PARKING_RADIUS,
  parkingAccent,
  signBox,
} from './parking'
import {
  ROOM_NAME_SIZE,
  ROOM_PADDING,
  ROOM_RADIUS,
  roomName,
  roomNameBox,
} from './roomLayout'
import { STACK_EDGE, STACK_EDGES } from './stacks'
import { contrast, overWhite, rgbOf } from './contrast'
import { pilesOf, poolStripHeight } from './dots'
import {
  knobsOf,
  moodAverage,
  moodLayout,
  moodStripHeight,
  moodX,
} from './mood'
import { currentMessages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'
import { initials } from '@/lib/format'
import { PAD_SHEET_EDGE, stripHeight } from './pads'
import {
  COLUMN_WIDTH,
  columnCounts,
  countChipWidth,
  hasRows,
  ROW_NAME_WIDTH,
  TABLE_GAP,
  TABLE_HEADER,
  TABLE_NAME_SIZE,
  tableLayout,
  type TableLayout,
} from './tableLayout'
import { FONT_FAMILY, LINE_HEIGHT, textWidth } from './text'
import { useFace } from './fonts'
import { TimerBody } from './TimerView'
import { TODO_PROGRESS_SIZE, todoLayout } from './todo'
import { shownLayout } from './timelines'
import { dayOf, todayDate, xOfDay } from './timelineLayout'

/** The colour of done entries and of the progress: dark enough to read on every note colour. */
const TODO_MUTED = '#4b5563'

/**
 * A to-do list: a card in its note colour, a header with the title and the
 * progress, and a row per entry with its box. Done entries are struck
 * through. While it is being written, fields show the title and the entries
 * in their place and only the card and the boxes are drawn.
 */
function TodoBody({
  element,
  hideText,
}: {
  element: TodoElement
  hideText: boolean
}) {
  const { x, y, w, color } = element.data
  const layout = todoLayout(element.data)
  const { fontSize, lineHeight } = layout
  return (
    <>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={layout.h}
        rx={5}
        fill="rgb(17 24 39 / 0.14)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={layout.h}
        rx={5}
        fill={NOTE_COLORS[color]}
      />
      {!hideText && (
        <text
          fontFamily={FONT_FAMILY}
          fontSize={fontSize}
          fontWeight={600}
          fill={TEXT_COLOR}
          style={{ whiteSpace: 'pre' }}
        >
          {layout.title.map((line, index) => (
            <tspan
              key={index}
              x={layout.titleX}
              y={layout.titleY + index * lineHeight + fontSize * BASELINE}
            >
              {line}
            </tspan>
          ))}
        </text>
      )}
      {!hideText && layout.progress !== '' && (
        <text
          data-slot="todo-progress"
          x={layout.progressX}
          y={
            layout.titleY +
            (lineHeight - TODO_PROGRESS_SIZE * LINE_HEIGHT) / 2 +
            TODO_PROGRESS_SIZE * BASELINE
          }
          fontFamily={FONT_FAMILY}
          fontSize={TODO_PROGRESS_SIZE}
          fill={TODO_MUTED}
          textAnchor="end"
        >
          {layout.progress}
        </text>
      )}
      {layout.rows.map((row) => (
        <g
          key={row.entry.id}
          data-entry={row.entry.id}
          data-done={row.entry.done ? '' : undefined}
        >
          <rect
            x={row.box.x}
            y={row.box.y}
            width={row.box.w}
            height={row.box.h}
            rx={3}
            fill={row.entry.done ? TEXT_COLOR : '#ffffff'}
            stroke={TEXT_COLOR}
            strokeWidth={1.5}
          />
          {row.entry.done && (
            <path
              d={`M${row.box.x + 3.5} ${row.box.y + 8.5}l3 3l6 -6.5`}
              fill="none"
              stroke="#ffffff"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {!hideText && (
            <text
              fontFamily={FONT_FAMILY}
              fontSize={fontSize}
              fill={row.entry.done ? TODO_MUTED : TEXT_COLOR}
              textDecoration={row.entry.done ? 'line-through' : undefined}
              style={{ whiteSpace: 'pre' }}
            >
              {row.lines.map((line, index) => (
                <tspan
                  key={index}
                  x={row.textX}
                  y={row.textY + index * lineHeight + fontSize * BASELINE}
                >
                  {line}
                </tspan>
              ))}
            </text>
          )}
        </g>
      ))}
    </>
  )
}

/** Where the baseline of the app's typeface lies below the top of a line, in font sizes. */
const BASELINE = 1.01

function Lines({
  layout,
  centered,
  color,
}: {
  layout: TextLayout
  centered: boolean
  color: string
}) {
  const { lines, fontSize, face, format } = layout
  useFace(face)
  const lineHeight = fontSize * LINE_HEIGHT
  const { x, top, anchor } = textPlacement(layout, centered)
  const baseline = (index: number) =>
    top + index * lineHeight + fontSize * BASELINE
  // Underline and strikethrough are drawn by hand: Safari draws text-decoration on SVG text unreliably.
  const rules: { y: number; from: number; to: number }[] = []
  if (format !== undefined && (format.underline || format.strike)) {
    lines.forEach((line, index) => {
      const width = textWidth(line, fontSize, face)
      if (width === 0) {
        return
      }
      const from =
        anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2
      if (format.underline) {
        rules.push({
          y: baseline(index) + fontSize * UNDERLINE_OFFSET,
          from,
          to: from + width,
        })
      }
      if (format.strike) {
        rules.push({
          y: baseline(index) - fontSize * STRIKE_OFFSET,
          from,
          to: from + width,
        })
      }
    })
  }
  return (
    <>
      <text
        fontFamily={face.family}
        fontSize={fontSize}
        fontWeight={face.weight !== 400 ? face.weight : undefined}
        fontStyle={face.italic ? 'italic' : undefined}
        fill={color}
        textAnchor={anchor}
        style={{ whiteSpace: 'pre' }}
      >
        {lines.map((line, index) => (
          <tspan key={index} x={x} y={baseline(index)}>
            {line}
          </tspan>
        ))}
      </text>
      {rules.map((rule, index) => (
        <line
          key={index}
          data-slot="text-rule"
          x1={rule.from}
          y1={rule.y}
          x2={rule.to}
          y2={rule.y}
          stroke={color}
          strokeWidth={Math.max(
            1,
            fontSize * (face.weight > 400 ? 0.09 : 0.065),
          )}
        />
      ))}
    </>
  )
}

/** How far below the baseline an underline lies, and how far above it a strikethrough, in font sizes. */
const UNDERLINE_OFFSET = 0.14
const STRIKE_OFFSET = 0.3

/** Corner radius of the boxes of the centre and of main topics. */
const TOPIC_RADIUS = 10

/**
 * A topic of a mind map, drawn by its depth: the centre filled, a main topic
 * outlined in the colour of its branch on a pale tint of it, a deeper topic as
 * text on a line in that colour.
 */
function Topic({
  element,
  hideText,
  depth,
  color,
}: {
  element: TopicElement
  hideText: boolean
  depth: number
  color: ShapeColor
}) {
  const { x, y, w, h } = element.data
  const look = lookOf(depth, color)
  const layout =
    hideText || element.data.text === '' ? null : textLayout(element)
  return (
    <>
      {depth <= 1 ? (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={depth === 0 ? h / 2 : TOPIC_RADIUS}
          fill={look.fill ?? 'none'}
          stroke={look.stroke ?? 'none'}
          strokeWidth={look.stroke === null ? 0 : 2}
        />
      ) : (
        <>
          {/* The whole box can be hit, not only the text. */}
          <rect x={x} y={y} width={w} height={h} fill="transparent" />
          <line
            x1={x}
            y1={y + h}
            x2={x + w}
            y2={y + h}
            stroke={look.stroke ?? 'none'}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </>
      )}
      <TopicMarkPicture data={element.data} fill={look.stroke ?? look.text} />
      {layout && <Lines layout={layout} centered color={look.text} />}
    </>
  )
}

function Box({
  element,
  hideText,
}: {
  element: TextBoxElement
  hideText: boolean
}) {
  const layout =
    hideText || element.data.text === '' ? null : textLayout(element)
  switch (element.type) {
    case 'note': {
      const { x, y, w, h, color } = element.data
      return (
        <>
          <path
            className="note-shadow"
            d={notePaper(x + 1, y + 3, w - 2, h)}
            fill="rgb(17 24 39 / 0.14)"
          />
          <path
            d={notePaper(x, y, w, h)}
            fill={NOTE_COLORS[color]}
            className="note-paper"
          />
          {layout && <Lines layout={layout} centered color={TEXT_COLOR} />}
          {element.data.guest !== undefined && !hideText && (
            <GuestName
              id={element.id}
              box={{ x, y, w, h }}
              name={element.data.guest}
            />
          )}
        </>
      )
    }
    case 'shape': {
      const { x, y, w, h, shape, color, fill } = element.data
      // Only the background can be seen through; the outline stays opaque.
      const paint = {
        fill: fill ? SHAPE_COLORS[color].fill : 'none',
        fillOpacity: fill ? fillOpacityOf(element) / 100 : undefined,
        stroke: SHAPE_COLORS[color].stroke,
        strokeWidth: STROKE_WIDTH,
        strokeLinejoin: 'round' as const,
      }
      return (
        <>
          {shape === 'rectangle' && (
            <rect x={x} y={y} width={w} height={h} rx={6} {...paint} />
          )}
          {shape === 'ellipse' && (
            <ellipse
              cx={x + w / 2}
              cy={y + h / 2}
              rx={w / 2}
              ry={h / 2}
              {...paint}
            />
          )}
          {shape === 'diamond' && (
            <polygon
              points={`${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`}
              {...paint}
            />
          )}
          {layout && (
            <Lines layout={layout} centered color={shapeTextColor(element)} />
          )}
        </>
      )
    }
    case 'topic':
      return (
        <Topic element={element} hideText={hideText} depth={0} color="ink" />
      )
    case 'text':
      return (
        layout && (
          <Lines
            layout={layout}
            centered={false}
            color={INK_COLORS[element.data.color].stroke}
          />
        )
      )
  }
}

/**
 * An icon in its box. The whole box can be hit, not only the drawing. While the
 * drawing is on its way only the box is there; an icon the app does not know
 * is shown as a placeholder in the icon's colour.
 */
function Emoji({ element }: { element: EmojiElement }) {
  const { x, y, w, h, emoji } = element.data
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="transparent" />
      <EmojiPicture emoji={emoji} box={{ x, y, w, h }} />
    </>
  )
}

/** An emoji of the set drawn into a box, or a question mark where its file is missing. */
function EmojiPicture({
  emoji,
  box: { x, y, w, h },
}: {
  emoji: string
  box: { x: number; y: number; w: number; h: number }
}) {
  const body = useEmojiBody(emoji)
  return (
    <>
      {body === 'missing' ? (
        <svg x={x} y={y} width={w} height={h} viewBox="0 0 24 24">
          <path
            d={mdiHelpBoxOutline}
            fill={INK_COLORS.ink.stroke}
            fillOpacity={0.5}
          />
        </svg>
      ) : (
        body !== undefined && (
          // The body comes from the app's own emoji files, looked up by a
          // checked key (see `emoji.ts`), never from what a person typed.
          <svg
            x={x}
            y={y}
            width={w}
            height={h}
            viewBox={EMOJI_VIEWBOX}
            dangerouslySetInnerHTML={{ __html: body }}
          />
        )
      )}
    </>
  )
}

function Icon({ element }: { element: IconElement }) {
  const { x, y, w, h, icon, color } = element.data
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="transparent" />
      <IconPicture icon={icon} fill={ICON_COLORS[color]} box={{ x, y, w, h }} />
    </>
  )
}

/** An icon of the set drawn into a box in a colour, or a question mark where it is missing. */
function IconPicture({
  icon,
  fill,
  box: { x, y, w, h },
}: {
  icon: string
  fill: string
  box: { x: number; y: number; w: number; h: number }
}) {
  const path = useIconPath(icon)
  return (
    path !== undefined && (
      <svg x={x} y={y} width={w} height={h} viewBox="0 0 24 24">
        <path
          d={path === 'missing' ? mdiHelpBoxOutline : path}
          fill={fill}
          fillOpacity={path === 'missing' ? 0.5 : undefined}
        />
      </svg>
    )
  )
}

/** The mark before the text of a topic: its emoji, or its icon in the colour of its text on a filled centre and of its branch elsewhere. */
function TopicMarkPicture({
  data,
  fill,
}: {
  data: TopicElement['data']
  fill: string
}) {
  const box = markBox(data)
  return (
    <g data-slot="topic-mark" data-mark={data.emoji ?? data.icon}>
      {data.emoji !== undefined ? (
        <EmojiPicture emoji={data.emoji} box={box} />
      ) : (
        data.icon !== undefined && (
          <IconPicture icon={data.icon} fill={fill} box={box} />
        )
      )}
    </g>
  )
}

/** The light frame with an icon that stands in for a picture while it loads, or where it cannot be loaded. */
function ImagePlaceholder({ element }: { element: ImageElement }) {
  const { x, y, w, h } = element.data
  const icon = Math.min(48, w * 0.4, h * 0.4)
  return (
    <g data-slot="image-placeholder">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={4}
        fill="#e5e7eb"
        stroke="#9ca3af"
        strokeWidth={1}
      />
      <svg
        x={x + (w - icon) / 2}
        y={y + (h - icon) / 2}
        width={icon}
        height={icon}
        viewBox="0 0 24 24"
      >
        <path d={mdiImageOutline} fill="#6b7280" />
      </svg>
    </g>
  )
}

/**
 * A picture over its placeholder. `href` is where the file is: its address
 * on the board, or the file itself inside a picture of the board, which
 * cannot load anything. Without it the placeholder stays.
 */
function ImageBody({
  element,
  href,
}: {
  element: ImageElement
  href: string | null
}) {
  const [failed, setFailed] = useState<string | null>(null)
  const { x, y, w, h } = element.data
  return (
    <>
      <ImagePlaceholder element={element} />
      {href !== null && failed !== href && (
        <image
          href={href}
          x={x}
          y={y}
          width={w}
          height={h}
          preserveAspectRatio="none"
          onError={() => setFailed(href)}
        />
      )}
    </>
  )
}

/**
 * A video as the board shows it: its preview picture, filling the box, or a
 * dark placeholder with the provider's name; the frame at the top with its
 * title; and a play symbol in the middle. The player itself lies above the
 * board while somebody plays it; pictures of the board show this.
 */
function VideoBody({
  element,
  href,
}: {
  element: VideoElement
  href: string | null
}) {
  const [failed, setFailed] = useState<string | null>(null)
  const { x, y, w, h, title, provider } = element.data
  const frame = Math.min(VIDEO_FRAME, h / 3)
  const radius = Math.max(8, Math.min(32, w * 0.12, (h - frame) * 0.22))
  const cx = x + w / 2
  const cy = y + frame + (h - frame) / 2
  const pictured = href !== null && failed !== href
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={4} fill="#111827" />
      {pictured ? (
        <image
          href={href}
          x={x}
          y={y + frame}
          width={w}
          height={h - frame}
          preserveAspectRatio="xMidYMid slice"
          onError={() => setFailed(href)}
        />
      ) : (
        <text
          x={cx}
          y={cy + radius + 18}
          textAnchor="middle"
          fontFamily={FONT_FAMILY}
          fontSize={13}
          fill="#d1d5db"
        >
          {videoSourceName(provider)}
        </text>
      )}
      <svg x={x} y={y} width={w} height={frame} overflow="hidden">
        <rect width={w} height={frame} fill="#111827" />
        <text
          x={10}
          y={frame / 2}
          dominantBaseline="central"
          fontFamily={FONT_FAMILY}
          fontSize={Math.min(13, frame * 0.5)}
          fontWeight={600}
          fill="#f9fafb"
        >
          {title.trim() === '' ? videoSourceName(provider) : title}
        </text>
      </svg>
      <g data-slot="video-play">
        <circle cx={cx} cy={cy} r={radius} fill="#000000" fillOpacity={0.6} />
        <path
          d={`M ${cx - radius * 0.3} ${cy - radius * 0.42} L ${cx + radius * 0.45} ${cy} L ${cx - radius * 0.3} ${cy + radius * 0.42} Z`}
          fill="#ffffff"
        />
      </g>
    </>
  )
}

/**
 * One element as SVG, in board coordinates. A line is given the points it runs
 * through as a `pathKey`, because they depend on the elements it is attached to.
 * How a sticky note moves (popping in, lifted) is up to the styles in
 * index.css, chosen by the `data-motion` and `data-lifted` attributes. How an
 * element leaves is drawn by the canvas around it.
 */
export const ElementView = memo(function ElementView({
  element,
  path = '',
  hideText = false,
  entering = false,
  lifted = false,
  leaving = false,
  images,
  ink,
  topicDepth = 0,
  topicColor = 'ink',
  stack,
  table,
  moodKey = null,
  canVote = false,
}: {
  element: BoardElement
  /** For a mood meter: the key of the person's own slider, to ring it. */
  moodKey?: string | null
  /** For a mood meter: whether the person may answer, so that their slider shows before they do. */
  canVote?: boolean
  /** For a note in a stack: how deep it lies (0 on top) and how many notes the stack holds. */
  stack?: { depth: number; count: number }
  /** The points of a line, from `pathKey`. */
  path?: string
  /** While the text is being typed, a text field shows it in its place. */
  hideText?: boolean
  /** A sticky note that has just been placed. */
  entering?: boolean
  /** A sticky note that is being dragged. */
  lifted?: boolean
  /** Drawn while it leaves the board: it is no element any more and carries no `data-element`. */
  leaving?: boolean
  /**
   * For a picture of the board: the files of the images, by image id, as
   * data addresses. Where one is missing, the placeholder is drawn.
   */
  images?: ReadonlyMap<string, string>
  /** The ink of a sticky note, drawn inside it so that it moves and lifts with it: see `NoteInk`. */
  ink?: ReactNode
  /** For a topic of a mind map: how far it lies from the centre and the colour of its branch. */
  topicDepth?: number
  topicColor?: ShapeColor
  /** For a table: where its columns, rows and cells lie, with its notes. */
  table?: TableLayout
}) {
  const elementId = leaving ? undefined : element.id
  switch (element.type) {
    case 'topic':
      return (
        <g
          data-element={elementId}
          data-type="topic"
          data-depth={topicDepth}
          data-motion={entering ? 'enter' : undefined}
        >
          <Topic
            element={element}
            hideText={hideText}
            depth={topicDepth}
            color={topicColor}
          />
        </g>
      )
    case 'note':
    case 'shape':
    case 'text': {
      // Notes below the top of a stack show only their edges, down and to the right.
      const below = stack === undefined ? 0 : Math.min(stack.depth, STACK_EDGES)
      const box = (
        <g transform={turnOf(element)}>
          <Box element={element} hideText={hideText || below > 0} />
        </g>
      )
      return (
        <g
          data-element={elementId}
          data-type={element.type}
          data-motion={entering ? 'enter' : undefined}
          data-lifted={lifted ? '' : undefined}
          data-stack-depth={stack?.depth}
        >
          {below > 0 ? (
            <g
              transform={`translate(${below * STACK_EDGE} ${below * STACK_EDGE})`}
            >
              {box}
            </g>
          ) : (
            box
          )}
          {below === 0 && ink}
          {stack !== undefined &&
            stack.depth === 0 &&
            element.type === 'note' && (
              <StackCount note={element} count={stack.count} />
            )}
        </g>
      )
    }
    case 'todo':
      return (
        <g data-element={elementId} data-type="todo">
          <TodoBody element={element} hideText={hideText} />
        </g>
      )
    case 'icon':
      return (
        <g
          data-element={elementId}
          data-type="icon"
          data-icon={element.data.icon}
        >
          <g transform={turnOf(element)}>
            <Icon element={element} />
          </g>
        </g>
      )
    case 'parking':
      return (
        <g data-element={elementId} data-type="parking">
          <ParkingBody element={element} hideText={hideText} />
        </g>
      )
    case 'room':
      return (
        <g data-element={elementId} data-type="room">
          <RoomBody element={element} hideText={hideText} />
        </g>
      )
    case 'table':
      return (
        <g data-element={elementId} data-type="table">
          <TableBody
            element={element}
            layout={table ?? tableLayout(element, [])}
            hideText={hideText}
          />
        </g>
      )
    case 'timeline':
      return (
        <g data-element={elementId} data-type="timeline">
          <TimelineBody element={element} hideText={hideText} />
        </g>
      )
    case 'pad':
      return (
        <g data-element={elementId} data-type="pad">
          <PadBody element={element} />
        </g>
      )
    case 'dotpool':
      return (
        <g data-element={elementId} data-type="dotpool">
          <DotPoolBody element={element} />
        </g>
      )
    case 'mood':
      return (
        <g
          data-element={elementId}
          data-type="mood"
          data-named={element.data.named === true ? '' : undefined}
        >
          <MoodBody element={element} mine={moodKey} canVote={canVote} />
        </g>
      )
    case 'dot':
      return (
        <g
          data-element={elementId}
          data-type="dot"
          data-named={element.data.name === undefined ? undefined : ''}
        >
          <DotBody element={element} />
        </g>
      )
    case 'inbox':
      return (
        <g data-element={elementId} data-type="inbox">
          <InboxBody element={element} hideText={hideText} />
        </g>
      )
    case 'emoji':
      return (
        <g
          data-element={elementId}
          data-type="emoji"
          data-emoji={element.data.emoji}
        >
          <g transform={turnOf(element)}>
            <Emoji element={element} />
          </g>
        </g>
      )
    case 'image': {
      const href =
        images === undefined
          ? imageUrl(element.data.image)
          : (images.get(element.data.image) ?? null)
      return (
        <g data-element={elementId} data-type="image">
          <g transform={turnOf(element)}>
            <ImageBody element={element} href={href} />
          </g>
        </g>
      )
    }
    case 'video': {
      const image = element.data.image
      const href =
        image === null
          ? null
          : images === undefined
            ? imageUrl(image)
            : (images.get(image) ?? null)
      return (
        <g
          data-element={elementId}
          data-type="video"
          data-provider={element.data.provider}
        >
          <VideoBody element={element} href={href} />
        </g>
      )
    }
    case 'timer':
      return (
        <g
          data-element={element.id}
          data-type="timer"
          data-mode={element.data.mode}
        >
          <TimerBody element={element} />
        </g>
      )
    case 'pen': {
      const { points, color, width, highlight, pressures } = element.data
      if (pressures !== undefined && hasPressures(element.data)) {
        return (
          <path
            data-element={elementId}
            data-type="pen"
            data-pressure=""
            d={strokeOutline(points, pressures, width)}
            fill={INK_COLORS[color].stroke}
            fillOpacity={highlight === true ? HIGHLIGHT_OPACITY : undefined}
          />
        )
      }
      return (
        <path
          data-element={elementId}
          data-type="pen"
          d={strokePath(points)}
          fill="none"
          stroke={INK_COLORS[color].stroke}
          strokeOpacity={highlight === true ? HIGHLIGHT_OPACITY : undefined}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )
    }
    case 'line': {
      const { color, width } = element.data
      const stroke = INK_COLORS[color].stroke
      const points = fromPathKey(path)
      if (points.length < 2) {
        return <g data-element={elementId} data-type="line" />
      }
      const first = points[0]
      const second = points[1]
      const last = points[points.length - 1]
      const beforeLast = points[points.length - 2]
      const length = pathLength(points)
      const startKind = headOf(element, 'start')
      const endKind = headOf(element, 'end')
      const startHead =
        length > 0 && startKind !== 'none'
          ? headShape(startKind, second, first, width)
          : null
      const endHead =
        length > 0 && endKind !== 'none'
          ? headShape(endKind, beforeLast, last, width)
          : null
      // The stroke ends inside a head, so that it does not blunt the tip.
      // When the line is short, both heads share it.
      const share = startHead !== null && endHead !== null ? 2 : 1
      const drawn = trimmedPath(
        points,
        Math.min(length / share, startHead?.inset ?? 0),
        Math.min(length / share, endHead?.inset ?? 0),
      )
      const dash = dashOf(element)
      const label = hideText ? null : labelOnPath(points, element.data.label)
      return (
        <g data-element={elementId} data-type="line" data-dash={dash}>
          <path
            d={drawn
              .map(
                (point, index) =>
                  `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`,
              )
              .join('')}
            fill="none"
            stroke={stroke}
            strokeWidth={width}
            strokeDasharray={
              dash === 'dashed'
                ? `${4 * width} ${3 * width}`
                : dash === 'dotted'
                  ? `0 ${2 * width}`
                  : undefined
            }
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            [endHead, endKind, beforeLast, last] as const,
            [startHead, startKind, second, first] as const,
          ].map(([head, kind, from, tip]) =>
            head === null ? null : kind === 'arrow' ? (
              // The arrow of before keeps its polygon, which tests and old pictures rely on.
              <polygon
                key={tip === first ? 'start' : 'end'}
                data-head={kind}
                points={arrowHead(from, tip, width)}
                fill={stroke}
                stroke={stroke}
                strokeWidth={1}
                strokeLinejoin="round"
              />
            ) : (
              <path
                key={tip === first ? 'start' : 'end'}
                data-head={kind}
                d={head.d}
                fill={head.filled ? stroke : 'none'}
                stroke={stroke}
                strokeWidth={head.filled ? 1 : width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ),
          )}
          {label !== null && (
            <g data-label="">
              <rect
                x={label.box.x}
                y={label.box.y}
                width={label.box.w}
                height={label.box.h}
                rx={4}
                style={{ fill: LINE_LABEL_BACKGROUND }}
              />
              <text
                fontFamily={FONT_FAMILY}
                fontSize={LINE_LABEL_SIZE}
                fill={stroke}
                textAnchor="middle"
                style={{ whiteSpace: 'pre' }}
              >
                {label.lines.map((row, index) => (
                  <tspan
                    key={index}
                    x={label.center.x}
                    y={
                      label.box.y +
                      LINE_LABEL_PADDING +
                      index * LINE_LABEL_SIZE * LINE_HEIGHT +
                      LINE_LABEL_SIZE * BASELINE
                    }
                  >
                    {row}
                  </tspan>
                ))}
              </text>
            </g>
          )}
        </g>
      )
    }
  }
})

/**
 * The ink of a sticky note: its strokes, hidden outside the note's paper. What is
 * hidden stays in the strokes and shows again when the note grows over it.
 * `idPrefix` keeps the clips of the board and of a picture of it apart.
 */
export function NoteInk({
  note,
  idPrefix,
  children,
}: {
  note: NoteElement
  idPrefix: string
  children: ReactNode
}) {
  const id = `${idPrefix}${note.id.replace(/[^\w-]/g, '_')}`
  const { x, y, w, h } = note.data
  return (
    <g data-ink={note.id}>
      <clipPath id={id}>
        <path d={notePaper(x, y, w, h)} transform={turnOf(note)} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  )
}

/** The name of the guest who sent a note, small at its bottom. */
function GuestName({
  id,
  box,
  name,
}: {
  id: string
  box: { x: number; y: number; w: number; h: number }
  name: string
}) {
  const inset = 10
  return (
    <>
      <clipPath id={`guest-${id}`}>
        <rect
          x={box.x + inset}
          y={box.y}
          width={box.w - 2 * inset}
          height={box.h}
        />
      </clipPath>
      <text
        data-slot="guest-name"
        clipPath={`url(#guest-${id})`}
        x={box.x + inset}
        y={box.y + box.h - inset}
        fontFamily={FONT_FAMILY}
        fontSize={11}
        fill={TEXT_COLOR}
        fillOpacity={0.6}
        style={{ whiteSpace: 'pre' }}
      >
        {name}
      </text>
    </>
  )
}

/**
 * The frame, the label and the landing zone of a note inbox. The QR code, the
 * state and the buttons lie above the board in an overlay, and so are not in
 * pictures of the board, which would keep a link after it was closed.
 */
function InboxBody({
  element,
  hideText,
}: {
  element: InboxElement
  hideText: boolean
}) {
  const { x, y, w, h, color, label } = element.data
  const { stroke, fill } = SHAPE_COLORS[color]
  const at = inboxLabelBox(element)
  const zone = zoneBox(element)
  const code = qrBox(element)
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={16}
        fill={fill}
        fillOpacity={0.12}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
      <rect
        x={code.x}
        y={code.y}
        width={code.w}
        height={code.h}
        rx={8}
        fill="#ffffff"
        stroke={stroke}
        strokeOpacity={0.4}
        strokeWidth={1}
      />
      <rect
        data-slot="landing-zone"
        x={zone.x}
        y={zone.y}
        width={zone.w}
        height={zone.h}
        rx={10}
        fill="none"
        stroke={stroke}
        strokeOpacity={0.5}
        strokeWidth={STROKE_WIDTH}
        strokeDasharray="10 6"
      />
      <clipPath id={`inbox-label-${element.id}`}>
        <rect x={at.x} y={at.y} width={at.w} height={at.h} />
      </clipPath>
      {!hideText && (
        <text
          clipPath={`url(#inbox-label-${element.id})`}
          x={at.x}
          y={at.y + at.h / 2}
          dominantBaseline="central"
          fontFamily={FONT_FAMILY}
          fontSize={INBOX_LABEL_SIZE}
          fontWeight={600}
          fill={TEXT_COLOR}
          style={{ whiteSpace: 'pre' }}
        >
          {label}
        </text>
      )}
    </>
  )
}

/**
 * The box and the label of a parking lot. Who is parked, the count and the
 * buttons lie above the board in an overlay, and so are not in pictures.
 */
function ParkingBody({
  element,
  hideText,
}: {
  element: ParkingElement
  hideText: boolean
}) {
  const { x, y, w, h, color, label } = element.data
  const at = labelBox(element)
  const sign = signBox(element)
  const bay = bayBox(element)
  const accent = parkingAccent(element)
  const background = shapeBackground(color, 20)
  return (
    <>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={h}
        rx={PARKING_RADIUS}
        fill="rgb(17 24 39 / 0.14)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={PARKING_RADIUS}
        fill={`rgb(${background.map(Math.round).join(' ')})`}
      />
      {bay.h > 0 && (
        <rect
          data-slot="parking-bay"
          x={bay.x}
          y={bay.y}
          width={bay.w}
          height={bay.h}
          rx={8}
          fill="#ffffff"
          fillOpacity={0.55}
          stroke={accent}
          strokeOpacity={0.45}
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
      )}
      <g data-slot="parking-sign">
        <rect
          x={sign.x}
          y={sign.y}
          width={sign.w}
          height={sign.h}
          rx={5}
          fill={accent}
        />
        <svg
          x={sign.x + 2}
          y={sign.y + 2}
          width={sign.w - 4}
          height={sign.h - 4}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d={mdiParking} fill="#ffffff" />
        </svg>
      </g>
      <clipPath id={`parking-label-${element.id}`}>
        <rect x={at.x} y={at.y} width={at.w} height={at.h} />
      </clipPath>
      {!hideText && (
        <text
          clipPath={`url(#parking-label-${element.id})`}
          x={at.x}
          y={at.y + at.h / 2}
          dominantBaseline="central"
          fontFamily={FONT_FAMILY}
          fontSize={PARKING_LABEL_SIZE}
          fontWeight={600}
          fill={TEXT_COLOR}
          style={{ whiteSpace: 'pre' }}
        >
          {label}
        </text>
      )}
    </>
  )
}

/** A room: a pale frame in its colour with its name at the top. It lies below everything. */
function RoomBody({
  element,
  hideText,
}: {
  element: RoomElement
  hideText: boolean
}) {
  const { x, y, w, h, color } = element.data
  const at = roomNameBox(element)
  const anonymous = element.data.anonymous === true
  const tint = overWhite(rgbOf(SHAPE_COLORS[color].fill), 0.1)
  const edge =
    color === 'white' ? SHAPE_COLORS.white.stroke : ICON_COLORS[color]
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={ROOM_RADIUS}
        fill={`rgb(${tint.map(Math.round).join(' ')})`}
        stroke={edge}
        strokeOpacity={0.55}
        strokeWidth={2}
        // An anonymous area has a dashed frame and the incognito mark before its name.
        strokeDasharray={anonymous ? '14 10' : undefined}
      />
      {anonymous && (
        <svg
          data-slot="area-mark"
          x={x + ROOM_PADDING}
          y={at.y}
          width={ROOM_NAME_SIZE}
          height={ROOM_NAME_SIZE}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d={mdiIncognito} fill={edge} />
        </svg>
      )}
      <clipPath id={`room-name-${element.id}`}>
        <rect x={at.x} y={at.y - 4} width={at.w} height={at.h + 8} />
      </clipPath>
      {!hideText && (
        <text
          data-slot="room-name"
          clipPath={`url(#room-name-${element.id})`}
          x={at.x}
          y={at.y + at.h / 2}
          dominantBaseline="central"
          fontFamily={FONT_FAMILY}
          fontSize={ROOM_NAME_SIZE}
          fontWeight={600}
          fill={element.data.label.trim() === '' ? '#6b7280' : TEXT_COLOR}
          style={{ whiteSpace: 'pre' }}
        >
          {roomName(element)}
        </text>
      )}
    </>
  )
}

/** How many notes a stack holds, on the top note's upper right corner. */
function StackCount({ note, count }: { note: NoteElement; count: number }) {
  const { x, y, w } = note.data
  const label = String(count)
  const r = label.length > 2 ? 14 : 11
  return (
    <g data-slot="stack-count" aria-hidden="true">
      <circle cx={x + w - 2} cy={y + 2} r={r} fill="#1f2937" />
      <text
        x={x + w - 2}
        y={y + 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={12}
        fontWeight={600}
        fill="#ffffff"
      >
        {label}
      </text>
    </g>
  )
}

/**
 * A note pad: the top sheet in the note colour, rounded as a note is, with the
 * edges of two more sheets below it, and the glued strip across its top in
 * a shade darker, with a grip in its middle. A dotted line marks where a sheet
 * tears off, and a faint plus on the sheet says that a note can be taken.
 */
function PadBody({ element }: { element: PadElement }) {
  const { x, y, w, h, color } = element.data
  const strip = stripHeight(element)
  const r = noteRadius(w, h)
  const grip = Math.min(strip / 2, 3)
  // A plus in the middle of the sheet says that a note can be taken from it.
  const hint = Math.min(32, (h - strip) / 3, w / 3)
  return (
    <>
      <path
        className="note-shadow"
        d={notePaper(x + 1, y + 3, w - 2, h + 2 * PAD_SHEET_EDGE)}
        fill="rgb(17 24 39 / 0.14)"
      />
      {[2, 1].map((depth) => (
        <g key={depth} data-pad-sheet={depth}>
          <path
            d={notePaper(x, y + depth * PAD_SHEET_EDGE, w, h)}
            fill={NOTE_COLORS[color]}
          />
          <path
            d={notePaper(x, y + depth * PAD_SHEET_EDGE, w, h)}
            fill={`rgb(17 24 39 / ${0.06 * depth})`}
          />
        </g>
      ))}
      <path
        d={notePaper(x, y, w, h)}
        fill={NOTE_COLORS[color]}
        className="note-paper"
      />
      <path
        d={`M${x} ${y + strip} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + strip} Z`}
        fill={NOTE_COLORS[color]}
        data-pad-strip=""
      />
      <path
        d={`M${x} ${y + strip} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + strip} Z`}
        fill="rgb(17 24 39 / 0.07)"
      />
      <g data-pad-grip="" fill="rgb(17 24 39 / 0.28)">
        {[-1, 0, 1].map((step) => (
          <circle
            key={step}
            cx={x + w / 2 + step * grip * 3}
            cy={y + strip / 2}
            r={grip / 2}
          />
        ))}
      </g>
      <line
        x1={x + r}
        y1={y + strip}
        x2={x + w - r}
        y2={y + strip}
        stroke="rgb(17 24 39 / 0.22)"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeDasharray="0 5"
      />
      <svg
        data-pad-hint=""
        x={x + w / 2 - hint / 2}
        y={y + strip + (h - strip) / 2 - hint / 2}
        width={hint}
        height={hint}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d={mdiPlus} fill="rgb(17 24 39 / 0.2)" />
      </svg>
    </>
  )
}

/** The edge of a dot pool's tray and the lines in it. */
const POOL_EDGE = 'rgb(17 24 39 / 0.18)'

/**
 * A dot pool: a light tray with a strip on top, which holds grip dots and a
 * mark for named (a person) or anonymous (a mask), and below it a pile of
 * three dots for each colour, the columns parted by faint lines.
 */
function DotPoolBody({ element }: { element: DotPoolElement }) {
  const { x, y, w, h, colors } = element.data
  const strip = poolStripHeight(element)
  const r = Math.min(12, w / 8, h / 8)
  const grip = Math.min(strip / 2, 3)
  const mark = Math.min(strip - 4, 16)
  const column = w / colors.length
  return (
    <>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={h}
        rx={r}
        fill="rgb(17 24 39 / 0.12)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="#f8fafc"
        stroke={POOL_EDGE}
        strokeWidth={1}
      />
      <path
        d={`M${x} ${y + strip} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + strip} Z`}
        fill="rgb(17 24 39 / 0.06)"
        data-pool-strip=""
      />
      <line
        x1={x}
        y1={y + strip}
        x2={x + w}
        y2={y + strip}
        stroke={POOL_EDGE}
        strokeWidth={1}
      />
      <g fill="rgb(17 24 39 / 0.28)">
        {[-1, 0, 1].map((step) => (
          <circle
            key={step}
            cx={x + w / 2 + step * grip * 3}
            cy={y + strip / 2}
            r={grip / 2}
          />
        ))}
      </g>
      {mark > 4 && (
        <svg
          data-pool-mark={element.data.named === true ? 'named' : 'anonymous'}
          x={x + w - mark - Math.max(4, r / 2)}
          y={y + strip / 2 - mark / 2}
          width={mark}
          height={mark}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d={element.data.named === true ? mdiAccountOutline : mdiIncognito}
            fill="rgb(17 24 39 / 0.45)"
          />
        </svg>
      )}
      {colors.slice(1).map((color, index) => (
        <line
          key={color}
          x1={x + column * (index + 1)}
          y1={y + strip + 6}
          x2={x + column * (index + 1)}
          y2={y + h - 6}
          stroke={POOL_EDGE}
          strokeWidth={1}
          strokeDasharray="3 4"
        />
      ))}
      {pilesOf(element).map((pile) => (
        <g key={pile.color} data-pool-pile={pile.color}>
          {pile.dots.map((dot, index) => (
            <g key={index}>
              <circle
                cx={dot.x}
                cy={dot.y + Math.max(1, dot.r / 8)}
                r={dot.r}
                fill="rgb(17 24 39 / 0.15)"
              />
              <circle
                cx={dot.x}
                cy={dot.y}
                r={dot.r}
                fill={ICON_COLORS[pile.color]}
                stroke={paletteEdge(pile.color)}
                strokeWidth={1}
              />
            </g>
          ))}
        </g>
      ))}
    </>
  )
}

/** Dark or white, whichever reads better on a dot of this colour. */
function dotTextColor(fill: string): string {
  const background = rgbOf(fill)
  return contrast(rgbOf('#ffffff'), background) >
    contrast(rgbOf(TEXT_COLOR), background)
    ? '#ffffff'
    : TEXT_COLOR
}

/** A voting dot: a round dot in its colour, with the initials of who placed it when it is named. */
function DotBody({ element }: { element: DotElement }) {
  const { x, y, w, h, color, name } = element.data
  const r = Math.min(w, h) / 2
  const cx = x + w / 2
  const cy = y + h / 2
  const fill = ICON_COLORS[color]
  return (
    <>
      {name !== undefined && <title>{name}</title>}
      <circle
        className="note-shadow"
        cx={cx}
        cy={cy + Math.max(1, r / 8)}
        r={r}
        fill="rgb(17 24 39 / 0.18)"
      />
      <circle
        cx={cx}
        cy={cy}
        r={r - 0.5}
        fill={fill}
        stroke={paletteEdge(color)}
        strokeWidth={1}
      />
      {name !== undefined && (
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={FONT_FAMILY}
          fontSize={r * 0.8}
          fontWeight={600}
          fill={dotTextColor(fill)}
          style={{ userSelect: 'none' }}
        >
          {initials(name)}
        </text>
      )}
    </>
  )
}

/** The colours along the scale of a mood meter, from sad to happy. */
const MOOD_SAD = '#ef4444'
const MOOD_MIDDLE = '#f5b301'
const MOOD_HAPPY = '#22a55e'
/** The ring around the person's own slider: the app's blue. */
const MOOD_MINE = '#2f5bea'

/**
 * A mood meter: a tray like a dot pool's, with a strip on top, and below it a
 * scale from red to green between a sad and a happy face. Sliders are white
 * knobs on it, the person's own with a blue ring; before they answer, it shows
 * dashed in the middle. A dark bar marks the average.
 */
function MoodBody({
  element,
  mine,
  canVote,
}: {
  element: MoodElement
  mine: string | null
  canVote: boolean
}) {
  const { x, y, w, h } = element.data
  const strip = moodStripHeight(element)
  const layout = moodLayout(element)
  const r = Math.min(12, w / 8, h / 8)
  const grip = Math.min(strip / 2, 3)
  const mark = Math.min(strip - 4, 16)
  const knobs = knobsOf(element, mine, layout)
  const average = moodAverage(element)
  const answered = knobs.some((knob) => knob.mine)
  const gradient = `mood-scale-${element.id}`
  const words = currentMessages().board.bar
  const { knob, thickness } = layout
  return (
    <>
      <defs>
        <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={MOOD_SAD} />
          <stop offset="0.5" stopColor={MOOD_MIDDLE} />
          <stop offset="1" stopColor={MOOD_HAPPY} />
        </linearGradient>
      </defs>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={h}
        rx={r}
        fill="rgb(17 24 39 / 0.12)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="#f8fafc"
        stroke={POOL_EDGE}
        strokeWidth={1}
      />
      <path
        d={`M${x} ${y + strip} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + strip} Z`}
        fill="rgb(17 24 39 / 0.06)"
        data-mood-strip=""
      />
      <line
        x1={x}
        y1={y + strip}
        x2={x + w}
        y2={y + strip}
        stroke={POOL_EDGE}
        strokeWidth={1}
      />
      <g fill="rgb(17 24 39 / 0.28)">
        {[-1, 0, 1].map((step) => (
          <circle
            key={step}
            cx={x + w / 2 + step * grip * 3}
            cy={y + strip / 2}
            r={grip / 2}
          />
        ))}
      </g>
      {mark > 4 && (
        <svg
          data-mood-mark={element.data.named === true ? 'named' : 'anonymous'}
          x={x + w - mark - Math.max(4, r / 2)}
          y={y + strip / 2 - mark / 2}
          width={mark}
          height={mark}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d={element.data.named === true ? mdiAccountOutline : mdiIncognito}
            fill="rgb(17 24 39 / 0.45)"
          />
        </svg>
      )}
      {(
        [
          [layout.sad, mdiEmoticonSadOutline, MOOD_SAD],
          [layout.happy, mdiEmoticonHappyOutline, MOOD_HAPPY],
        ] as const
      ).map(([at, icon, color]) => (
        <svg
          key={icon}
          x={at.x - layout.face}
          y={at.y - layout.face}
          width={layout.face * 2}
          height={layout.face * 2}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d={icon} fill={color} />
        </svg>
      ))}
      <rect
        data-mood-scale=""
        x={layout.left - thickness / 2}
        y={layout.y - thickness / 2}
        width={layout.right - layout.left + thickness}
        height={thickness}
        rx={thickness / 2}
        fill={`url(#${gradient})`}
      />
      {average !== null && (
        <line
          data-mood-average={average}
          x1={moodX(layout, average)}
          x2={moodX(layout, average)}
          y1={layout.y - knob * 1.6}
          y2={layout.y + knob * 1.6}
          stroke={TEXT_COLOR}
          strokeWidth={Math.max(1.5, knob / 5)}
          strokeLinecap="round"
        />
      )}
      {canVote && !answered && (
        <circle
          data-mood-knob="ghost"
          cx={moodX(layout, 50)}
          cy={layout.y}
          r={knob}
          fill="rgb(255 255 255 / 0.7)"
          stroke={MOOD_MINE}
          strokeWidth={Math.max(1.5, knob / 6)}
          strokeDasharray={`${knob / 3} ${knob / 4}`}
        >
          <title>{words.moodHint}</title>
        </circle>
      )}
      {knobs.map((one) => (
        <g
          key={one.key}
          data-mood-knob={one.mine ? 'mine' : ''}
          data-value={one.value}
        >
          {(one.mine || one.name !== undefined) && (
            <title>{one.mine ? words.moodMine : one.name}</title>
          )}
          <circle
            cx={one.x}
            cy={one.y + Math.max(1, knob / 8)}
            r={knob}
            fill="rgb(17 24 39 / 0.18)"
          />
          <circle
            cx={one.x}
            cy={one.y}
            r={knob - 0.5}
            fill="#ffffff"
            stroke={one.mine ? MOOD_MINE : 'rgb(17 24 39 / 0.45)'}
            strokeWidth={one.mine ? Math.max(2, knob / 5) : 1}
          />
          {one.name !== undefined && (
            <text
              x={one.x}
              y={one.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={FONT_FAMILY}
              fontSize={knob * 0.8}
              fontWeight={600}
              fill={TEXT_COLOR}
              style={{ userSelect: 'none' }}
            >
              {initials(one.name)}
            </text>
          )}
        </g>
      ))}
    </>
  )
}

const TABLE_RADIUS = 12
/** The app's blue, for the cells of a white table. */
const TABLE_PRIMARY = '#2f5bea'

/** The colour of a table's cells and counts: its colour, dark enough to stand out (3:1). */
function tableAccent(table: TableElement): string {
  const { color } = table.data
  return color === 'white' ? TABLE_PRIMARY : ICON_COLORS[color]
}

/**
 * A table, in the look of a parking lot: a card tinted in its colour with a
 * soft shadow, the names of the columns along the top with the number of
 * notes in each, the names of the rows at the left, and each cell a pale bay
 * with a dashed edge in the table's colour. The notes are elements of their
 * own, drawn above it.
 */
function TableBody({
  element,
  layout,
  hideText,
}: {
  element: TableElement
  layout: TableLayout
  hideText: boolean
}) {
  const { x, y, columns, rows, color } = element.data
  const { w, h } = layout
  const rowed = hasRows(element)
  const clip = `table-${element.id}`
  const accent = tableAccent(element)
  const background = shapeBackground(color, 20)
  const inset = TABLE_GAP / 2
  const counts = columnCounts(layout)
  return (
    <>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={h}
        rx={TABLE_RADIUS}
        fill="rgb(17 24 39 / 0.14)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={TABLE_RADIUS}
        fill={`rgb(${background.map(Math.round).join(' ')})`}
      />
      {layout.cells.map((cell) => (
        <rect
          key={`${cell.column}/${cell.row ?? ''}`}
          data-slot="table-cell"
          x={cell.box.x + inset}
          y={cell.box.y + inset}
          width={cell.box.w - 2 * inset}
          height={cell.box.h - 2 * inset}
          rx={8}
          fill="#ffffff"
          fillOpacity={0.55}
          stroke={accent}
          strokeOpacity={0.45}
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
      ))}
      {!hideText &&
        layout.columns.map((column, index) => {
          const count = counts.get(column.id) ?? 0
          const label = String(count)
          const chipW = countChipWidth(count)
          return (
            <g key={column.id}>
              <TableName
                id={`${clip}-c-${column.id}`}
                box={{
                  x: column.x + TABLE_GAP,
                  y,
                  w: COLUMN_WIDTH - 3 * TABLE_GAP - chipW,
                  h: TABLE_HEADER,
                }}
                name={columns[index]?.name ?? ''}
              />
              <g data-slot="table-count">
                <rect
                  x={column.x + COLUMN_WIDTH - TABLE_GAP - chipW}
                  y={y + TABLE_HEADER / 2 - 10}
                  width={chipW}
                  height={20}
                  rx={10}
                  fill="#ffffff"
                  fillOpacity={0.8}
                />
                <text
                  x={column.x + COLUMN_WIDTH - TABLE_GAP - chipW / 2}
                  y={y + TABLE_HEADER / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily={FONT_FAMILY}
                  fontSize={12}
                  fontWeight={600}
                  fill={accent}
                >
                  {label}
                </text>
              </g>
            </g>
          )
        })}
      {!hideText &&
        rowed &&
        layout.rows.map((row, index) => (
          <TableName
            key={row.id ?? index}
            id={`${clip}-r-${row.id}`}
            box={{
              x: x + TABLE_GAP,
              y: row.y + inset,
              w: ROW_NAME_WIDTH - 2 * TABLE_GAP,
              h: 40,
            }}
            name={rows[index]?.name ?? ''}
          />
        ))}
    </>
  )
}

function TableName({
  id,
  box,
  name,
}: {
  id: string
  box: { x: number; y: number; w: number; h: number }
  name: string
}) {
  return (
    <>
      <clipPath id={id}>
        <rect x={box.x} y={box.y} width={Math.max(box.w, 0)} height={box.h} />
      </clipPath>
      <text
        clipPath={`url(#${id})`}
        x={box.x}
        y={box.y + box.h / 2}
        dominantBaseline="central"
        fontFamily={FONT_FAMILY}
        fontSize={TABLE_NAME_SIZE}
        fontWeight={600}
        fill={TEXT_COLOR}
        style={{ whiteSpace: 'pre' }}
      >
        {name}
      </text>
    </>
  )
}

/** The red of today's line on a timeline. */
const TODAY = '#dc2626'
const TIMELINE_MUTED = '#4b5563'

/**
 * A timeline (#389): a card tinted in its colour, an axis with the units of its
 * scale and the larger units below them, faint lines down through the band of
 * notes, milestones as diamonds on the axis with their titles above, phases as
 * bars in lanes, and a red line on today. The notes are elements of their own.
 */
function TimelineBody({
  element,
  hideText,
}: {
  element: TimelineElement
  hideText: boolean
}) {
  // Drawn anew in the language shown when it changes.
  const t = useT()
  const { x, y, h, color } = element.data
  const layout = shownLayout(element)
  const w = layout.w
  const accent = color === 'white' ? TABLE_PRIMARY : ICON_COLORS[color]
  const background = shapeBackground(color, 20)
  const clip = `timeline-${element.id}`
  const today = dayOf(todayDate())
  const showToday = today >= layout.first && today <= layout.last
  const todayX = xOfDay(layout, today)
  const { axisY } = layout
  return (
    <>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={h}
        rx={TABLE_RADIUS}
        fill="rgb(17 24 39 / 0.14)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={TABLE_RADIUS}
        fill={`rgb(${background.map(Math.round).join(' ')})`}
      />
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={TABLE_RADIUS} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {layout.minor.map((unit, index) => (
          <line
            key={`grid-${index}`}
            x1={unit.x}
            x2={unit.x}
            y1={axisY}
            y2={y + h}
            stroke={accent}
            strokeOpacity={0.12}
            strokeWidth={1}
          />
        ))}
        {layout.phases.map((phase) => (
          <g key={phase.id} data-slot="timeline-phase" data-phase={phase.id}>
            <rect
              x={phase.box.x + 1}
              y={phase.box.y}
              width={Math.max(phase.box.w - 2, 2)}
              height={phase.box.h}
              rx={6}
              fill={accent}
              fillOpacity={0.22}
              stroke={accent}
              strokeWidth={1.5}
            />
            {!hideText && (
              <svg
                x={phase.box.x + 8}
                y={phase.box.y}
                width={Math.max(phase.box.w - 16, 0)}
                height={phase.box.h}
                overflow="hidden"
              >
                <text
                  x={0}
                  y={phase.box.h / 2}
                  dominantBaseline="central"
                  fontFamily={FONT_FAMILY}
                  fontSize={13}
                  fontWeight={600}
                  fill={TEXT_COLOR}
                  style={{ whiteSpace: 'pre' }}
                >
                  {phase.title}
                </text>
              </svg>
            )}
          </g>
        ))}
      </g>
      <line
        x1={layout.axisLeft}
        x2={layout.axisRight}
        y1={axisY}
        y2={axisY}
        stroke={accent}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {layout.minor.map((unit, index) => (
        <g key={`minor-${index}`}>
          <line
            x1={unit.x}
            x2={unit.x}
            y1={axisY}
            y2={axisY + 8}
            stroke={accent}
            strokeWidth={1.5}
          />
          {!hideText && unit.w >= unit.label.length * 7 + 6 && (
            <text
              x={unit.x + unit.w / 2}
              y={axisY + 20}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={FONT_FAMILY}
              fontSize={12}
              fill={TIMELINE_MUTED}
            >
              {unit.label}
            </text>
          )}
        </g>
      ))}
      {layout.major.map((unit, index) => (
        <g key={`major-${index}`}>
          <line
            x1={unit.x}
            x2={unit.x}
            y1={axisY - 6}
            y2={axisY + 52}
            stroke={accent}
            strokeOpacity={0.5}
            strokeWidth={1.5}
          />
          {!hideText && (
            <svg
              x={unit.x + 5}
              y={axisY + 32}
              width={Math.max(unit.w - 8, 0)}
              height={20}
              overflow="hidden"
            >
              <text
                x={0}
                y={10}
                dominantBaseline="central"
                fontFamily={FONT_FAMILY}
                fontSize={12}
                fontWeight={600}
                fill={TEXT_COLOR}
                style={{ whiteSpace: 'pre' }}
              >
                {unit.label}
              </text>
            </svg>
          )}
        </g>
      ))}
      {layout.milestones.map((milestone) => (
        <g
          key={milestone.id}
          data-slot="timeline-milestone"
          data-milestone={milestone.id}
        >
          <line
            x1={milestone.x}
            x2={milestone.x}
            y1={milestone.label.y + milestone.label.h}
            y2={axisY}
            stroke={accent}
            strokeWidth={1.5}
          />
          <rect
            x={milestone.label.x}
            y={milestone.label.y}
            width={milestone.label.w}
            height={milestone.label.h}
            rx={milestone.label.h / 2}
            fill="#ffffff"
            stroke={accent}
            strokeWidth={1.5}
          />
          {!hideText && (
            <svg
              x={milestone.label.x + 10}
              y={milestone.label.y}
              width={Math.max(milestone.label.w - 20, 0)}
              height={milestone.label.h}
              overflow="hidden"
            >
              <text
                x={(milestone.label.w - 20) / 2}
                y={milestone.label.h / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={FONT_FAMILY}
                fontSize={13}
                fontWeight={600}
                fill={TEXT_COLOR}
                style={{ whiteSpace: 'pre' }}
              >
                {milestone.title}
              </text>
            </svg>
          )}
          <rect
            x={milestone.x - 7}
            y={axisY - 7}
            width={14}
            height={14}
            transform={`rotate(45 ${milestone.x} ${axisY})`}
            fill={accent}
            stroke="#ffffff"
            strokeWidth={2}
          />
        </g>
      ))}
      {showToday && (
        <g data-slot="timeline-today">
          <line
            x1={todayX}
            x2={todayX}
            y1={y + 18}
            y2={y + h - 6}
            stroke={TODAY}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          {!hideText && (
            <text
              x={todayX}
              y={y + 10}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={FONT_FAMILY}
              fontSize={11}
              fontWeight={700}
              fill={TODAY}
            >
              {t.board.timeline.today}
            </text>
          )}
        </g>
      )}
    </>
  )
}
