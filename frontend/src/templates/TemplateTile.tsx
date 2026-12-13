import { useRef } from 'react'
import {
  mdiDotsHorizontal,
  mdiPencilOutline,
  mdiTrashCanOutline,
} from '@mdi/js'

import { BoardPreview } from '@/boards/BoardPreview'
import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { templatePreviewUrl, type Template } from '@/lib/api'

import { ratingSummary } from './rating'
import { StarRating, Stars } from './StarRating'
import { useT } from '@/i18n/LanguageContext'

export type TemplateAction = 'show' | 'use' | 'edit' | 'remove'

/**
 * One template on the templates page: its picture, which opens a larger one,
 * what it is, how it is rated, the person's own rating and a way to use it.
 */
export function TemplateTile({
  template,
  canRemove,
  onAction,
  onRate,
  onClearRating,
}: {
  template: Template
  /** Whether the person may remove it: the author and administrators. */
  canRemove: boolean
  onAction: (action: TemplateAction, opener: HTMLElement | null) => void
  onRate: (stars: number) => void
  onClearRating: () => void
}) {
  const t = useT()
  const trigger = useRef<HTMLButtonElement>(null)
  const hasMenu = template.mine || canRemove

  return (
    <li
      aria-label={template.name}
      className="surface relative flex flex-col overflow-hidden"
    >
      <button
        type="button"
        aria-label={t.templates.show(template.name)}
        onClick={(event) => onAction('show', event.currentTarget)}
        className="pressable block rounded-t-[inherit] outline-none [--press-scale:0.98] focus-ring"
      >
        <BoardPreview board={template} url={templatePreviewUrl} />
      </button>
      <div className="flex flex-1 flex-col gap-2 border-t border-(--surface-border) px-3.5 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{template.name}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {template.author
              ? template.author.name
              : t.templates.authorUnknown}
          </p>
        </div>
        {template.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {template.description}
          </p>
        )}
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Stars value={template.average} />
          {ratingSummary(t, template.average, template.ratingCount)}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          {template.mine ? (
            <span className="text-xs text-muted-foreground">{t.templates.yours}</span>
          ) : (
            <StarRating
              name={template.name}
              value={template.myStars}
              onRate={onRate}
              onClear={onClearRating}
            />
          )}
          <Button
            size="sm"
            onClick={(event) => onAction('use', event.currentTarget)}
          >
            {t.templates.use}
          </Button>
        </div>
      </div>
      {hasMenu && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            ref={trigger}
            aria-label={t.templates.menu(template.name)}
            className="paper pressable absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-md bg-white/85 text-muted-foreground shadow-xs outline-none [--press-lift:-1px] hover:bg-white hover:text-foreground focus-ring data-[state=open]:bg-white data-[state=open]:text-foreground"
          >
            <Icon path={mdiDotsHorizontal} className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {template.mine && (
              <DropdownMenuItem
                onSelect={() => onAction('edit', trigger.current)}
              >
                <Icon path={mdiPencilOutline} />
                {t.templates.editDetails}
              </DropdownMenuItem>
            )}
            {canRemove && (
              <DropdownMenuItem
                onSelect={() => onAction('remove', trigger.current)}
              >
                <Icon path={mdiTrashCanOutline} />
                {t.common.remove}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  )
}
