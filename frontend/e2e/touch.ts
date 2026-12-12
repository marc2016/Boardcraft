import type { CDPSession, Page } from '@playwright/test'

import type { Point } from './board'

/**
 * Fingers on the screen, for the tests on emulated phones and tablets. Playwright
 * has only a tap, so presses, drags and pinches go through the Chrome DevTools
 * Protocol; the device projects run in Chromium.
 */

const sessions = new WeakMap<Page, CDPSession>()

async function session(page: Page): Promise<CDPSession> {
  let found = sessions.get(page)
  if (found === undefined) {
    found = await page.context().newCDPSession(page)
    sessions.set(page, found)
  }
  return found
}

type Finger = Point & { id: number }

async function send(
  page: Page,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  fingers: Finger[],
) {
  await (
    await session(page)
  ).send('Input.dispatchTouchEvent', {
    type,
    touchPoints: fingers.map(({ x, y, id }) => ({
      x,
      y,
      id,
      radiusX: 4,
      radiusY: 4,
      force: 1,
    })),
  })
}

/** Moves the fingers from where they are to where they go, in small steps as a hand does. */
async function moveFingers(
  page: Page,
  from: Finger[],
  to: Finger[],
  steps = 8,
) {
  for (let step = 1; step <= steps; step++) {
    const t = step / steps
    await send(
      page,
      'touchMove',
      from.map((finger, index) => ({
        id: finger.id,
        x: finger.x + (to[index].x - finger.x) * t,
        y: finger.y + (to[index].y - finger.y) * t,
      })),
    )
  }
}

export async function tap(page: Page, point: Point) {
  await send(page, 'touchStart', [{ ...point, id: 0 }])
  await send(page, 'touchEnd', [])
}

/** Two taps at one point, quicker than the board's limit. */
export async function doubleTap(page: Page, point: Point) {
  await tap(page, point)
  await tap(page, point)
}

/** A finger held still at one point, longer than a long press. */
export async function longPress(page: Page, point: Point, ms = 700) {
  await send(page, 'touchStart', [{ ...point, id: 0 }])
  await page.waitForTimeout(ms)
  await send(page, 'touchEnd', [])
}

/** One finger put down at one point and lifted at another. */
export async function swipe(page: Page, from: Point, to: Point) {
  await send(page, 'touchStart', [{ ...from, id: 0 }])
  await moveFingers(page, [{ ...from, id: 0 }], [{ ...to, id: 0 }])
  await send(page, 'touchEnd', [])
}

/** One finger put down at one point and moved to another, where it stays on the screen. */
export async function dragAndHold(page: Page, from: Point, to: Point) {
  await send(page, 'touchStart', [{ ...from, id: 0 }])
  await moveFingers(page, [{ ...from, id: 0 }], [{ ...to, id: 0 }])
}

/** Every finger taken off the screen. */
export async function liftFingers(page: Page) {
  await send(page, 'touchEnd', [])
}

/** Two fingers that start at two points and end at two others. */
export async function twoFingers(
  page: Page,
  from: [Point, Point],
  to: [Point, Point],
) {
  const start = from.map((point, id) => ({ ...point, id }))
  await send(page, 'touchStart', start)
  await moveFingers(
    page,
    start,
    to.map((point, id) => ({ ...point, id })),
  )
  await send(page, 'touchEnd', [])
}

/** Two fingers around a point that spread apart (factor above 1) or come together. */
export async function pinch(page: Page, around: Point, factor: number) {
  const gap = 60
  await twoFingers(
    page,
    [
      { x: around.x - gap, y: around.y },
      { x: around.x + gap, y: around.y },
    ],
    [
      { x: around.x - gap * factor, y: around.y },
      { x: around.x + gap * factor, y: around.y },
    ],
  )
}

/** Fingers that stay on the screen between calls, for gestures the helpers above do not cover. */
export const fingers = {
  down: (page: Page, points: Point[]) =>
    send(
      page,
      'touchStart',
      points.map((point, id) => ({ ...point, id })),
    ),
  move: (page: Page, from: Point[], to: Point[]) =>
    moveFingers(
      page,
      from.map((point, id) => ({ ...point, id })),
      to.map((point, id) => ({ ...point, id })),
    ),
  up: (page: Page) => send(page, 'touchEnd', []),
}
