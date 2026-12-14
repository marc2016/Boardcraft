/**
 * The fonts of shape text. They ship with the app, and a browser downloads a
 * face only once text uses it. Text is wrapped by measuring it, so a face that
 * is not there yet is measured with a fallback; once it has loaded, the
 * measurements are taken again and the text is drawn anew.
 */

import { useEffect, useState } from 'react'

import { cssFont, forgetMeasurements, PLAIN_FACE, type Face } from './text'

const loading = new Map<string, Promise<void>>()
const loaded = new Set<string>()

function fonts(): FontFaceSet | undefined {
  return typeof document !== 'undefined' && 'fonts' in document
    ? document.fonts
    : undefined
}

/** Whether the face is there to measure; also true where fonts cannot be loaded at all. */
function isReady(face: Face): boolean {
  const set = fonts()
  if (face === PLAIN_FACE || set === undefined) {
    return true
  }
  const key = cssFont(face, 16)
  return loaded.has(key) || (!loading.has(key) && set.check(key))
}

/** Loads a face, given as a CSS font, once, however many shapes ask for it. */
export function loadFace(font: string): Promise<void> {
  const set = fonts()
  if (set === undefined) {
    return Promise.resolve()
  }
  let promise = loading.get(font)
  if (promise === undefined) {
    promise = set.load(font, 'Aa').then(
      () => {
        loaded.add(font)
        forgetMeasurements()
      },
      () => {
        loaded.add(font)
      },
    )
    loading.set(font, promise)
  }
  return promise
}

/** Draws the component again once the face has loaded, if it was not there yet. */
export function useFace(face: Face): void {
  const [, setLoaded] = useState(0)
  const font = cssFont(face, 16)
  const ready = isReady(face)
  useEffect(() => {
    if (ready) {
      return
    }
    let live = true
    void loadFace(font).then(() => {
      if (live) {
        setLoaded((count) => count + 1)
      }
    })
    return () => {
      live = false
    }
  }, [font, ready])
}
