import { ElementView } from './ElementView'
import { lineEnds, type Box } from './geometry'
import type { BoardStore } from './store'

/** A piece of the board as SVG: `box` is what it shows, `width` and `height` its size in pixels. */
export function BoardPicture({
  store,
  box,
  width,
  height,
  styles,
}: {
  store: BoardStore
  box: Box
  width: number
  height: number
  styles: string
}) {
  const scale = width / box.w
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
    >
      <style>{styles}</style>
      {store.background === 'plain' ? (
        <rect {...rect(box)} fill="#ffffff" />
      ) : (
        <>
          <defs>
            <pattern
              id="minor"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M24 0H0V24"
                fill="none"
                stroke="rgb(47 72 110 / 0.06)"
                strokeWidth={2 / scale}
              />
            </pattern>
            <pattern
              id="major"
              width="120"
              height="120"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M120 0H0V120"
                fill="none"
                stroke="rgb(47 72 110 / 0.13)"
                strokeWidth={2 / scale}
              />
            </pattern>
          </defs>
          <rect {...rect(box)} fill="#eef1f5" />
          {scale >= 0.4 && <rect {...rect(box)} fill="url(#minor)" />}
          <rect {...rect(box)} fill="url(#major)" />
        </>
      )}
      {store.all().map((element) => {
        if (element.type !== 'line') {
          return <ElementView key={element.id} element={element} />
        }
        const [from, to] = lineEnds(element, store.scene)
        return (
          <ElementView
            key={element.id}
            element={element}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          />
        )
      })}
    </svg>
  )
}

function rect(box: Box) {
  return { x: box.x, y: box.y, width: box.w, height: box.h }
}
