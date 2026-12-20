import { useState } from 'react'

import {
  fitted,
  ICON_SIZE,
  LINK_OPEN_SIZE,
  LINK_PADDING,
  linkLayout,
  SITE_SIZE,
  TITLE_SIZE,
} from './linkLayout'
import type { LinkElement } from './model'
import { FONT_FAMILY, LINE_HEIGHT } from './text'

/**
 * A link card as the board and its pictures show it: a white card with the
 * page's preview picture, the site with its icon, the title and the
 * description. The button that opens the link lies above the board.
 */
export function LinkBody({
  element,
  href,
}: {
  element: LinkElement
  /** The address of the preview picture, or null. */
  href: string | null
}) {
  const [failed, setFailed] = useState<string | null>(null)
  const { x, y, w, h, favicon } = element.data
  const pictured = href !== null && failed !== href
  const layout = linkLayout(element.data, pictured)
  const clip = `link-clip-${element.id}`
  const left = x + LINK_PADDING
  const siteLeft = favicon !== null ? left + ICON_SIZE + 6 : left
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <rect x={x} y={y} width={w} height={h} rx={10} />
        </clipPath>
      </defs>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill="#ffffff"
        data-slot="link-card"
      />
      <g clipPath={`url(#${clip})`}>
        {pictured && layout.picture > 0 && (
          <image
            href={href}
            x={x}
            y={y}
            width={w}
            height={layout.picture}
            preserveAspectRatio="xMidYMid slice"
            onError={() => setFailed(href)}
            data-slot="link-picture"
          />
        )}
        {favicon !== null && layout.site.text !== '' && (
          <image
            href={favicon}
            x={left}
            y={y + layout.site.y + (SITE_SIZE * LINE_HEIGHT - ICON_SIZE) / 2}
            width={ICON_SIZE}
            height={ICON_SIZE}
            data-slot="link-icon"
          />
        )}
        {layout.site.text !== '' && (
          <text
            x={siteLeft}
            y={y + layout.site.y + (SITE_SIZE * LINE_HEIGHT) / 2}
            dominantBaseline="central"
            fontFamily={FONT_FAMILY}
            fontSize={SITE_SIZE}
            fill="#6b7280"
          >
            {fitted(
              layout.site.text,
              x +
                w -
                LINK_PADDING -
                siteLeft -
                (layout.picture === 0 ? LINK_OPEN_SIZE : 0),
              SITE_SIZE,
              1,
            )[0] ?? ''}
          </text>
        )}
        {layout.title.lines.map((line, index) => (
          <text
            key={`t${index}`}
            x={left}
            y={y + layout.title.y + (index + 0.5) * TITLE_SIZE * LINE_HEIGHT}
            dominantBaseline="central"
            fontFamily={FONT_FAMILY}
            fontSize={TITLE_SIZE}
            fontWeight={600}
            fill="#111827"
          >
            {line}
          </text>
        ))}
        {layout.description.lines.map((line, index) => (
          <text
            key={`d${index}`}
            x={left}
            y={
              y +
              layout.description.y +
              (index + 0.5) * layout.description.size * LINE_HEIGHT
            }
            dominantBaseline="central"
            fontFamily={FONT_FAMILY}
            fontSize={layout.description.size}
            fill="#4b5563"
          >
            {line}
          </text>
        ))}
      </g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill="none"
        stroke="#d1d5db"
        strokeWidth={1}
      />
    </>
  )
}
