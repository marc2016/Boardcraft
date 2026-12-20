import { useState } from 'react'
import { mdiClose, mdiCogOutline, mdiPlus } from '@mdi/js'

import { useT } from '@/i18n/LanguageContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import { isLocked, type PollElement, type PollOption } from './model'
import {
  changePoll,
  newOptionId,
  POLL_MAX_OPTIONS,
  POLL_MIN_OPTIONS,
  POLL_OPTION_MAX,
  POLL_QUESTION_MAX,
  tapOp,
} from './poll'

/**
 * "Poll settings" in the bar at the selection: the person's own vote, for the
 * keyboard and screen readers, the question and the answers, several answers
 * or one, names, hiding the result, closing and starting again. A locked poll
 * still takes votes; its other settings are off. Texts are stored when a
 * field is left, so that typing makes one step.
 */
export function PollSettings({ poll }: { poll: PollElement }) {
  const t = useT()
  const words = t.board.poll
  const { store } = useBoard()
  const own = store.ownPollVote(poll.id)
  const chosen = new Set(own?.choices ?? [])
  const { options, multi, named, hidden, closed } = poll.data
  const locked = isLocked(poll)
  const [question, setQuestion] = useState(poll.data.question)
  const [texts, setTexts] = useState<PollOption[]>(options)

  // What others change shows here too: the fields follow the poll when it changes.
  const [shown, setShown] = useState({ question: poll.data.question, options })
  if (shown.question !== poll.data.question || shown.options !== options) {
    setShown({ question: poll.data.question, options })
    setQuestion(poll.data.question)
    setTexts(options)
  }

  const storeTexts = (next: PollOption[] = texts) => {
    const changed =
      next.length !== options.length ||
      next.some(
        (option, index) =>
          option.id !== options[index].id ||
          option.text !== options[index].text,
      )
    if (changed) {
      changePoll(store, poll.id, { options: next })
    }
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton icon={mdiCogOutline} name={words.settings} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={words.settings}
        data-slot="poll-settings"
        className="grid max-h-[min(36rem,calc(100dvh-6rem))] w-80 max-w-[calc(100vw-1rem)] gap-4 overflow-y-auto"
      >
        <fieldset className="grid gap-2" disabled={closed === true}>
          <legend className="mb-2 text-sm leading-none font-medium">
            {words.yourVote}
          </legend>
          {options.map((option) => (
            <label
              key={option.id}
              className="flex items-center gap-2 text-sm"
              data-poll-vote={option.id}
            >
              <input
                type={multi === true ? 'checkbox' : 'radio'}
                name={`poll-vote-${poll.id}`}
                checked={chosen.has(option.id)}
                onChange={() =>
                  store.changePollVotes(poll.id, tapOp(poll, own, option.id))
                }
                onClick={(event) => {
                  // A radio that is chosen already takes the vote back.
                  if (multi !== true && chosen.has(option.id)) {
                    event.preventDefault()
                    store.changePollVotes(poll.id, { op: 'unset' })
                  }
                }}
                className="size-4 accent-primary"
              />
              <span className="min-w-0 break-words">{option.text}</span>
            </label>
          ))}
          {closed === true && (
            <p className="text-xs text-muted-foreground">{words.closedHint}</p>
          )}
        </fieldset>
        <div className="grid gap-1.5">
          <Label htmlFor="poll-question">{words.question}</Label>
          <Input
            id="poll-question"
            value={question}
            maxLength={POLL_QUESTION_MAX}
            disabled={locked}
            onChange={(event) => setQuestion(event.target.value)}
            onBlur={() => {
              if (question !== poll.data.question) {
                changePoll(store, poll.id, { question })
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.currentTarget.blur()
              }
            }}
          />
        </div>
        <fieldset className="grid gap-2" disabled={locked}>
          <legend className="mb-1.5 text-sm leading-none font-medium">
            {words.answers}
          </legend>
          {texts.map((option, index) => (
            <div key={option.id} className="flex items-center gap-1">
              <Input
                aria-label={words.answer(index + 1)}
                value={option.text}
                maxLength={POLL_OPTION_MAX}
                onChange={(event) =>
                  setTexts(
                    texts.map((other) =>
                      other.id === option.id
                        ? { ...other, text: event.target.value }
                        : other,
                    ),
                  )
                }
                onBlur={() => storeTexts()}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.currentTarget.blur()
                  }
                }}
              />
              <IconButton
                icon={mdiClose}
                name={words.removeAnswer(index + 1)}
                disabled={locked || texts.length <= POLL_MIN_OPTIONS}
                onClick={() =>
                  storeTexts(texts.filter((other) => other.id !== option.id))
                }
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={locked || texts.length >= POLL_MAX_OPTIONS}
            onClick={() =>
              storeTexts([
                ...texts,
                { id: newOptionId(), text: words.answer(texts.length + 1) },
              ])
            }
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
              <path d={mdiPlus} fill="currentColor" />
            </svg>
            {words.addAnswer}
          </Button>
        </fieldset>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="poll-multi">{words.multi}</Label>
          <Switch
            id="poll-multi"
            checked={multi === true}
            disabled={locked}
            onCheckedChange={(next) =>
              changePoll(store, poll.id, { multi: next })
            }
          />
        </div>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="poll-named">{words.names}</Label>
            <Switch
              id="poll-named"
              checked={named === true}
              disabled={locked}
              aria-describedby="poll-named-hint"
              onCheckedChange={(next) =>
                changePoll(store, poll.id, { named: next })
              }
            />
          </div>
          <p id="poll-named-hint" className="text-xs text-muted-foreground">
            {named === true ? words.namesOn : words.namesOff}
          </p>
        </div>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="poll-hidden">{words.hide}</Label>
            <Switch
              id="poll-hidden"
              checked={hidden === true}
              disabled={locked}
              aria-describedby="poll-hidden-hint"
              onCheckedChange={(next) =>
                changePoll(store, poll.id, { hidden: next })
              }
            />
          </div>
          <p id="poll-hidden-hint" className="text-xs text-muted-foreground">
            {hidden === true ? words.hideOn : words.hideOff}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={locked}
            onClick={() =>
              changePoll(store, poll.id, { closed: closed !== true })
            }
          >
            {closed === true ? words.open : words.close}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={
              locked || (poll.data.votes.length === 0 && closed !== true)
            }
            onClick={() => {
              if (closed === true) {
                changePoll(store, poll.id, { closed: false })
              }
              store.changePollVotes(poll.id, { op: 'clear' })
            }}
          >
            {words.restart}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
