## Decisions

- **Layout format** `{ order: string[], hidden: string[] }`, kept as JSON per account.
  The server only checks the shape (known characters, no duplicates, hidden ⊆ order,
  at most 64); only the web app knows which tools exist.
- **Tools added later** are not in a saved order. They are shown and placed right after
  the button they follow by default, so that new tools are found.
- **Select can't be hidden**, so that there is always a way back to selecting.
- **"More tools" appears** when something is hidden or does not fit, as before; it then
  also holds "Customize toolbar…". With the default bar there is no new button, so the
  bar looks exactly as before; the settings page is the way in then.
- **Reordering with up/down buttons** instead of dragging: works with keyboard and
  screen readers without extra code, each move is announced in a status line.
- **Saving**: every change is saved at once (PUT); the hook updates at once and takes
  the server's answer. The server's layout is loaded once per visit and wins over the
  device copy.
- **Migration number** V15 (next free after V14 admin log).
