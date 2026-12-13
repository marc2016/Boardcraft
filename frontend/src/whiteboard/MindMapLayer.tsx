/**
 * What the board draws for mind maps beyond the topics themselves: the branch
 * lines, which follow from the tree and are not elements, and the controls on
 * topics (fold buttons, and buttons to add topics). The
 * controls are drawn in pixels of the screen and hit by the canvas, like the
 * markers of docking points.
 */

import { useT } from '@/i18n/LanguageContext'

import type { Scene } from './geometry'
import {
  branchStroke,
  branchWidth,
  isFolded,
  topicColor,
  type Forest,
} from './mindmap'
import { branchPath, type TopicControl } from './mindmapControls'

/**
 * The branch lines of one map, drawn right below its topics. `shown` looks
 * topics up where they are drawn, so that lines glide with them; `visible` says
 * which topics are shown at all.
 */
export function BranchLines({
  forest,
  centre,
  shown,
  visible,
}: {
  forest: Forest
  centre: string
  shown: Scene
  visible: (id: string) => boolean
}) {
  const paths: { id: string; d: string; color: string; width: number }[] = []
  const walk = (id: string) => {
    const node = forest.get(id)
    if (node === undefined || isFolded(node)) {
      return
    }
    const parent = shown(id)
    if (parent?.type !== 'topic') {
      return
    }
    for (const childId of node.children) {
      const child = shown(childId)
      const childNode = forest.get(childId)
      if (
        child?.type !== 'topic' ||
        childNode === undefined ||
        !visible(childId)
      ) {
        continue
      }
      paths.push({
        id: childId,
        d: branchPath(parent, node.depth, child, childNode.side ?? 'right'),
        color: branchStroke(topicColor(forest, childId)),
        width: branchWidth(childNode.depth),
      })
      walk(childId)
    }
  }
  walk(centre)
  return (
    <g data-slot="branch-lines" data-map={centre}>
      {paths.map((path) => (
        <path
          key={path.id}
          data-branch-to={path.id}
          d={path.d}
          fill="none"
          stroke={path.color}
          strokeWidth={path.width}
          strokeLinecap="round"
        />
      ))}
    </g>
  )
}

/** The controls, drawn in pixels of the screen. */
export function TopicControls({
  controls,
}: {
  controls: readonly TopicControl[]
}) {
  const t = useT()
  return (
    <g data-slot="topic-controls">
      {controls.map((control) => {
        const { x, y } = control.at
        const label =
          control.kind === 'fold'
            ? control.count !== undefined
              ? String(control.count)
              : '−'
            : '+'
        return (
          <g
            key={`${control.kind}-${control.topic}-${control.side ?? ''}`}
            data-topic-control={control.kind}
            data-control-of={control.topic}
            data-side={control.side}
            data-count={control.count}
            style={{ cursor: 'pointer' }}
          >
            {control.kind !== 'fold' && (
              <title>
                {control.kind === 'child'
                  ? t.board.mindmap.addChild
                  : t.board.mindmap.addBelow}
              </title>
            )}
            <circle
              cx={x}
              cy={y}
              r={control.radius}
              fill={
                control.kind === 'fold' && control.count !== undefined
                  ? control.color
                  : '#ffffff'
              }
              stroke={control.color}
              strokeWidth={1.5}
            />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={
                control.kind === 'fold' ? 11 : Math.round(control.radius * 1.5)
              }
              fontWeight={600}
              fill={
                control.kind === 'fold' && control.count !== undefined
                  ? '#ffffff'
                  : control.color
              }
            >
              {label}
            </text>
          </g>
        )
      })}
    </g>
  )
}
