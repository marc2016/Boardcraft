/** Live reactions: the button to send one, and the emoji that rise for everybody on the board. */

import { mdiEmoticonHappyOutline } from '@mdi/js'
import { useEffect, useState } from 'react'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useT } from '@/i18n/LanguageContext'

import { useBoard } from './BoardContext'
import { EmojiImage } from './EmojiParts'
import {
  LIVE_DURATION,
  LIVE_EMOJI,
  LIVE_LANE_GAP,
  laneOffset,
  type LiveReaction,
} from './liveReactions'
import { PERSON_COLORS } from './model'

/** The button next to the people, with the row of emoji to send. */
export function LiveReactionButton() {
  const { store } = useBoard()
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t.live.button}
          title={t.live.button}
          data-slot="live-reaction-button"
        >
          <Icon path={mdiEmoticonHappyOutline} className="size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="w-auto p-1"
        aria-label={t.live.row}
      >
        <div role="group" aria-label={t.live.row} className="flex gap-0.5">
          {LIVE_EMOJI.map((emoji, index) => (
            <Button
              key={emoji}
              type="button"
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label={t.live.names[index]}
              title={t.live.names[index]}
              data-live-emoji={emoji}
              // The row stays open, so that several can be sent in a row.
              onClick={() => store.sendLive(emoji)}
            >
              <EmojiImage emoji={emoji} className="size-7" />
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/**
 * The emoji rising through the middle of the screen, from a little below the
 * centre. They take no pointer events.
 */
export function LiveReactions() {
  const { store } = useBoard()
  if (store.liveReactions.length === 0) {
    return null
  }
  return (
    <div
      aria-hidden="true"
      data-slot="live-reactions"
      className="pointer-events-none absolute top-[calc(50%+6rem)] left-1/2 z-20 h-0 w-0"
    >
      {store.liveReactions.map((reaction) => (
        <Rising key={reaction.key} reaction={reaction} />
      ))}
    </div>
  )
}

function Rising({ reaction }: { reaction: LiveReaction }) {
  const { store } = useBoard()
  const t = useT()
  useEffect(() => {
    const timer = setTimeout(() => store.liveDone(reaction.key), LIVE_DURATION)
    return () => clearTimeout(timer)
  }, [store, reaction.key])
  return (
    <div
      data-live-reaction={reaction.emoji}
      className="absolute bottom-0 flex w-16 flex-col items-center gap-0.5"
      style={{
        // Centred on its lane; transform is left to the animation.
        left: `${laneOffset(reaction.lane) * LIVE_LANE_GAP - 32}px`,
        ['--live-duration' as string]: `${LIVE_DURATION}ms`,
      }}
    >
      <EmojiImage emoji={reaction.emoji} className="size-10 drop-shadow" />
      <span
        className="max-w-16 truncate rounded-full px-1.5 py-px text-[0.6875rem] font-semibold text-white shadow-sm"
        style={{
          backgroundColor: PERSON_COLORS[reaction.color % PERSON_COLORS.length],
        }}
      >
        {reaction.mine ? t.live.you : reaction.name}
      </span>
    </div>
  )
}
