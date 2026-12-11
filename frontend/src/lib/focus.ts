/**
 * For `onCloseAutoFocus` of a dialog that was not opened by a trigger of its
 * own, for example from a menu: puts the focus back on what opened it.
 */
export function focusOnClose(opener: HTMLElement | null | undefined) {
  return (event: Event) => {
    if (opener?.isConnected) {
      event.preventDefault()
      opener.focus()
    }
  }
}
