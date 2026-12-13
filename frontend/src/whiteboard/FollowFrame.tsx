/** While the person follows someone's view: a frame in that person's colour and a way to stop. */

import { useT } from '@/i18n/LanguageContext'
import { Button } from '@/components/ui/button'

import { useBoard } from './BoardContext'
import { PERSON_COLORS } from './model'

export function FollowFrame() {
  const t = useT()
  const { store } = useBoard()
  const person = store.people.find((other) => other.id === store.following)
  if (person === undefined) {
    return null
  }
  const colour = PERSON_COLORS[person.color % PERSON_COLORS.length]
  return (
    <>
      <div
        aria-hidden="true"
        data-follow-frame=""
        className="pointer-events-none absolute inset-0 z-10 border-4"
        style={{ borderColor: colour }}
      />
      <div
        role="status"
        className="pointer-events-auto absolute top-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full py-1 pr-1 pl-3 text-sm font-medium text-white shadow-md"
        style={{ backgroundColor: colour }}
      >
        {t.board.people.following(person.name)}
        <Button
          size="sm"
          variant="secondary"
          className="h-7 rounded-full"
          onClick={() => store.stopFollowing()}
        >
          {t.board.timerUi.stop}
        </Button>
      </div>
    </>
  )
}
