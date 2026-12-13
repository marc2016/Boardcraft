import { useT } from '@/i18n/LanguageContext'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { colorSelection } from './actions'
import { useBoard } from './BoardContext'
import {
  COLOR_NAMES,
  ICON_COLORS,
  paletteEdge,
  type IconElement,
  type ShapeColor,
  type TableElement,
  type TimerElement,
} from './model'

/** The colours of icons, in the order of the shape palette: the neutrals first, then around the circle. */
const ICON_FIELDS: readonly ShapeColor[] = [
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

/**
 * The fifteen colours of icons as fields to choose from, each in the colour an
 * icon is drawn in. The arrow keys choose a colour as they move to it.
 */
export function IconColors({
  label,
  value,
  onChange,
  compact = false,
}: {
  label: string
  /** The chosen colour, or '' when none is. */
  value: ShapeColor | ''
  onChange: (color: ShapeColor) => void
  /** Smaller fields in more columns, for the picker of the icon tool. */
  compact?: boolean
}) {
  const coarse = useMediaQuery('(pointer: coarse)')
  const columns = compact ? (coarse ? 6 : 8) : 5
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(color) => onChange(color as ShapeColor)}
      className={cn('grid', compact ? 'gap-1' : 'gap-2')}
      style={{ gridTemplateColumns: `repeat(${columns}, min-content)` }}
    >
      {ICON_FIELDS.map((color) => (
        <RadioGroupItem
          key={color}
          value={color}
          aria-label={COLOR_NAMES[color]}
          title={COLOR_NAMES[color]}
          className={cn(
            'p-0.5 data-[state=checked]:ring-2 data-[state=checked]:ring-primary',
            compact
              ? coarse
                ? 'size-10'
                : 'size-7'
              : coarse
                ? 'size-11'
                : 'size-8',
          )}
        >
          <span
            aria-hidden="true"
            className="block size-full rounded-[5px] border-2"
            style={{
              backgroundColor: ICON_COLORS[color],
              borderColor: paletteEdge(color),
            }}
          />
        </RadioGroupItem>
      ))}
    </RadioGroup>
  )
}

/** The palette of the selected icons, timers and tables. It stays open after a choice. */
export function IconPalette() {
  const t = useT()
  const { store } = useBoard()
  const icons = store
    .selected()
    .filter(
      (element): element is IconElement | TimerElement | TableElement =>
        element.type === 'icon' ||
        element.type === 'timer' ||
        element.type === 'table',
    )
  const first = icons[0]?.data.color
  const shared =
    first !== undefined && icons.every((icon) => icon.data.color === first)
      ? first
      : ''
  return (
    <IconColors
      label={t.board.bar.colour}
      value={shared}
      onChange={(color) => colorSelection(store, color)}
    />
  )
}
