/**
 * 2×2 matrices (#387): two named axes and four quadrants that sticky notes are
 * dropped into. What lies in a matrix is found by position, as in a room
 * (`roomContents.ts`): every element whose middle is inside its frame. Here:
 * the layout, the templates, which quadrant a point lies in, counts, names,
 * and keeping the contents in place when a matrix is resized.
 */

import { currentMessages } from '@/i18n'

import { cornerAt, type PlaceSnap } from './actions'
import { boundsOf, moved, type Box, type Point, type Scene } from './geometry'
import {
  isLocked,
  newId,
  type BoardElement,
  type MatrixData,
  type MatrixElement,
  type MatrixQuadrant,
  type ShapeColor,
} from './model'
import {
  AXIS_BAND,
  MATRIX_MIN,
  MATRIX_NAME_MAX,
  quadrantArea,
  quadrantAt,
  quadrantBoxes,
  type MatrixPart,
  MATRIX_PARTS,
  isMatrixPart,
} from './matrixLayout'
import { contentsOf } from './roomContents'
import type { BoardStore } from './store'

/** The colour of a new matrix. */
export const MATRIX_COLOR: ShapeColor = 'blue'
/** How many notes wide and high a quadrant of a new matrix is. */
const NEW_ACROSS = 3.25
const NEW_DOWN = 2.4

/** The quadrants in their order: top left, top right, bottom left, bottom right. */
export const QUADRANTS = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
] as const
export type QuadrantName = (typeof QUADRANTS)[number]

export type MatrixTemplate = 'effort' | 'urgent' | 'risk' | 'blank'
export const MATRIX_TEMPLATES: readonly MatrixTemplate[] = [
  'effort',
  'urgent',
  'risk',
  'blank',
]

/** The colours of the quadrants of each template, top left to bottom right. */
const TEMPLATE_COLORS: Record<MatrixTemplate, (ShapeColor | undefined)[]> = {
  // Quick wins, big bets, fill-ins, time sinks.
  effort: ['green', 'blue', 'yellow', 'red'],
  // Schedule, do now, drop, delegate.
  urgent: ['blue', 'red', 'grey', 'yellow'],
  // Watch, act now, accept, reduce.
  risk: ['yellow', 'red', 'green', 'orange'],
  blank: [undefined, undefined, undefined, undefined],
}

/** The axes and quadrants of a template, in the language shown. */
export function templateParts(
  template: MatrixTemplate,
): Pick<MatrixData, 'xAxis' | 'yAxis' | 'quadrants'> {
  const texts = currentMessages().board.matrix.templates[template]
  return {
    xAxis: texts.x,
    yAxis: texts.y,
    quadrants: TEMPLATE_COLORS[template].map((color, index) => {
      const quadrant: MatrixQuadrant = { title: texts.quadrants?.[index] ?? '' }
      if (color !== undefined) {
        quadrant.color = color
      }
      return quadrant
    }),
  }
}

/** The template whose axes and quadrants the matrix has, if any. */
export function templateOf(matrix: MatrixElement): MatrixTemplate | undefined {
  const plain = (parts: Pick<MatrixData, 'xAxis' | 'yAxis' | 'quadrants'>) =>
    JSON.stringify([
      parts.xAxis,
      parts.yAxis,
      parts.quadrants.map((quadrant) => [quadrant.title, quadrant.color ?? '']),
    ])
  const own = plain(matrix.data)
  return MATRIX_TEMPLATES.find(
    (template) => plain(templateParts(template)) === own,
  )
}

/** The size of a new matrix for notes of this size. */
export function newMatrixSize(note: { w: number; h: number }) {
  return {
    w: Math.max(AXIS_BAND + 2 * Math.round(note.w * NEW_ACROSS), MATRIX_MIN.w),
    h: Math.max(AXIS_BAND + 2 * Math.round(note.h * NEW_DOWN), MATRIX_MIN.h),
  }
}

export function newMatrix(
  corner: Point,
  size: { w: number; h: number },
  z: number,
  template: MatrixTemplate = 'effort',
): MatrixElement {
  return {
    id: newId(),
    type: 'matrix',
    z,
    version: 0,
    data: {
      x: corner.x,
      y: corner.y,
      w: size.w,
      h: size.h,
      color: MATRIX_COLOR,
      ...templateParts(template),
    },
  }
}

/** Puts a new matrix on the board, its middle at the point, and selects it. */
export function placeMatrix(
  store: BoardStore,
  center: Point,
  snap?: PlaceSnap,
) {
  if (!store.canEdit) {
    return
  }
  const size = newMatrixSize(store.newNoteSize())
  const matrix = newMatrix(
    cornerAt({ x: center.x - size.w / 2, y: center.y - size.h / 2 }, snap),
    size,
    store.top(),
  )
  store.run(() => store.set(matrix))
  store.select([matrix.id])
  store.setTool('select')
}

function middleOf(element: BoardElement, scene: Scene): Point {
  const box = boundsOf(element, scene)
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

/** The quadrant an element lies in, by its middle; none when it does not lie in the matrix. */
export function quadrantOf(
  matrix: MatrixElement,
  element: BoardElement,
  scene: Scene,
): number | undefined {
  if (element.type === 'room' || element.type === 'matrix') {
    return undefined
  }
  return quadrantAt(matrix, middleOf(element, scene))
}

/** The sticky notes in each quadrant, in board order. */
export function notesByQuadrant(
  matrix: MatrixElement,
  all: readonly BoardElement[],
  scene: Scene,
): BoardElement[][] {
  const quadrants: BoardElement[][] = [[], [], [], []]
  for (const element of contentsOf(matrix, all, scene)) {
    if (element.type !== 'note') {
      continue
    }
    const index = quadrantOf(matrix, element, scene)
    if (index !== undefined) {
      quadrants[index].push(element)
    }
  }
  return quadrants
}

/** How many sticky notes lie in each quadrant. */
export function quadrantCounts(
  matrix: MatrixElement,
  all: readonly BoardElement[],
  scene: Scene,
): number[] {
  return notesByQuadrant(matrix, all, scene).map((notes) => notes.length)
}

/**
 * The element moved so that its middle keeps its place relative to the
 * quadrant area of the matrix when it changes from `before` to `after`; its
 * size stays.
 */
export function keptInPlace(
  element: BoardElement,
  before: MatrixElement,
  after: MatrixElement,
  scene: Scene,
): BoardElement {
  const from = quadrantArea(before)
  const to = quadrantArea(after)
  const middle = middleOf(element, scene)
  const fx = from.w === 0 ? 0.5 : (middle.x - from.x) / from.w
  const fy = from.h === 0 ? 0.5 : (middle.y - from.y) / from.h
  const dx = Math.round(to.x + fx * to.w - middle.x)
  const dy = Math.round(to.y + fy * to.h - middle.y)
  return dx === 0 && dy === 0 ? element : moved(element, dx, dy)
}

/** The name of a part as it is stored. */
export function partName(matrix: MatrixElement, part: MatrixPart): string {
  if (part === 'x') {
    return matrix.data.xAxis
  }
  if (part === 'y') {
    return matrix.data.yAxis
  }
  return matrix.data.quadrants[Number(part[1])]?.title ?? ''
}

/** The part after this one, or before it with `back`; none at the end. */
export function nextMatrixPart(
  part: MatrixPart,
  back = false,
): MatrixPart | undefined {
  const index = MATRIX_PARTS.indexOf(part) + (back ? -1 : 1)
  return MATRIX_PARTS[index]
}

/** The part with its name set; itself when it already has it. */
export function withPartName(
  matrix: MatrixElement,
  part: MatrixPart,
  name: string,
): MatrixElement {
  if (partName(matrix, part) === name) {
    return matrix
  }
  if (part === 'x') {
    return { ...matrix, data: { ...matrix.data, xAxis: name } }
  }
  if (part === 'y') {
    return { ...matrix, data: { ...matrix.data, yAxis: name } }
  }
  const index = Number(part[1])
  return {
    ...matrix,
    data: {
      ...matrix.data,
      quadrants: matrix.data.quadrants.map((quadrant, at) =>
        at === index ? { ...quadrant, title: name } : quadrant,
      ),
    },
  }
}

/** Types the name of the part being edited: one line, at most the longest name. Inside the editing step. */
export function typeMatrixPart(store: BoardStore, name: string) {
  const matrix = store.editing !== null ? store.get(store.editing) : undefined
  const part = store.editingPart
  if (
    matrix?.type !== 'matrix' ||
    part?.kind !== 'matrix' ||
    !isMatrixPart(part.id)
  ) {
    return
  }
  const clean = name.replace(/[\r\n]+/g, ' ').slice(0, MATRIX_NAME_MAX)
  const next = withPartName(matrix, part.id, clean)
  if (next !== matrix) {
    store.set(next)
  }
}

/** The one selected matrix, if exactly one element is selected and it is a matrix. */
export function selectedMatrix(store: BoardStore): MatrixElement | undefined {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'matrix'
    ? selected[0]
    : undefined
}

function editable(store: BoardStore, id: string): MatrixElement | undefined {
  const matrix = store.get(id)
  return store.canEdit && matrix?.type === 'matrix' && !isLocked(matrix)
    ? matrix
    : undefined
}

/** Gives the matrix the axes, titles and colours of a template. One step; what lies in it stays. */
export function applyTemplate(
  store: BoardStore,
  id: string,
  template: MatrixTemplate,
) {
  const matrix = editable(store, id)
  if (matrix === undefined) {
    return
  }
  store.run(() =>
    store.set({
      ...matrix,
      data: { ...matrix.data, ...templateParts(template) },
    }),
  )
}

/** Shows or hides the counts of notes in the quadrants. One step. */
export function setCountsShown(store: BoardStore, id: string, shown: boolean) {
  const matrix = editable(store, id)
  if (matrix === undefined || (matrix.data.hideCounts !== true) === shown) {
    return
  }
  const data = { ...matrix.data }
  if (shown) {
    delete data.hideCounts
  } else {
    data.hideCounts = true
  }
  store.run(() => store.set({ ...matrix, data }))
}

/** "2×2 matrix, Effort across, Value up; top left: Quick wins, 2 notes; …", for screen readers. */
export function matrixName(matrix: MatrixElement, counts: number[]): string {
  const texts = currentMessages().board.matrix
  const quadrants = matrix.data.quadrants
    .map((quadrant, index) =>
      texts.quadrant(
        texts.where[index] ?? '',
        quadrant.title.trim() === '' ? texts.untitled : quadrant.title,
        counts[index] ?? 0,
      ),
    )
    .join('; ')
  return texts.name(
    matrix.data.xAxis.trim() === '' ? texts.untitled : matrix.data.xAxis,
    matrix.data.yAxis.trim() === '' ? texts.untitled : matrix.data.yAxis,
    quadrants,
  )
}

/** The colour a quadrant is tinted in: its own, or the matrix's. */
export function quadrantColor(
  matrix: MatrixElement,
  index: number,
): ShapeColor {
  return matrix.data.quadrants[index]?.color ?? matrix.data.color
}

/** The elements lying in the matrix. */
export function matrixContents(
  matrix: MatrixElement,
  all: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  return contentsOf(matrix, all, scene)
}

/**
 * The quadrant that sticky notes dragged to the point would land in, to light
 * it up: of the highest matrix under the point that is not dragged itself. None
 * when no note is dragged.
 */
export function quadrantDrop(
  store: BoardStore,
  dragged: readonly BoardElement[],
  point: Point,
): Box | null {
  if (!dragged.some((element) => element.type === 'note')) {
    return null
  }
  const skip = new Set(dragged.map((element) => element.id))
  const all = store.all()
  for (let index = all.length - 1; index >= 0; index--) {
    const element = all[index]
    if (element.type !== 'matrix' || skip.has(element.id)) {
      continue
    }
    const quadrant = quadrantAt(element, point)
    if (quadrant !== undefined) {
      return quadrantBoxes(element)[quadrant]
    }
  }
  return null
}
