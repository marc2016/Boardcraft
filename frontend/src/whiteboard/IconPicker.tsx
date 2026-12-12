/**
 * The picker of the icon tool: a search over the Material Design Icons, the
 * icons used last on the device, the categories of the set, and the colour of
 * the next icon. A chosen icon is placed with a click on the board, or dragged
 * from the picker onto the board.
 *
 * It is a frame with one source today, the icons. Emoji (#67) are meant to come
 * as a second source in the same frame.
 *
 * Loaded on its own, the first time the icon tool is chosen.
 */

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'

import { cn } from '@/lib/utils'

import { gridPlacement, placeIcon } from './actions'
import { useBoard } from './BoardContext'
import { Flyout } from './Flyout'
import { IconColors } from './IconPalette'
import { iconUrl } from './icons'
import {
  iconsIn,
  loadIconIndex,
  searchIcons,
  type IconIndex,
} from './iconSearch'
import { ICON_COLORS, type ShapeColor } from './model'
import { iconLabel } from './reading'
import type { Edge } from './toolbarEdge'
import { useDragOut } from './useDragOut'

/** Icons per row of the grid. */
const COLUMNS = 6
/** The height of a row of icons and of a heading, in pixels. */
const ROW = 44
const HEADING = 28
/** Rows drawn beyond those in view, so that scrolling shows no gaps. */
const OVERSCAN = 3
/** Shown before the first scroll, until the list knows its height. */
const DEFAULT_VIEW = 264

type Row =
  | { kind: 'heading'; text: string; top: number }
  | { kind: 'icons'; first: number; names: string[]; top: number }

/** The rows of the grid: a heading for each section, then its icons in rows. */
function rowsOf(sections: { title: string; names: string[] }[]) {
  const rows: Row[] = []
  const options: string[] = []
  let top = 0
  for (const section of sections) {
    if (section.names.length === 0) {
      continue
    }
    rows.push({ kind: 'heading', text: section.title, top })
    top += HEADING
    for (let i = 0; i < section.names.length; i += COLUMNS) {
      const names = section.names.slice(i, i + COLUMNS)
      rows.push({ kind: 'icons', first: options.length, names, top })
      options.push(...names)
      top += ROW
    }
  }
  return { rows, options, height: top }
}

/** An icon of the set in a colour, drawn by the browser from its file. */
function Glyph({
  name,
  color,
  className,
}: {
  name: string
  color: ShapeColor
  className?: string
}) {
  const mask = `url("${iconUrl(name)}") center / contain no-repeat`
  return (
    <span
      aria-hidden="true"
      data-slot="icon-glyph"
      className={cn('block', className)}
      style={{
        backgroundColor: ICON_COLORS[color],
        mask,
        WebkitMask: mask,
      }}
    />
  )
}

function Option({
  id,
  name,
  color,
  active,
  chosen,
  onChoose,
  onDrop,
}: {
  id: string
  name: string
  color: ShapeColor
  active: boolean
  chosen: boolean
  onChoose: () => void
  onDrop: (point: { x: number; y: number }) => void
}) {
  const { handlers, ghostView } = useDragOut(
    onDrop,
    <Glyph name={name} color={color} className="size-12" />,
  )
  return (
    <>
      <div
        id={id}
        role="option"
        aria-label={iconLabel(name)}
        aria-selected={chosen}
        title={iconLabel(name)}
        data-icon={name}
        data-active={active || undefined}
        className={cn(
          'pressable flex size-11 shrink-0 cursor-pointer touch-none items-center justify-center rounded-md hover:bg-accent',
          'aria-selected:bg-accent aria-selected:shadow-[inset_0_0_0_2px_var(--primary)]',
          'data-active:outline-2 data-active:outline-offset-[-2px] data-active:outline-ring',
          color === 'white' && 'bg-neutral-700 hover:bg-neutral-600',
        )}
        // The focus stays in the search field.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onChoose}
        {...handlers}
      >
        <Glyph name={name} color={color} className="size-6" />
      </div>
      {ghostView}
    </>
  )
}

export default function IconPicker({
  edge,
  onClose,
}: {
  edge: Edge
  /** Escape: the tool is put down and the focus goes back to it. */
  onClose: () => void
}) {
  const { store } = useBoard()
  const [index, setIndex] = useState<IconIndex | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(-1)
  const [active, setActive] = useState(0)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewHeight, setViewHeight] = useState(DEFAULT_VIEW)
  const list = useRef<HTMLDivElement>(null)
  const ids = useId()
  const color = store.iconChoice.color

  useEffect(() => {
    let current = true
    loadIconIndex().then(
      (loaded) => current && setIndex(loaded),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [])

  const { rows, options, height } = useMemo(() => {
    if (index === null) {
      return rowsOf([])
    }
    const pool =
      category < 0 ? index : { ...index, icons: iconsIn(index, category) }
    if (query.trim() !== '') {
      return rowsOf([
        {
          title: 'Results',
          names: searchIcons(pool, query).map((entry) => entry.name),
        },
      ])
    }
    return rowsOf([
      {
        title: 'Recent',
        names: category < 0 ? store.iconChoice.recent : [],
      },
      {
        title: category < 0 ? 'All icons' : index.categories[category],
        names: pool.icons.map((entry) => entry.name),
      },
    ])
  }, [index, category, query, store.iconChoice.recent])

  const categories = useMemo(
    () =>
      index === null
        ? []
        : index.categories
            .map((name, at) => ({ name, at }))
            .sort((a, b) => a.name.localeCompare(b.name)),
    [index],
  )

  /** A new search or category starts at the top. */
  function toTop() {
    setActive(0)
    setScrollTop(0)
    if (list.current !== null) {
      list.current.scrollTop = 0
    }
  }

  useEffect(() => {
    const view = list.current
    if (view !== null && view.clientHeight > 0) {
      setViewHeight(view.clientHeight)
    }
  }, [index])

  const activeName = options[Math.min(active, options.length - 1)]

  function optionId(at: number) {
    return `${ids}-option-${at}`
  }

  /** Scrolls the list so that the option at `at` is in view. */
  function reveal(at: number) {
    const view = list.current
    const row = rows.find(
      (candidate) =>
        candidate.kind === 'icons' &&
        at >= candidate.first &&
        at < candidate.first + candidate.names.length,
    )
    if (view === null || row === undefined) {
      return
    }
    if (row.top < view.scrollTop) {
      view.scrollTop = row.top
    } else if (row.top + ROW > view.scrollTop + view.clientHeight) {
      view.scrollTop = row.top + ROW - view.clientHeight
    }
    setScrollTop(view.scrollTop)
  }

  function choose(name: string) {
    store.setIconName(name)
    store.announce(`${iconLabel(name)} chosen. Click on the board to place it.`)
  }

  function dropAt(name: string, point: { x: number; y: number }) {
    store.setIconName(name)
    placeIcon(store, store.toBoard(point), gridPlacement(store))
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const moves: Partial<Record<string, number>> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: COLUMNS,
      ArrowUp: -COLUMNS,
    }
    const move = moves[event.key]
    if (move !== undefined && options.length > 0) {
      // Left and right stay with the text while there is text to move in.
      if (
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        query !== ''
      ) {
        return
      }
      event.preventDefault()
      const next = Math.max(0, Math.min(options.length - 1, active + move))
      setActive(next)
      reveal(next)
    } else if (event.key === 'Enter' && activeName !== undefined) {
      event.preventDefault()
      choose(activeName)
    }
  }

  const visible = rows.filter(
    (row) =>
      row.top + ROW >= scrollTop - OVERSCAN * ROW &&
      row.top <= scrollTop + viewHeight + OVERSCAN * ROW,
  )

  return (
    <Flyout
      edge={edge}
      label="Icon"
      className="w-[17.5rem] max-w-[calc(100vw-1.5rem)] flex-col gap-2 p-2"
    >
      <div
        className="flex flex-col gap-2"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            // The board's own keys would put the tool down without giving the focus back.
            event.stopPropagation()
            onClose()
          }
        }}
      >
        <input
          type="search"
          role="combobox"
          aria-label="Search icons"
          aria-expanded
          aria-controls={`${ids}-list`}
          aria-autocomplete="list"
          aria-activedescendant={
            activeName !== undefined
              ? optionId(Math.min(active, options.length - 1))
              : undefined
          }
          placeholder="Search icons"
          // The picker opens to search: the person chose the tool for it.
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            toTop()
          }}
          onKeyDown={onKeyDown}
          className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus-ring"
        />
        <select
          aria-label="Category"
          value={category}
          onChange={(event) => {
            setCategory(Number(event.target.value))
            toTop()
          }}
          disabled={index === null}
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-ring"
        >
          <option value={-1}>All categories</option>
          {categories.map(({ name, at }) => (
            <option key={at} value={at}>
              {name}
            </option>
          ))}
        </select>
        <div
          ref={list}
          id={`${ids}-list`}
          role="listbox"
          aria-label="Icons"
          className="relative h-[min(16.5rem,30vh)] overflow-y-auto overscroll-contain"
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          {failed ? (
            <p className="px-1 py-2 text-sm text-muted-foreground">
              The icons could not be loaded.
            </p>
          ) : index === null ? (
            <p className="px-1 py-2 text-sm text-muted-foreground">
              Loading icons…
            </p>
          ) : options.length === 0 ? (
            <p
              role="status"
              className="px-1 py-2 text-sm text-muted-foreground"
            >
              No icon found
            </p>
          ) : (
            <div style={{ height }} className="relative">
              {visible.map((row) =>
                row.kind === 'heading' ? (
                  <div
                    key={`heading-${row.top}`}
                    role="presentation"
                    className="absolute inset-x-0 flex items-end px-1 pb-1 text-xs font-medium text-muted-foreground"
                    style={{ top: row.top, height: HEADING }}
                  >
                    {row.text}
                  </div>
                ) : (
                  <div
                    key={`row-${row.first}`}
                    role="presentation"
                    className="absolute inset-x-0 flex"
                    style={{ top: row.top, height: ROW }}
                  >
                    {row.names.map((name, offset) => (
                      <Option
                        key={name}
                        id={optionId(row.first + offset)}
                        name={name}
                        color={color}
                        active={row.first + offset === active}
                        chosen={store.iconName === name}
                        onChoose={() => {
                          setActive(row.first + offset)
                          choose(name)
                        }}
                        onDrop={(point) => dropAt(name, point)}
                      />
                    ))}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
        <IconColors
          label="Colour of the icon"
          value={color}
          onChange={(next) => store.setIconColor(next)}
          compact
        />
        <p className="px-1 text-xs text-muted-foreground" aria-live="polite">
          {store.iconName === null
            ? 'Choose an icon, then click on the board.'
            : `Click on the board to place “${iconLabel(store.iconName)}”.`}
        </p>
      </div>
    </Flyout>
  )
}
