import { describe, expect, it } from 'vitest'
import {
  fitted,
  PANEL_MARGIN,
  PANEL_MIN_HEIGHT,
  PANEL_MIN_WIDTH,
  resized,
} from './panelBox'

const window = { w: 1200, h: 800 }

describe('panel boxes', () => {
  it('stay inside the window', () => {
    expect(fitted({ x: 1100, y: -50, w: 320, h: 500 }, window)).toEqual({
      x: 1200 - PANEL_MARGIN - 320,
      y: PANEL_MARGIN,
      w: 320,
      h: 500,
    })
  })

  it('are no smaller than the least size and no larger than the window', () => {
    expect(fitted({ x: 100, y: 100, w: 10, h: 10 }, window)).toMatchObject({
      w: PANEL_MIN_WIDTH,
      h: PANEL_MIN_HEIGHT,
    })
    expect(fitted({ x: 0, y: 0, w: 5000, h: 5000 }, window)).toEqual({
      x: PANEL_MARGIN,
      y: PANEL_MARGIN,
      w: 1200 - 2 * PANEL_MARGIN,
      h: 800 - 2 * PANEL_MARGIN,
    })
  })

  it('keep the opposite edge when an edge is dragged', () => {
    const box = { x: 500, y: 100, w: 320, h: 500 }
    expect(resized(box, { left: true }, -80, 0)).toEqual({
      x: 420,
      y: 100,
      w: 400,
      h: 500,
    })
    expect(resized(box, { right: true, bottom: true }, 40, 60)).toEqual({
      x: 500,
      y: 100,
      w: 360,
      h: 560,
    })
    // Past the least size the edge stops.
    expect(resized(box, { top: true }, 0, 400)).toEqual({
      x: 500,
      y: 100 + 500 - PANEL_MIN_HEIGHT,
      w: 320,
      h: PANEL_MIN_HEIGHT,
    })
  })
})
