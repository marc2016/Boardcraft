/** Apple keyboards name the keys differently, and their Ctrl and a click is the right click. */
export function onApple(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.userAgent)
}

/**
 * Whether a click adds an element to the selection or takes it out, as Shift does: with ⌘ on Apple
 * devices and with Ctrl elsewhere. Ctrl on a Mac stays the right click, and the Windows or Super
 * key belongs to the system.
 */
export function togglesSelection(event: {
  ctrlKey: boolean
  metaKey: boolean
}): boolean {
  return onApple() ? event.metaKey : event.ctrlKey
}
