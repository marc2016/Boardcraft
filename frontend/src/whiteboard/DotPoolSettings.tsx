import { mdiCogOutline } from '@mdi/js'

import { useT } from '@/i18n/LanguageContext'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { MAX_POOL_COLORS, setPoolNamed, togglePoolColor } from './dots'
import { IconButton } from './Island'
import {
  COLOR_NAMES,
  ICON_COLORS,
  ICON_FIELDS,
  paletteEdge,
  type DotPoolElement,
} from './model'

/**
 * "Dot pool settings" in the bar at the selection: which colours one pool
 * offers, as fields that are switched on and off, and whether its dots carry
 * names. Each change is one step that undo reverts; the popover stays open.
 */
export function DotPoolSettings({ pool }: { pool: DotPoolElement }) {
  const t = useT()
  const { store } = useBoard()
  const coarse = useMediaQuery('(pointer: coarse)')
  const { colors } = pool.data
  const named = pool.data.named === true
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton icon={mdiCogOutline} name={t.board.bar.dotPool} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t.board.bar.dotPool}
        data-slot="dot-pool-settings"
        className="grid w-max max-w-[calc(100vw-1rem)] gap-4"
      >
        <div className="grid gap-2">
          <div
            id="dot-pool-colours"
            className="text-sm leading-none font-medium"
          >
            {t.board.bar.dotColours}
          </div>
          <div
            role="group"
            aria-labelledby="dot-pool-colours"
            aria-describedby="dot-pool-colours-hint"
            className="grid gap-2"
            style={{ gridTemplateColumns: 'repeat(5, min-content)' }}
          >
            {ICON_FIELDS.map((color) => {
              const on = colors.includes(color)
              const disabled =
                (on && colors.length === 1) ||
                (!on && colors.length >= MAX_POOL_COLORS)
              return (
                <button
                  key={color}
                  type="button"
                  aria-pressed={on}
                  aria-label={COLOR_NAMES[color]}
                  title={COLOR_NAMES[color]}
                  disabled={disabled}
                  onClick={() => togglePoolColor(store, color)}
                  className={cn(
                    'relative rounded-md p-0.5 focus-ring disabled:cursor-not-allowed',
                    on ? 'ring-2 ring-primary' : 'disabled:opacity-40',
                    coarse ? 'size-11' : 'size-8',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="block size-full rounded-full border-2"
                    style={{
                      backgroundColor: ICON_COLORS[color],
                      borderColor: paletteEdge(color),
                    }}
                  />
                </button>
              )
            })}
          </div>
          <p
            id="dot-pool-colours-hint"
            className="text-xs text-muted-foreground"
          >
            {t.board.bar.dotColoursHint}
          </p>
        </div>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="dot-pool-named">{t.board.bar.dotNames}</Label>
            <Switch
              id="dot-pool-named"
              checked={named}
              aria-describedby="dot-pool-named-hint"
              onCheckedChange={(next) => setPoolNamed(store, next)}
            />
          </div>
          <p
            id="dot-pool-named-hint"
            className="max-w-64 text-xs text-muted-foreground"
          >
            {named ? t.board.bar.dotNamesOn : t.board.bar.dotNamesOff}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}
