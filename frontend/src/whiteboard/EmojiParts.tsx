/** The parts of the emoji tab that are drawn: an emoji, the skin-tone row and the credit. */

import { useT } from '@/i18n/LanguageContext'
import { cn } from '@/lib/utils'

import { EMOJI_CREDIT, emojiUrl } from './emoji'
import { SKIN_TONE_NAMES, SKIN_TONES, type SkinTone } from './emojiChoice'

/** An emoji of the shipped set, drawn by the browser from its file. */
export function EmojiImage({
  emoji,
  className,
}: {
  emoji: string
  className?: string
}) {
  return (
    <img
      src={emojiUrl(emoji)}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-slot="emoji-image"
      className={cn('block select-none', className)}
    />
  )
}

/** The hand that shows each skin tone in the row. */
const TONE_SAMPLES = ['✋', '✋🏻', '✋🏼', '✋🏽', '✋🏾', '✋🏿']

export function SkinTones({
  value,
  onChange,
}: {
  value: SkinTone
  onChange: (tone: SkinTone) => void
}) {
  const t = useT()
  return (
    <div
      role="radiogroup"
      aria-label={t.board.picker.skinTone}
      className="flex justify-between gap-0.5"
    >
      {SKIN_TONES.map((tone) => (
        <button
          key={tone}
          type="button"
          role="radio"
          aria-checked={value === tone}
          aria-label={SKIN_TONE_NAMES[tone]}
          title={SKIN_TONE_NAMES[tone]}
          // The focus stays in the search field.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChange(tone)}
          className={cn(
            'pressable flex size-9 items-center justify-center rounded-md outline-none hover:bg-accent focus-ring',
            'aria-checked:bg-accent aria-checked:shadow-[inset_0_0_0_2px_var(--primary)]',
          )}
        >
          <EmojiImage emoji={TONE_SAMPLES[tone]} className="size-5" />
        </button>
      ))}
    </div>
  )
}

export function Credit() {
  return (
    <p className="px-1 text-[0.6875rem] text-muted-foreground">
      Emoji:{' '}
      <a
        href={EMOJI_CREDIT.set}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        Twemoji
      </a>
      ,{' '}
      <a
        href={EMOJI_CREDIT.licence}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        CC-BY 4.0
      </a>
    </p>
  )
}
