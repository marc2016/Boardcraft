import { quadrantCounts } from './matrix'
import { notesOf, tableLayout } from './tableLayout'
import { ElementView, NoteInk } from './ElementView'
import { drawGroups } from './ink'
import { linePath, pathKey, type Box } from './geometry'
import { topicColor } from './mindmap'
import { BranchLines } from './MindMapLayer'
import type { BoardStore } from './store'

/** A piece of the board as SVG: `box` is what it shows, `width` and `height` its size in pixels. */
export function BoardPicture({
  store,
  box,
  width,
  height,
  styles,
  images = new Map(),
}: {
  store: BoardStore
  box: Box
  width: number
  height: number
  styles: string
  /** The files of the images on the board as data addresses: a picture cannot load anything. */
  images?: ReadonlyMap<string, string>
}) {
  const scale = width / box.w
  const forest = store.forest()
  const linedMaps = new Set<string>()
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
      {drawGroups(store.all(), store.scene).map(({ element, ink }) => {
        // The branch lines of a map lie right below its lowest topic.
        const node =
          element.type === 'topic' ? forest.get(element.id) : undefined
        if (node !== undefined) {
          const view = (
            <ElementView
              key={element.id}
              element={element}
              topicDepth={node.depth}
              topicColor={topicColor(forest, element.id)}
            />
          )
          if (linedMaps.has(node.centre)) {
            return view
          }
          linedMaps.add(node.centre)
          return [
            <BranchLines
              key={`branches:${node.centre}`}
              forest={forest}
              centre={node.centre}
              shown={store.scene}
              visible={(id) => !store.isHidden(id)}
            />,
            view,
          ]
        }
        if (element.type !== 'line') {
          return (
            <ElementView
              key={element.id}
              element={element}
              images={images}
              table={
                element.type === 'table'
                  ? tableLayout(element, notesOf(element, store.everything()))
                  : undefined
              }
              counts={
                element.type === 'matrix'
                  ? quadrantCounts(element, store.everything(), store.scene)
                  : undefined
              }
              ink={
                element.type === 'note' && ink.length > 0 ? (
                  <NoteInk note={element} idPrefix="picture-ink-">
                    {ink.map((stroke) => (
                      <ElementView key={stroke.id} element={stroke} />
                    ))}
                  </NoteInk>
                ) : undefined
              }
            />
          )
        }
        return (
          <ElementView
            key={element.id}
            element={element}
            path={pathKey(linePath(element, store.scene))}
          />
        )
      })}
    </svg>
  )
}

function rect(box: Box) {
  return { x: box.x, y: box.y, width: box.w, height: box.h }
}
