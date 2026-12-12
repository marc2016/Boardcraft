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

const ORDERS: { value: TemplateOrder; label: string }[] = [
  { value: 'best', label: 'Best rated' },
  { value: 'newest', label: 'Newest' },
]

/** Every template of the instance, to start a board from and to rate. */
export default function TemplatesPage() {
  const account = useAccount()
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
          <h1 className="text-2xl font-semibold tracking-tight">Templates</h1>
          <p className="text-sm text-muted-foreground">
            Boards that people on this instance share to start from.
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Order"
          className="inline-flex rounded-md border border-input bg-white p-0.5 shadow-xs"
        >
          {ORDERS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              role="radio"
              aria-checked={order === entry.value}
              onClick={() => setOrder(entry.value)}
              className={cn(
                'rounded-sm px-2.5 py-1 text-sm outline-none focus-ring',
                order === entry.value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {entry.label}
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
            aria-label="Search templates"
            placeholder="Search templates"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-52 pl-8"
          />
        </div>
      </header>

      {templates === null && failure === null && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading templates…
        </p>
      )}
      {failure && (
        <div className="surface flex flex-col items-start gap-3 p-4">
          <Alert variant="destructive">{failure}</Alert>
          <Button variant="outline" size="sm" onClick={() => void reload()}>
            Try again
          </Button>
        </div>
      )}
      {ratingError && <Alert variant="destructive">{ratingError}</Alert>}

      {shown.length > 0 && (
        <ul
          aria-label="Templates"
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
          <h2 className="text-lg font-semibold">No templates yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Turn a board you own into a template with “Publish as template” in
            its menu. Everybody on this instance can then start a board from it.
          </p>
        </div>
      )}
      {templates && templates.length > 0 && shown.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No template matches “{query.trim()}”.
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
          title="Start a board from this template"
          initialName={request.template.name}
          submitLabel="Create board"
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
          title="Edit template"
          initialName={request.template.name}
          initialDescription={request.template.description}
          submitLabel="Save"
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
          title={`Remove “${request.template.name}”?`}
          confirmLabel="Remove template"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await removeTemplate(request.template.id)
            await reload()
          }}
        >
          The template disappears for everybody, together with its ratings.
          Boards started from it stay as they are.
        </ConfirmDialog>
      )}
    </div>
  )
}
