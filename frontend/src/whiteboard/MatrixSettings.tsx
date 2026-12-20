import { mdiCheck, mdiCogOutline } from '@mdi/js'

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
import {
  applyTemplate,
  MATRIX_TEMPLATES,
  setCountsShown,
  templateOf,
} from './matrix'
import { isLocked, type MatrixElement } from './model'

/**
 * "Matrix settings" in the bar at the selection: the templates, which set the
 * axes, titles and colours in one step, and whether the quadrants show how
 * many notes they hold. Not offered for a locked matrix.
 */
export function MatrixSettings({ matrix }: { matrix: MatrixElement }) {
  const t = useT()
  const { store } = useBoard()
  if (isLocked(matrix)) {
    return null
  }
  const current = templateOf(matrix)
  const shown = matrix.data.hideCounts !== true
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton icon={mdiCogOutline} name={t.board.bar.matrixSettings} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t.board.bar.matrixSettings}
        data-slot="matrix-settings"
        className="grid w-72 max-w-[calc(100vw-1rem)] gap-4"
      >
        <div className="grid gap-2">
          <span
            id="matrix-template"
            className="text-sm leading-none font-medium"
          >
            {t.board.bar.matrixTemplate}
          </span>
          <div
            role="group"
            aria-labelledby="matrix-template"
            aria-describedby="matrix-template-hint"
            className="grid gap-1"
          >
            {MATRIX_TEMPLATES.map((template) => (
              <Button
                key={template}
                type="button"
                variant="ghost"
                size="sm"
                data-template={template}
                aria-pressed={current === template}
                className="justify-between"
                onClick={() => applyTemplate(store, matrix.id, template)}
              >
                {t.board.matrix.templates[template].name}
                {current === template && (
                  <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                    <path d={mdiCheck} fill="currentColor" />
                  </svg>
                )}
              </Button>
            ))}
          </div>
          <p
            id="matrix-template-hint"
            className="text-xs text-muted-foreground"
          >
            {t.board.bar.matrixTemplateHint}
          </p>
        </div>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="matrix-counts">{t.board.bar.matrixCounts}</Label>
            <Switch
              id="matrix-counts"
              checked={shown}
              aria-describedby="matrix-counts-hint"
              onCheckedChange={(next) => setCountsShown(store, matrix.id, next)}
            />
          </div>
          <p id="matrix-counts-hint" className="text-xs text-muted-foreground">
            {t.board.bar.matrixCountsHint}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}
