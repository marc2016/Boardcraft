import { useT } from '@/i18n/LanguageContext'
import { useEffect, useRef } from 'react'

import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { fillSelection, setSelectionOpacity, unfillSelection } from './actions'
import { useBoard } from './BoardContext'
import {
  COLOR_NAMES,
  FILL_OPACITIES,
  SHAPE_COLORS,
  fillOpacityOf,
  paletteEdge,
  type FillOpacity,
  type ShapeColor,
  type ShapeElement,
} from './model'

const NO_FILL = 'none'

/** The fields of the palette, row by row: no fill and the neutrals first, then the colours around the circle. */
const FIELDS: readonly (ShapeColor | typeof NO_FILL)[] = [
  NO_FILL,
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

/** What the palette shows as chosen: the shared colour of the shapes, no fill, or nothing when they differ. */
function chosenField(shapes: readonly ShapeElement[]): string {
  if (shapes.every((shape) => !shape.data.fill)) {
    return NO_FILL
  }
  const first = shapes[0]
  return shapes.every(
    (shape) => shape.data.fill && shape.data.color === first.data.color,
  )
    ? first.data.color
    : ''
}

/**
 * The palette of the selected shapes: no fill or one of the fifteen colours,
 * and how opaque the background is. It stays open after a choice, so that the
 * colour and the opacity can be set in one go.
 */
export function ShapePalette() {
  const t = useT()
  const { store } = useBoard()
  const coarse = useMediaQuery('(pointer: coarse)')
  const shapes = store
    .selected()
    .filter((element): element is ShapeElement => element.type === 'shape')
  const filled = shapes.filter((shape) => shape.data.fill)
  const opacity = Math.max(
    ...(filled.length > 0 ? filled : shapes).map(fillOpacityOf),
  )

  // A drag of the slider across several steps is one step for undo.
  const sliding = useRef(false)
  const endSlide = () => {
    if (sliding.current) {
      sliding.current = false
      store.commit()
    }
  }
  // Closing the palette in the middle of a drag still ends the step.
  useEffect(
    () => () => {
      if (sliding.current) {
        sliding.current = false
        store.commit()
      }
    },
    [store],
  )

  return (
    <div className="flex w-max flex-col gap-3">
      <RadioGroup
        aria-label={t.board.island.background}
        value={chosenField(shapes)}
        onValueChange={(value) => {
          endSlide()
          if (value === NO_FILL) {
            unfillSelection(store)
          } else {
            fillSelection(store, value as ShapeColor)
          }
        }}
        // Room between the fields for the outline of the focus around the mark of the chosen one.
        className="grid grid-cols-4 gap-2"
      >
        {FIELDS.map((field) => (
          <RadioGroupItem
            key={field}
            value={field}
            aria-label={
              field === NO_FILL ? t.board.picker.noFill : COLOR_NAMES[field]
            }
            title={
              field === NO_FILL ? t.board.picker.noFill : COLOR_NAMES[field]
            }
            className={cn(
              'p-0.5 data-[state=checked]:ring-2 data-[state=checked]:ring-primary',
              coarse ? 'size-11' : 'size-8',
            )}
          >
            <Swatch field={field} />
          </RadioGroupItem>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-1.5 px-1 pb-0.5">
        <div className="flex items-baseline justify-between text-sm">
          <span id="shape-opacity-label" className="font-medium">
            {t.board.picker.opacity}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {opacity} %
          </span>
        </div>
        <Slider
          aria-label={t.board.picker.opacity}
          aria-valuetext={`${opacity} %`}
          min={FILL_OPACITIES[0]}
          max={FILL_OPACITIES[FILL_OPACITIES.length - 1]}
          step={20}
          value={[opacity]}
          disabled={filled.length === 0}
          onValueChange={([value]) => {
            if (!sliding.current) {
              sliding.current = true
              store.begin()
            }
            setSelectionOpacity(store, value as FillOpacity)
          }}
          // A key reports the commit before the change it commits: end the step after both.
          onValueCommit={() => queueMicrotask(endSlide)}
          onPointerUp={endSlide}
          onLostPointerCapture={endSlide}
        />
      </div>
    </div>
  )
}

function Swatch({ field }: { field: ShapeColor | typeof NO_FILL }) {
  if (field === NO_FILL) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-full rounded-[5px] border bg-white"
        style={{ borderColor: paletteEdge(null) }}
      >
        <line
          x1="4"
          y1="20"
          x2="20"
          y2="4"
          stroke="#dc2626"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  return (
    <span
      aria-hidden="true"
      className="block size-full rounded-[5px] border-2"
      style={{
        backgroundColor: SHAPE_COLORS[field].fill,
        borderColor: paletteEdge(field),
      }}
    />
  )
}
