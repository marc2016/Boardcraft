/**
 * A new preview picture of a board was stored. It is made when a board is
 * left, which is also when the overview loads its list: the overview hears of
 * a picture that came a moment later and loads the list again.
 */
const PREVIEW_STORED = 'boardcraft:preview-stored'

export function announcePreviewStored() {
  window.dispatchEvent(new Event(PREVIEW_STORED))
}

/** Calls the listener for every stored preview. Returns how to stop. */
export function onPreviewStored(listener: () => void): () => void {
  window.addEventListener(PREVIEW_STORED, listener)
  return () => window.removeEventListener(PREVIEW_STORED, listener)
}
