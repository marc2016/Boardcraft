# Design

## Context

`MoveDialog` files a board with `fileBoard(id, folderId | null)` and the overview reloads through `useBoards().reload`. The sidebar lives in the shell, above `BoardsProvider`.

## Decisions

- **Native HTML drag and drop** with an own type `application/x-boardcraft-board` holding `{ id, folderId }`. The tile's link is draggable anyway; only drop targets that see this type accept the drop, so dragging a board's link into another app still works as a link. No library.
- **Drop targets:** folder tiles (target its id), the "All boards" link of the path in a folder, and the sidebar entry "All boards" (both target `null`). A board dropped where it already is changes nothing.
- **Telling the overview.** A drop calls `fileBoard` and then sends the window event `boardcraft:boards-changed`, which `BoardsProvider` answers with a reload; that also covers the sidebar, which sits outside the provider. A failed request is shown as the usual error alert of the page (through an event detail) — kept simple: the overview reloads and the board stays where it was.
- **Feedback:** a target under a dragged board gets the `ring-2 ring-primary` of a focused control; a live region says "Moved “Name” to “Clients”" or "to All boards".
- **Touch** gets no drag: HTML drag and drop between tiles is unreliable on phones, and a long press on a link opens the system menu there. The menu entry covers it.

## Risks

- `dragover` fires often; the handlers only check the type list and set state when the target changes.
