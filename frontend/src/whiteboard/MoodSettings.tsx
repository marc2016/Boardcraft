import { mdiCogOutline } from '@mdi/js'

import { useT } from '@/i18n/LanguageContext'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import { MOOD_MAX, setMoodNamed } from './mood'
import { isLocked, type MoodElement } from './model'

/**
 * "Mood meter settings" in the bar at the selection: the person's own slider
 * as a slider control, for the keyboard and screen readers, taking it back,
 * whether sliders carry names, and taking all sliders back. A locked meter
 * still takes answers; its other settings are off.
 */
export function MoodSettings({ meter }: { meter: MoodElement }) {
  const t = useT()
  const { store } = useBoard()
  const own = store.ownVote(meter.id)
  const named = meter.data.named === true
  const locked = isLocked(meter)
  const value = own?.value ?? MOOD_MAX / 2
  const spoken =
    own === undefined
      ? t.board.bar.moodNotYet
      : `${own.value} ${t.board.bar.moodOf}`
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton icon={mdiCogOutline} name={t.board.bar.moodSettings} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t.board.bar.moodSettings}
        data-slot="mood-settings"
        className="grid w-72 max-w-[calc(100vw-1rem)] gap-4"
      >
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span id="mood-mine" className="text-sm leading-none font-medium">
              {t.board.bar.moodMine}
            </span>
            <span
              data-slot="mood-mine-value"
              className="text-xs text-muted-foreground"
            >
              {spoken}
            </span>
          </div>
          <Slider
            aria-label={t.board.bar.moodMine}
            aria-valuetext={spoken}
            min={0}
            max={MOOD_MAX}
            step={1}
            value={[value]}
            onValueChange={([next]) =>
              store.changeMood(meter.id, { op: 'set', value: next }, false)
            }
            onValueCommit={([next]) =>
              store.changeMood(meter.id, { op: 'set', value: next })
            }
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={own === undefined}
            onClick={() => store.changeMood(meter.id, { op: 'unset' })}
          >
            {t.board.bar.moodUnset}
          </Button>
        </div>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="mood-named">{t.board.bar.moodNames}</Label>
            <Switch
              id="mood-named"
              checked={named}
              disabled={locked}
              aria-describedby="mood-named-hint"
              onCheckedChange={(next) => setMoodNamed(store, next)}
            />
          </div>
          <p id="mood-named-hint" className="text-xs text-muted-foreground">
            {named ? t.board.bar.moodNamesOn : t.board.bar.moodNamesOff}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={locked || meter.data.votes.length === 0}
          onClick={() => store.changeMood(meter.id, { op: 'clear' })}
        >
          {t.board.bar.moodClear}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
