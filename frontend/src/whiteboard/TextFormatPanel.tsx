import {
  mdiFormatAlignCenter,
  mdiFormatAlignLeft,
  mdiFormatAlignRight,
  mdiFormatBold,
  mdiFormatItalic,
  mdiFormatStrikethroughVariant,
  mdiFormatUnderline,
  mdiFormatVerticalAlignBottom,
  mdiFormatVerticalAlignCenter,
  mdiFormatVerticalAlignTop,
} from '@mdi/js'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/LanguageContext'
import { useCoarsePointer } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import {
  FONT_FAMILIES,
  SHAPE_TEXT_SIZE_NAMES,
  TEXT_ALIGNS,
  TEXT_FLAGS,
  TEXT_FONTS,
  TEXT_VERTICAL_ALIGNS,
  type TextAlign,
  type TextFlag,
  type TextVerticalAlign,
} from './textFormat'
import {
  allHave,
  formatShapes,
  formattableShapes,
  shared,
  toggleFlag,
} from './textFormatActions'

const FLAG_ICONS: Record<TextFlag, string> = {
  bold: mdiFormatBold,
  italic: mdiFormatItalic,
  underline: mdiFormatUnderline,
  strike: mdiFormatStrikethroughVariant,
}

const FLAG_KEYS: Partial<Record<TextFlag, string>> = {
  bold: 'B',
  italic: 'I',
  underline: 'U',
}

const ALIGN_ICONS: Record<TextAlign, string> = {
  left: mdiFormatAlignLeft,
  center: mdiFormatAlignCenter,
  right: mdiFormatAlignRight,
}

const VALIGN_ICONS: Record<TextVerticalAlign, string> = {
  top: mdiFormatVerticalAlignTop,
  middle: mdiFormatVerticalAlignCenter,
  bottom: mdiFormatVerticalAlignBottom,
}

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/**
 * The format of the text in the selected shapes: bold, italic, underline and
 * strikethrough, where the text lies, its font and its size. Every choice
 * changes all the selected shapes at once and leaves the panel open, so that
 * several parts can be set in one go. A part the shapes do not share shows no
 * choice.
 */
export function TextFormatPanel() {
  const t = useT()
  const { store } = useBoard()
  const coarse = useCoarsePointer()
  const shapes = formattableShapes(store)
  const align = shared(shapes, 'align')
  const valign = shared(shapes, 'valign')
  const font = shared(shapes, 'font')
  const size = shared(shapes, 'size')
  const modifier = isMac ? 'Meta' : 'Control'

  return (
    <div className="flex w-max flex-col gap-3" data-slot="text-format">
      <Row label={t.textFormat.style}>
        {TEXT_FLAGS.map((flag) => (
          <IconButton
            key={flag}
            icon={FLAG_ICONS[flag]}
            name={t.textFormat[flag]}
            shortcut={
              FLAG_KEYS[flag] ? `${modifier}+${FLAG_KEYS[flag]}` : undefined
            }
            pressed={allHave(shapes, flag)}
            onClick={() => toggleFlag(store, flag)}
          />
        ))}
      </Row>
      <div className="flex gap-3">
        <Row label={t.textFormat.align}>
          {TEXT_ALIGNS.map((choice) => (
            <IconButton
              key={choice}
              icon={ALIGN_ICONS[choice]}
              name={t.textFormat[choice]}
              pressed={align === choice}
              onClick={() => formatShapes(store, { align: choice })}
            />
          ))}
        </Row>
        <Row label={t.textFormat.valign}>
          {TEXT_VERTICAL_ALIGNS.map((choice) => (
            <IconButton
              key={choice}
              icon={VALIGN_ICONS[choice]}
              name={t.textFormat[choice]}
              pressed={valign === choice}
              onClick={() => formatShapes(store, { valign: choice })}
            />
          ))}
        </Row>
      </div>
      <Row label={t.textFormat.font}>
        {TEXT_FONTS.map((choice) => (
          <TextButton
            key={choice}
            name={t.textFormat.fonts[choice]}
            pressed={font === choice}
            coarse={coarse}
            style={{ fontFamily: FONT_FAMILIES[choice] }}
            className="text-base font-normal"
            onClick={() => formatShapes(store, { font: choice })}
          >
            Aa
          </TextButton>
        ))}
      </Row>
      <Row label={t.textFormat.size}>
        {SHAPE_TEXT_SIZE_NAMES.map((choice) => (
          <TextButton
            key={choice}
            name={t.textFormat.sizes[choice]}
            pressed={size === choice}
            coarse={coarse}
            onClick={() => formatShapes(store, { size: choice })}
          >
            {choice.toUpperCase()}
          </TextButton>
        ))}
      </Row>
    </div>
  )
}

/** A labelled group of buttons, its label above it. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="px-1 text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <div role="group" aria-label={label} className="flex gap-0.5">
        {children}
      </div>
    </div>
  )
}

/** A button that shows a short text instead of an icon, pressed while its choice holds. */
function TextButton({
  name,
  pressed,
  coarse,
  className,
  ...props
}: React.ComponentProps<typeof Button> & {
  name: string
  pressed: boolean
  coarse: boolean
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={name}
      aria-pressed={pressed}
      title={name}
      className={cn(
        'h-9 px-0 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90',
        coarse ? 'w-11' : 'w-10',
        className,
      )}
      {...props}
    />
  )
}
