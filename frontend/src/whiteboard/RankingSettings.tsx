import { mdiCogOutline, mdiMinus, mdiPlus } from '@mdi/js'

import { useT } from '@/i18n/LanguageContext'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import { MAX_RANKING_TOP, isLocked, newId, type RankingElement } from './model'
import { viewOf } from './ranking'
import { setRankingFlag, setRankingTop, takesEntries } from './rankingActions'

/**
 * "Ranking settings" in the bar at the selection (#391): sorting together or
 * everyone on their own, names, how many places are highlighted, freezing,
 * adding an entry, and with own orders the view of this screen and taking
 * orders back. A locked ranking is still sorted; its other settings are off.
 */
export function RankingSettings({ ranking }: { ranking: RankingElement }) {
  const t = useT()
  const words = t.board.ranking
  const { store } = useBoard()
  const { data } = ranking
  const locked = isLocked(ranking)
  const frozen = data.frozen === true
  const own = data.own === true
  const named = data.named === true
  const view = viewOf(data, store.rankingView(ranking.id))
  const mine = store.ownOrder(ranking.id)

  function addEntry() {
    const id = newId()
    store.changeRanking(ranking.id, {
      op: 'add',
      entry: { id, text: '' },
      after: data.entries.at(-1)?.id ?? null,
    })
    store.startEditingRanking(ranking.id, id)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton icon={mdiCogOutline} name={words.settings} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={words.settings}
        data-slot="ranking-settings"
        className="grid w-72 max-w-[calc(100vw-1rem)] gap-4"
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!takesEntries(store, ranking)}
          onClick={addEntry}
        >
          {words.addEntry}
        </Button>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="ranking-own">{words.own}</Label>
            <Switch
              id="ranking-own"
              checked={own}
              disabled={locked}
              aria-describedby="ranking-own-hint"
              onCheckedChange={(next) => setRankingFlag(store, 'own', next)}
            />
          </div>
          <p id="ranking-own-hint" className="text-xs text-muted-foreground">
            {own ? words.ownOn : words.ownOff}
          </p>
        </div>
        {own && (
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="ranking-named">{words.names}</Label>
              <Switch
                id="ranking-named"
                checked={named}
                disabled={locked}
                aria-describedby="ranking-named-hint"
                onCheckedChange={(next) => setRankingFlag(store, 'named', next)}
              />
            </div>
            <p
              id="ranking-named-hint"
              className="text-xs text-muted-foreground"
            >
              {named ? words.namesOn : words.namesOff}
            </p>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <span id="ranking-top" className="text-sm leading-none font-medium">
            {words.top}
          </span>
          <div
            role="group"
            aria-labelledby="ranking-top"
            className="flex items-center gap-1"
          >
            <IconButton
              icon={mdiMinus}
              name={words.fewer}
              disabled={locked || data.top <= 0}
              onClick={() => setRankingTop(store, data.top - 1)}
            />
            <span
              data-slot="ranking-top-value"
              aria-live="polite"
              className="w-6 text-center text-sm tabular-nums"
            >
              {data.top}
            </span>
            <IconButton
              icon={mdiPlus}
              name={words.more}
              disabled={locked || data.top >= MAX_RANKING_TOP}
              onClick={() => setRankingTop(store, data.top + 1)}
            />
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={locked}
          onClick={() => setRankingFlag(store, 'frozen', !frozen)}
        >
          {frozen ? words.thaw : words.freeze}
        </Button>
        {own && (
          <div className="grid gap-2">
            {!frozen && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  store.setRankingView(
                    ranking.id,
                    view === 'result' ? 'mine' : 'result',
                  )
                }
              >
                {view === 'result' ? words.showMine : words.showResult}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={frozen || mine === null}
              onClick={() => store.changeRanking(ranking.id, { op: 'unrank' })}
            >
              {words.unrank}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={frozen || locked || data.ranks.length === 0}
              onClick={() => store.changeRanking(ranking.id, { op: 'clear' })}
            >
              {words.clear}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
