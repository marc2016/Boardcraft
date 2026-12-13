import { useEffect, useState } from 'react'
import { mdiMagnify } from '@mdi/js'
import { useNavigate } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
import { ConfirmDialog } from '@/boards/ConfirmDialog'
import { NameDialog } from '@/boards/NameDialog'
import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  changeTemplate,
  fetchTemplates,
  rateTemplate,
  removeTemplate,
  startFromTemplate,
  unrateTemplate,
  type Template,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { TemplateDetailsDialog } from '@/templates/TemplateDetailsDialog'
import { TemplateDialog } from '@/templates/TemplateDialog'
import { orderTemplates, type TemplateOrder } from '@/templates/order'
import { TemplateTile, type TemplateAction } from '@/templates/TemplateTile'
import { useT } from '@/i18n/LanguageContext'

type Loaded = { templates: Template[] } | { failure: string }

async function load(signal?: AbortSignal): Promise<Loaded> {
  try {
    return { templates: await fetchTemplates(signal) }
  } catch (problem) {
    return { failure: describeError(problem) }
  }
}

/** A dialog the page shows, and the control that gets the focus back when it closes. */
type Request = {
  kind: TemplateAction
  template: Template
  opener: HTMLElement | null
}

const ORDERS: TemplateOrder[] = ['best', 'newest']

/** Every template of the instance, to start a board from and to rate. */
export default function TemplatesPage() {
  const account = useAccount()
  const t = useT()
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<Template[] | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [order, setOrder] = useState<TemplateOrder>('best')
  const [query, setQuery] = useState('')
  const [request, setRequest] = useState<Request | null>(null)
  const [ratingError, setRatingError] = useState<string | null>(null)

  function show(result: Loaded) {
    if ('templates' in result) {
      setTemplates(result.templates)
      setFailure(null)
    } else {
      setFailure(result.failure)
    }
  }
  const reload = async () => show(await load())

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        show(result)
      }
    })
    return () => controller.abort()
  }, [])

  function replace(changed: Template) {
    setTemplates(
      (current) =>
        current?.map((entry) => (entry.id === changed.id ? changed : entry)) ??
        null,
    )
  }

  // The stars stay usable while a rating is on its way, so that the focus stays
  // on them; the server keeps the last rating it gets.
  async function rate(send: () => Promise<Template>) {
    setRatingError(null)
    try {
      replace(await send())
    } catch (problem) {
      setRatingError(describeError(problem))
    }
  }

  const needle = query.trim().toLowerCase()
  const shown = templates
    ? orderTemplates(
        needle === ''
          ? templates
          : templates.filter(
              (template) =>
                template.name.toLowerCase().includes(needle) ||
                template.description.toLowerCase().includes(needle),
            ),
        order,
      )
    : []
  const close = () => setRequest(null)

  return (
    <div className="flex w-full flex-col gap-6 px-1 py-4 md:px-4 md:py-6">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
        <div className="mr-auto min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.nav.templates}
          </h1>
          <p className="text-sm text-muted-foreground">{t.templates.intro}</p>
        </div>
        <div
          role="radiogroup"
          aria-label={t.templates.order}
          className="inline-flex rounded-md border border-input bg-white p-0.5 shadow-xs"
        >
          {ORDERS.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={order === value}
              onClick={() => setOrder(value)}
              className={cn(
                'rounded-sm px-2.5 py-1 text-sm outline-none focus-ring',
                order === value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.templates.orders[value]}
            </button>
          ))}
        </div>
        <div className="relative">
          <Icon
            path={mdiMagnify}
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={t.templates.search}
            placeholder={t.templates.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-52 pl-8"
          />
        </div>
      </header>

      {templates === null && failure === null && (
        <p role="status" className="text-sm text-muted-foreground">
          {t.templates.loading}
        </p>
      )}
      {failure && (
        <div className="surface flex flex-col items-start gap-3 p-4">
          <Alert variant="destructive">{failure}</Alert>
          <Button variant="outline" size="sm" onClick={() => void reload()}>
            {t.common.tryAgain}
          </Button>
        </div>
      )}
      {ratingError && <Alert variant="destructive">{ratingError}</Alert>}

      {shown.length > 0 && (
        <ul
          aria-label={t.nav.templates}
          className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4"
        >
          {shown.map((template) => (
            <TemplateTile
              key={template.id}
              template={template}
              canRemove={template.mine || account.admin}
              onAction={(kind, opener) =>
                setRequest({ kind, template, opener })
              }
              onRate={(stars) =>
                void rate(() => rateTemplate(template.id, stars))
              }
              onClearRating={() => void rate(() => unrateTemplate(template.id))}
            />
          ))}
        </ul>
      )}

      {templates && templates.length === 0 && (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t.templates.none}</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t.templates.noneExplained}
          </p>
        </div>
      )}
      {templates && templates.length > 0 && shown.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {t.templates.noMatch(query.trim())}
        </p>
      )}

      {request?.kind === 'show' && (
        <TemplateDialog
          template={request.template}
          opener={request.opener}
          onClose={close}
          onUse={(opener) =>
            setRequest({ kind: 'use', template: request.template, opener })
          }
        />
      )}
      {request?.kind === 'use' && (
        <NameDialog
          title={t.templates.startTitle}
          initialName={request.template.name}
          submitLabel={t.templates.createBoard}
          opener={request.opener}
          onClose={close}
          onSubmit={async (name) => {
            const board = await startFromTemplate(request.template.id, name)
            void navigate(`/b/${board.id}`)
          }}
        />
      )}
      {request?.kind === 'edit' && (
        <TemplateDetailsDialog
          title={t.templates.editTitle}
          initialName={request.template.name}
          initialDescription={request.template.description}
          submitLabel={t.common.save}
          opener={request.opener}
          onClose={close}
          onSubmit={async (name, description) => {
            replace(
              await changeTemplate(request.template.id, name, description),
            )
          }}
        />
      )}
      {request?.kind === 'remove' && (
        <ConfirmDialog
          title={t.templates.removeTitle(request.template.name)}
          confirmLabel={t.templates.removeConfirm}
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await removeTemplate(request.template.id)
            await reload()
          }}
        >
          {t.templates.removeExplained}
        </ConfirmDialog>
      )}
    </div>
  )
}
