/**
 * The picker of the tool "Emoji and icons": one frame with a tab per source.
 * Each tab has a search, the categories of its set, the ones used last on the
 * device, and a row below the grid (the skin tone of emoji, the colour of
 * icons). A choice is placed with a click on the board, or dragged from the
 * picker onto the board.
 *
 * The frame itself (`PickerFrame`) knows nothing of emoji or icons: the
 * sources (`useEmojiSource`, `useIconSource`) bring their list, search, cells
 * and row. Reactions use the frame with the emoji source alone.
 *
 * Loaded on its own, the first time the tool is chosen.
 */

import { useT } from '@/i18n/LanguageContext'
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

import { cn } from '@/lib/utils'

import { gridPlacement, placeEmoji } from './actions'
import { useBoard } from './BoardContext'
import type { PickerTab } from './emojiChoice'
import { useEmojiSource } from './emojiSource'
import { Flyout, type Align } from './Flyout'
import { useIconSource } from './iconSource'
import { viewCenter } from './images'
import type { Edge } from './toolbarEdge'
import { useDragOut } from './useDragOut'

/** Cells per row of the grid, unless the frame fits them to its width. */
const COLUMNS = 6
/** The fewest cells per row when they follow the width. */
const MIN_COLUMNS = 4
/** The height of a row of cells and of a heading, in pixels; a cell is as wide. */
const ROW = 44
const HEADING = 28
/** Rows drawn beyond those in view, so that scrolling shows no gaps. */
const OVERSCAN = 3
/** Shown before the first scroll, until the list knows its height. */
const DEFAULT_VIEW = 264

/** What a tab of the picker brings: its list, its cells and its row. */
export interface PickerSource {
  tab: PickerTab
  /** The name of the tab. */
  title: string
  searchLabel: string
  /** The name of the list of cells. */
  listLabel: string
  loadingText: string
  failedText: string
  nothingText: string
  state: 'loading' | 'failed' | 'ready'
  categories: { name: string; at: number }[]
  /** The sections of the grid, each with the keys of its cells. */
  sections: (
    category: number,
    query: string,
  ) => { title: string; keys: string[] }[]
  label: (key: string) => string
  /** Draws a cell's content; `ghost` is the larger picture that follows a drag. */
  draw: (key: string, ghost: boolean) => ReactNode
  /** A darker cell, for what would not be seen on a light one. */
  dark?: (key: string) => boolean
  chosen: (key: string) => boolean
  choose: (key: string) => void
  /** Places the key where it is dropped on the board; without it nothing is dragged. */
  drop?: (key: string, point: { x: number; y: number }) => void
  footer: ReactNode
  hint: string
}

type Row =
  | { kind: 'heading'; text: string; top: number }
  | { kind: 'cells'; first: number; keys: string[]; top: number }

/** The rows of the grid: a heading for each section, then its cells in rows. */
function rowsOf(
  sections: { title: string; keys: string[] }[],
  columns: number,
) {
  const rows: Row[] = []
  const options: string[] = []
  let top = 0
  for (const section of sections) {
    if (section.keys.length === 0) {
      continue
    }
    rows.push({ kind: 'heading', text: section.title, top })
    top += HEADING
    for (let i = 0; i < section.keys.length; i += columns) {
      const keys = section.keys.slice(i, i + columns)
      rows.push({ kind: 'cells', first: options.length, keys, top })
      options.push(...keys)
      top += ROW
    }
  }
  return { rows, options, height: top }
}

function Option({
  id,
  value,
  source,
  active,
  onChoose,
}: {
  id: string
  value: string
  source: PickerSource
  active: boolean
  onChoose: () => void
}) {
  const drop = source.drop
  const { handlers, ghostView } = useDragOut(
    drop === undefined ? undefined : (point) => drop(value, point),
    source.draw(value, true),
  )
  const label = source.label(value)
  return (
    <>
      <div
        id={id}
        role="option"
        aria-label={label}
        aria-selected={source.chosen(value)}
        title={label}
        data-value={value}
        data-active={active || undefined}
        className={cn(
          'pressable flex h-11 min-w-11 cursor-pointer touch-none items-center justify-center rounded-md hover:bg-accent',
          'aria-selected:bg-accent aria-selected:shadow-[inset_0_0_0_2px_var(--primary)]',
          'data-active:outline-2 data-active:outline-offset-[-2px] data-active:outline-ring',
          source.dark?.(value) && 'bg-neutral-700 hover:bg-neutral-600',
        )}
        // The focus stays in the search field.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onChoose}
        {...handlers}
      >
        {source.draw(value, false)}
      </div>
      {ghostView}
    </>
  )
}

/**
 * The inside of the picker: the tabs (when there are several sources), the
 * search, the categories, the grid and the source's row.
 */
export function PickerFrame({
  sources,
  tab,
  onTab,
  onClose,
  initialQuery = '',
  onChosen,
  fit = false,
}: {
  sources: PickerSource[]
  tab: PickerTab
  onTab: (tab: PickerTab) => void
  /** Escape: the picker is closed. */
  onClose: () => void
  /** What the search starts with. */
  initialQuery?: string
  /** Called after the source chose a key, by click or Enter. */
  onChosen?: (key: string) => void
  /** As many cells per row as the list is wide enough for, instead of six. */
  fit?: boolean
}) {
  const t = useT()
  const source =
    sources.find((candidate) => candidate.tab === tab) ?? sources[0]
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState(-1)
  const [active, setActive] = useState(0)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewHeight, setViewHeight] = useState(DEFAULT_VIEW)
  const [fitted, setFitted] = useState(COLUMNS)
  const columns = fit ? fitted : COLUMNS
  const list = useRef<HTMLDivElement>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const ids = useId()

  // Letters typed before the picker was there, or while the focus was on the board, join the search.
  const [startedWith, setStartedWith] = useState(initialQuery)
  if (startedWith !== initialQuery) {
    setStartedWith(initialQuery)
    setQuery(initialQuery)
  }
  useEffect(() => {
    searchField.current?.focus()
  }, [initialQuery])

  const { rows, options, height } = useMemo(
    () =>
      source.state === 'ready'
        ? rowsOf(source.sections(category, query), columns)
        : rowsOf([], columns),
    [source, category, query, columns],
  )

  /** A new search, category or tab starts at the top. */
  function toTop() {
    setActive(0)
    setScrollTop(0)
    if (list.current !== null) {
      list.current.scrollTop = 0
    }
  }

  function switchTo(next: PickerTab) {
    if (next !== source.tab) {
      setCategory(-1)
      toTop()
      onTab(next)
    }
  }

  // The list's size decides which rows are in view and, with `fit`, how many cells a row has.
  useEffect(() => {
    const view = list.current
    if (view === null) {
      return
    }
    const measure = () => {
      if (view.clientHeight > 0) {
        setViewHeight(view.clientHeight)
      }
      if (fit && view.clientWidth > 0) {
        setFitted(Math.max(MIN_COLUMNS, Math.floor(view.clientWidth / ROW)))
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(view)
    return () => observer.disconnect()
  }, [source.state, fit])

  const activeKey = options[Math.min(active, options.length - 1)]

  function optionId(at: number) {
    return `${ids}-option-${at}`
  }

  /** Scrolls the list so that the option at `at` is in view. */
  function reveal(at: number) {
    const view = list.current
    const row = rows.find(
      (candidate) =>
        candidate.kind === 'cells' &&
        at >= candidate.first &&
        at < candidate.first + candidate.keys.length,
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

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const moves: Partial<Record<string, number>> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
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
    } else if (event.key === 'Enter' && activeKey !== undefined) {
      event.preventDefault()
      source.choose(activeKey)
      onChosen?.(activeKey)
    }
  }

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return
    }
    event.preventDefault()
    const at = sources.indexOf(source)
    const next =
      sources[
        (at + (event.key === 'ArrowRight' ? 1 : -1) + sources.length) %
          sources.length
      ]
    switchTo(next.tab)
    tabs.current
      ?.querySelector<HTMLElement>(`[data-tab="${next.tab}"]`)
      ?.focus()
  }

  const visible = rows.filter(
    (row) =>
      row.top + ROW >= scrollTop - OVERSCAN * ROW &&
      row.top <= scrollTop + viewHeight + OVERSCAN * ROW,
  )

  return (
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
      {sources.length > 1 && (
        <div
          ref={tabs}
          role="tablist"
          aria-label={t.board.picker.kind}
          className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5"
          onKeyDown={onTabKey}
        >
          {sources.map((candidate) => (
            <button
              key={candidate.tab}
              type="button"
              role="tab"
              data-tab={candidate.tab}
              aria-selected={candidate === source}
              aria-controls={`${ids}-list`}
              tabIndex={candidate === source ? 0 : -1}
              onClick={() => {
                switchTo(candidate.tab)
                searchField.current?.focus()
              }}
              className={cn(
                'pressable h-8 rounded-[calc(var(--radius)-4px)] text-sm text-muted-foreground outline-none focus-ring',
                'aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-sm',
              )}
            >
              {candidate.title}
            </button>
          ))}
        </div>
      )}
      <input
        ref={searchField}
        type="search"
        role="combobox"
        aria-label={source.searchLabel}
        aria-expanded
        aria-controls={`${ids}-list`}
        aria-autocomplete="list"
        aria-activedescendant={
          activeKey !== undefined
            ? optionId(Math.min(active, options.length - 1))
            : undefined
        }
        placeholder={source.searchLabel}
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
        aria-label={t.board.picker.category}
        value={category}
        onChange={(event) => {
          setCategory(Number(event.target.value))
          toTop()
        }}
        disabled={source.state !== 'ready'}
        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-ring"
      >
        <option value={-1}>{t.board.picker.allCategories}</option>
        {source.categories.map(({ name, at }) => (
          <option key={at} value={at}>
            {name}
          </option>
        ))}
      </select>
      <div
        ref={list}
        id={`${ids}-list`}
        role="listbox"
        aria-label={source.listLabel}
        className={cn(
          'relative overflow-y-auto overscroll-contain',
          // On a phone the islands above and below the picker stay uncovered, with the icon tab's colours too.
          fit
            ? 'h-[clamp(8rem,calc(100dvh-34rem),26rem)] sm:h-[clamp(8rem,calc(100dvh-24rem),26rem)]'
            : 'h-[min(16.5rem,30vh)]',
        )}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        {source.state === 'failed' ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">
            {source.failedText}
          </p>
        ) : source.state === 'loading' ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">
            {source.loadingText}
          </p>
        ) : options.length === 0 ? (
          <p role="status" className="px-1 py-2 text-sm text-muted-foreground">
            {source.nothingText}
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
                  className="absolute inset-x-0 grid"
                  // The columns share the row's width, so that no gap is left at its end.
                  style={{
                    top: row.top,
                    height: ROW,
                    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  }}
                >
                  {row.keys.map((key, offset) => (
                    <Option
                      key={key}
                      id={optionId(row.first + offset)}
                      value={key}
                      source={source}
                      active={row.first + offset === active}
                      onChoose={() => {
                        setActive(row.first + offset)
                        source.choose(key)
                        onChosen?.(key)
                      }}
                    />
                  ))}
                </div>
              ),
            )}
          </div>
        )}
      </div>
      {source.footer}
      <p className="px-1 text-xs text-muted-foreground" aria-live="polite">
        {source.hint}
      </p>
    </div>
  )
}

/** The picker of the tool "Emoji and icons", next to the toolbar. */
export default function GlyphPicker({
  edge,
  align,
  onClose,
}: {
  edge: Edge
  align?: Align
  /** Escape: the tool is put down and the focus goes back to it. */
  onClose: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const tab = store.emojiChoice.tab
  const emoji = useEmojiSource(tab === 'emoji')
  const icons = useIconSource(tab === 'icon')
  // Opened by typing a colon on the board: the choice goes at once where the pointer was.
  const search = store.glyphSearch
  return (
    <Flyout
      edge={edge}
      align={align}
      label={t.board.tools.icon}
      className="w-[28rem] max-w-[calc(100vw-1.5rem)] flex-col gap-2 p-2"
    >
      <PickerFrame
        // A new colon starts a new search, also when the picker is open already.
        key={search?.id ?? 0}
        fit
        sources={[emoji, icons]}
        tab={tab}
        onTab={(next) => store.setPickerTab(next)}
        onClose={onClose}
        initialQuery={search?.query}
        onChosen={
          search === null
            ? undefined
            : () => {
                if (store.emojiChosen === null) {
                  return
                }
                placeEmoji(
                  store,
                  store.lastPointer ?? viewCenter(store),
                  gridPlacement(store),
                )
                document
                  .querySelector<HTMLElement>('[data-board-canvas]')
                  ?.focus()
              }
        }
      />
    </Flyout>
  )
}
