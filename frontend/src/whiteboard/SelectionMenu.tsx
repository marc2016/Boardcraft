import { useT } from '@/i18n/LanguageContext'
import type { ReactNode } from 'react'
import {
  mdiAccountMultipleRemoveOutline,
  mdiCardMultipleOutline,
  mdiNotePlusOutline,
  mdiCardOutline,
  mdiViewColumnOutline,
  mdiViewGridOutline,
  mdiAlignHorizontalCenter,
  mdiAlignHorizontalLeft,
  mdiAlignHorizontalRight,
  mdiAlignVerticalBottom,
  mdiAlignVerticalCenter,
  mdiAlignVerticalTop,
  mdiArrangeBringToFront,
  mdiArrowRightThin,
  mdiBullseyeArrow,
  mdiArrangeSendToBack,
  mdiContentDuplicate,
  mdiDistributeHorizontalCenter,
  mdiDistributeVerticalCenter,
  mdiFormatRotate90,
  mdiGroup,
  mdiRestore,
  mdiUngroup,
  mdiLock,
  mdiLockOpenVariant,
  mdiTrashCanOutline,
  mdiSelectAll,
  mdiSelectionMultiple,
  mdiTagTextOutline,
  mdiPlusCircleOutline,
} from '@mdi/js'

import { selectedPad, tearOffBeside } from './pads'
import { selectedPool, takeDotBeside } from './dots'
import { Icon } from '@/components/Icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import {
  alignSelection,
  bringToFront,
  canConnect,
  connectSelection,
  deleteSelection,
  distributeSelection,
  duplicateSelection,
  lockSelection,
  participants,
  selectionLocked,
  unlocked,
  sendToBack,
  type AlignEdge,
  type Axis,
  selectAll,
} from './actions'
import {
  canSpread,
  canStack,
  spreadSelection,
  stackSelection,
  takeTopNote,
} from './stacks'
import {
  canGroup,
  canUngroup,
  groupSelection,
  ungroupSelection,
} from './groups'
import { selectedLot } from './parking'
import {
  canRotate,
  rotateSelection,
  selectionTurned,
  straightenSelection,
} from './rotation'
import { useBoard } from './BoardContext'
import { onApple } from './platform'

const ALIGNMENTS: { edge: AlignEdge; icon: string }[] = [
  { edge: 'left', icon: mdiAlignHorizontalLeft },
  {
    edge: 'centerX',
    icon: mdiAlignHorizontalCenter,
  },
  { edge: 'right', icon: mdiAlignHorizontalRight },
  { edge: 'top', icon: mdiAlignVerticalTop },
  {
    edge: 'centerY',
    icon: mdiAlignVerticalCenter,
  },
  { edge: 'bottom', icon: mdiAlignVerticalBottom },
]

const DISTRIBUTIONS: { axis: Axis; icon: string }[] = [
  {
    axis: 'x',
    icon: mdiDistributeHorizontalCenter,
  },
  {
    axis: 'y',
    icon: mdiDistributeVerticalCenter,
  },
]

/**
 * The menu of the selection, which a right click, a long press or the context-menu key opens where
 * the store says (`menuAt`). It hangs from an invisible anchor at that point.
 */
export function SelectionMenu() {
  const t = useT()
  const { store } = useBoard()
  const at = store.menuAt
  const onBoard = store.menuKind === 'board'
  // A viewer gets the menu of a selection only, with what changes nothing.
  const open =
    at !== null &&
    (store.canEdit
      ? onBoard || store.selection.length > 0
      : !onBoard && store.selection.length > 0)
  const count = participants(unlocked(store.selected()), store.scene).length
  const apple = onApple()

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          store.closeMenu()
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <span
          aria-hidden
          data-slot="selection-menu-anchor"
          className="pointer-events-none fixed size-px"
          style={{ left: at?.x ?? 0, top: at?.y ?? 0 }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={4}
        collisionPadding={8}
        aria-label={onBoard ? t.board.menu.board : t.board.menu.selection}
        aria-labelledby={undefined}
        data-slot="selection-menu"
        className="max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-60 overflow-y-auto"
        // The focus goes back to the board, not to the invisible anchor.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          // A label opened from the menu keeps the focus in its field.
          if (store.editing !== null) {
            return
          }
          document
            .querySelector<HTMLElement>('[data-board-canvas]')
            ?.focus({ preventScroll: true })
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {onBoard ? (
          <>
            <Item
              icon={mdiSelectAll}
              keys={apple ? '⌘A' : 'Ctrl+A'}
              ariaKeys={apple ? 'Meta+A' : 'Control+A'}
              onSelect={() => selectAll(store)}
            >
              {t.board.menu.selectAll}
            </Item>
            <Item
              icon={mdiSelectionMultiple}
              onSelect={() => store.setMultiSelect(true)}
            >
              {t.board.menu.selectSeveral}
            </Item>
          </>
        ) : store.canEdit ? (
          <SelectionItems apple={apple} count={count} />
        ) : (
          <HighlightItem />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** What the menu offers for the selection. */
function HighlightItem() {
  const t = useT()
  const { store } = useBoard()
  return (
    <Item
      icon={mdiBullseyeArrow}
      keys="⇧P"
      ariaKeys="Shift+P"
      onSelect={() => store.highlight(store.selection)}
    >
      {t.highlight.menu}
    </Item>
  )
}

function SelectionItems({ apple, count }: { apple: boolean; count: number }) {
  const t = useT()
  const { store } = useBoard()
  const lot = selectedLot(store)
  const locked = selectionLocked(store)
  const open = unlocked(store.selected()).length > 0
  const selected = store.selected()
  const line =
    selected.length === 1 && selected[0].type === 'line' && open
      ? selected[0]
      : null
  return (
    <>
      {/* First, so that it is in sight without scrolling a long menu on a small screen. */}
      <HighlightItem />
      <DropdownMenuSeparator />
      {line !== null && (
        <>
          <Item
            icon={mdiTagTextOutline}
            keys="Enter"
            ariaKeys="Enter"
            onSelect={() => store.startEditing(line.id)}
          >
            {t.board.menu.editLabel}
          </Item>
          <DropdownMenuSeparator />
        </>
      )}
      {lot !== null && (
        <>
          <Item
            icon={mdiAccountMultipleRemoveOutline}
            disabled={store.parkedIn(lot.id).length === 0}
            onSelect={() => store.unparkAll(lot.id)}
          >
            {t.board.menu.unparkAll}
          </Item>
          <DropdownMenuSeparator />
        </>
      )}
      <Item
        icon={mdiContentDuplicate}
        keys={apple ? '⌘D' : 'Ctrl+D'}
        ariaKeys={apple ? 'Meta+D' : 'Control+D'}
        onSelect={() => duplicateSelection(store)}
      >
        {t.board.menu.duplicate}
      </Item>
      {open && (
        <>
          <Item
            icon={mdiArrangeBringToFront}
            onSelect={() => bringToFront(store)}
          >
            {t.board.menu.toFront}
          </Item>
          <Item icon={mdiArrangeSendToBack} onSelect={() => sendToBack(store)}>
            {t.board.menu.toBack}
          </Item>
        </>
      )}
      {canConnect(store) && (
        <>
          <DropdownMenuSeparator />
          <Item
            icon={mdiArrowRightThin}
            onSelect={() => connectSelection(store)}
          >
            {t.board.menu.connect}
          </Item>
        </>
      )}
      {count >= 2 && (
        <>
          <DropdownMenuSeparator />
          {ALIGNMENTS.map(({ edge, icon }) => (
            <Item
              key={edge}
              icon={icon}
              onSelect={() => alignSelection(store, edge)}
            >
              {t.board.menu.align[edge]}
            </Item>
          ))}
          <DropdownMenuSeparator />
          {DISTRIBUTIONS.map(({ axis, icon }) => (
            <Item
              key={axis}
              icon={icon}
              disabled={count < 3}
              onSelect={() => distributeSelection(store, axis)}
            >
              {t.board.menu.distribute[axis]}
            </Item>
          ))}
        </>
      )}
      {canRotate(store) && (
        <>
          <DropdownMenuSeparator />
          <Item
            icon={mdiFormatRotate90}
            onSelect={() => rotateSelection(store, 90)}
          >
            {t.board.menu.rotate}
          </Item>
          {selectionTurned(store) && (
            <Item icon={mdiRestore} onSelect={() => straightenSelection(store)}>
              {t.board.menu.straighten}
            </Item>
          )}
        </>
      )}
      {store.canEdit && selectedPad(store) !== undefined && (
        <>
          <DropdownMenuSeparator />
          <Item icon={mdiNotePlusOutline} onSelect={() => tearOffBeside(store)}>
            {t.board.menu.tearOff}
          </Item>
        </>
      )}
      {store.canEdit && selectedPool(store) !== undefined && (
        <>
          <DropdownMenuSeparator />
          <Item
            icon={mdiPlusCircleOutline}
            onSelect={() => takeDotBeside(store)}
          >
            {t.board.menu.takeDot}
          </Item>
        </>
      )}
      {(canStack(store) || canSpread(store)) && (
        <>
          <DropdownMenuSeparator />
          {canStack(store) && (
            <Item
              icon={mdiCardMultipleOutline}
              onSelect={() => stackSelection(store)}
            >
              {t.board.menu.stack}
            </Item>
          )}
          {canSpread(store) && (
            <>
              <Item icon={mdiCardOutline} onSelect={() => takeTopNote(store)}>
                {t.board.menu.takeTop}
              </Item>
              <Item
                icon={mdiViewColumnOutline}
                onSelect={() => spreadSelection(store, 'row')}
              >
                {t.board.menu.spreadRow}
              </Item>
              <Item
                icon={mdiViewGridOutline}
                onSelect={() => spreadSelection(store, 'grid')}
              >
                {t.board.menu.spreadGrid}
              </Item>
            </>
          )}
        </>
      )}
      {(canGroup(store) || canUngroup(store)) && (
        <>
          <DropdownMenuSeparator />
          {canGroup(store) && (
            <Item
              icon={mdiGroup}
              keys={apple ? '⌘G' : 'Ctrl+G'}
              ariaKeys={apple ? 'Meta+G' : 'Control+G'}
              onSelect={() => groupSelection(store)}
            >
              {t.board.menu.group}
            </Item>
          )}
          {canUngroup(store) && (
            <Item
              icon={mdiUngroup}
              keys={apple ? '⇧⌘G' : 'Ctrl+Shift+G'}
              ariaKeys={apple ? 'Meta+Shift+G' : 'Control+Shift+G'}
              onSelect={() => ungroupSelection(store)}
            >
              {t.board.menu.ungroup}
            </Item>
          )}
        </>
      )}
      <DropdownMenuSeparator />
      <Item
        icon={locked ? mdiLockOpenVariant : mdiLock}
        keys={apple ? '⇧⌘L' : 'Ctrl+Shift+L'}
        ariaKeys={apple ? 'Meta+Shift+L' : 'Control+Shift+L'}
        onSelect={() => lockSelection(store, !locked)}
      >
        {locked ? t.board.menu.unlock : t.board.menu.lock}
      </Item>
      {open && (
        <>
          <Item
            icon={mdiTrashCanOutline}
            keys={apple ? '⌫' : 'Del'}
            ariaKeys={t.board.menu.delete}
            onSelect={() => deleteSelection(store)}
          >
            {t.board.menu.delete}
          </Item>
        </>
      )}
    </>
  )
}

function Item({
  icon,
  keys,
  ariaKeys,
  disabled,
  onSelect,
  children,
}: {
  icon: string
  keys?: string
  ariaKeys?: string
  disabled?: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <DropdownMenuItem
      disabled={disabled}
      aria-keyshortcuts={ariaKeys}
      onSelect={onSelect}
    >
      <Icon path={icon} />
      {children}
      {keys !== undefined && (
        <DropdownMenuShortcut>{keys}</DropdownMenuShortcut>
      )}
    </DropdownMenuItem>
  )
}
