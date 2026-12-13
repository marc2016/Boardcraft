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
} from '@mdi/js'

import { selectedPad, tearOffBeside } from './pads'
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

const ALIGNMENTS: { edge: AlignEdge; name: string; icon: string }[] = [
  { edge: 'left', name: 'Align left', icon: mdiAlignHorizontalLeft },
  {
    edge: 'centerX',
    name: 'Align horizontal centres',
    icon: mdiAlignHorizontalCenter,
  },
  { edge: 'right', name: 'Align right', icon: mdiAlignHorizontalRight },
  { edge: 'top', name: 'Align top', icon: mdiAlignVerticalTop },
  {
    edge: 'centerY',
    name: 'Align vertical centres',
    icon: mdiAlignVerticalCenter,
  },
  { edge: 'bottom', name: 'Align bottom', icon: mdiAlignVerticalBottom },
]

const DISTRIBUTIONS: { axis: Axis; name: string; icon: string }[] = [
  {
    axis: 'x',
    name: 'Distribute horizontally',
    icon: mdiDistributeHorizontalCenter,
  },
  {
    axis: 'y',
    name: 'Distribute vertically',
    icon: mdiDistributeVerticalCenter,
  },
]

/**
 * The menu of the selection, which a right click, a long press or the context-menu key opens where
 * the store says (`menuAt`). It hangs from an invisible anchor at that point.
 */
export function SelectionMenu() {
  const { store } = useBoard()
  const at = store.menuAt
  const onBoard = store.menuKind === 'board'
  const open =
    at !== null && store.canEdit && (onBoard || store.selection.length > 0)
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
        aria-label={onBoard ? 'Board' : 'Selection'}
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
              Select all
            </Item>
            <Item
              icon={mdiSelectionMultiple}
              onSelect={() => store.setMultiSelect(true)}
            >
              Select several
            </Item>
          </>
        ) : (
          <SelectionItems apple={apple} count={count} />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** What the menu offers for the selection. */
function SelectionItems({ apple, count }: { apple: boolean; count: number }) {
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
      {line !== null && (
        <>
          <Item
            icon={mdiTagTextOutline}
            keys="Enter"
            ariaKeys="Enter"
            onSelect={() => store.startEditing(line.id)}
          >
            Edit label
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
            Unpark all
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
        Duplicate
      </Item>
      {open && (
        <>
          <Item
            icon={mdiArrangeBringToFront}
            onSelect={() => bringToFront(store)}
          >
            Bring to front
          </Item>
          <Item icon={mdiArrangeSendToBack} onSelect={() => sendToBack(store)}>
            Send to back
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
            Connect with arrows
          </Item>
        </>
      )}
      {count >= 2 && (
        <>
          <DropdownMenuSeparator />
          {ALIGNMENTS.map(({ edge, name, icon }) => (
            <Item
              key={edge}
              icon={icon}
              onSelect={() => alignSelection(store, edge)}
            >
              {name}
            </Item>
          ))}
          <DropdownMenuSeparator />
          {DISTRIBUTIONS.map(({ axis, name, icon }) => (
            <Item
              key={axis}
              icon={icon}
              disabled={count < 3}
              onSelect={() => distributeSelection(store, axis)}
            >
              {name}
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
            Rotate 90°
          </Item>
          {selectionTurned(store) && (
            <Item icon={mdiRestore} onSelect={() => straightenSelection(store)}>
              Straighten
            </Item>
          )}
        </>
      )}
      {store.canEdit && selectedPad(store) !== undefined && (
        <>
          <DropdownMenuSeparator />
          <Item icon={mdiNotePlusOutline} onSelect={() => tearOffBeside(store)}>
            Tear off a note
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
              Stack
            </Item>
          )}
          {canSpread(store) && (
            <>
              <Item icon={mdiCardOutline} onSelect={() => takeTopNote(store)}>
                Take top note
              </Item>
              <Item
                icon={mdiViewColumnOutline}
                onSelect={() => spreadSelection(store, 'row')}
              >
                Spread into a row
              </Item>
              <Item
                icon={mdiViewGridOutline}
                onSelect={() => spreadSelection(store, 'grid')}
              >
                Spread into a grid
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
              Group
            </Item>
          )}
          {canUngroup(store) && (
            <Item
              icon={mdiUngroup}
              keys={apple ? '⇧⌘G' : 'Ctrl+Shift+G'}
              ariaKeys={apple ? 'Meta+Shift+G' : 'Control+Shift+G'}
              onSelect={() => ungroupSelection(store)}
            >
              Ungroup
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
        {locked ? 'Unlock' : 'Lock'}
      </Item>
      {open && (
        <>
          <Item
            icon={mdiTrashCanOutline}
            keys={apple ? '⌫' : 'Del'}
            ariaKeys="Delete"
            onSelect={() => deleteSelection(store)}
          >
            Delete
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
