import type { TableControl } from './tableLayout'

const NAMES: Record<TableControl['kind'], string> = {
  'add-column': 'Add a column',
  'add-row': 'Add a row',
  'remove-column': 'Remove this column',
  'remove-row': 'Remove this row',
}

/**
 * The plus and minus buttons of a selected table, drawn in pixels of the
 * screen and hit by the canvas, like the controls of mind-map topics.
 */
export function TableControls({
  controls,
}: {
  controls: readonly TableControl[]
}) {
  return (
    <g data-slot="table-controls">
      {controls.map((control) => {
        const { x, y } = control.at
        const plus = control.kind.startsWith('add')
        const arm = control.radius * 0.5
        return (
          <g
            key={`${control.kind}-${control.part ?? control.table}`}
            data-table-control={control.kind}
            data-part={control.part}
            style={{ cursor: 'pointer' }}
          >
            <title>{NAMES[control.kind]}</title>
            <circle
              cx={x}
              cy={y}
              r={control.radius}
              fill="#ffffff"
              className="stroke-primary"
              strokeWidth={1.5}
            />
            <path
              d={
                plus
                  ? `M${x - arm} ${y}H${x + arm}M${x} ${y - arm}V${y + arm}`
                  : `M${x - arm} ${y}H${x + arm}`
              }
              className="stroke-primary"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </g>
        )
      })}
    </g>
  )
}
