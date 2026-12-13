# Changelog

What changes from one release of Boardcraft to the next. Each version has a section
`## [X.Y.Z]`, newest first; the release on GitHub shows the same text. How a release
is made is described in the [README](README.md#releasing).

## [Unreleased]

### Languages

- Boardcraft speaks English, German, French, Spanish, Italian, Dutch, Polish and
  Portuguese, everywhere including the board, the guest page and the emails. The
  language is chosen in _Settings_ and kept with the account; without a choice
  the browser's language decides. Every language addresses people informally.

### Boards

- Elements can be grouped, so that they are selected, moved, copied and deleted
  as one; a second click on a member picks it alone. Ctrl/⌘ G groups, Ctrl/⌘
  Shift G ungroups.
- Sticky notes, shapes, free text, icons, emoji and images can be rotated with a
  handle, in steps of 15° with Shift, or a quarter turn from the menu.
- An eraser (key `E`) rubs out the parts of pen strokes it passes over and leaves
  the rest as strokes of their own; one drag is one step for undo. The eraser end
  of a stylus erases too, where the browser reports it.
- Every board has a chat: the chat button next to the people opens a panel from
  the right edge (on phones it covers the board), and everybody on the board,
  viewers and guests too, writes to each other there. Messages are kept with the
  board, the button counts what is new, and writers or the owner delete them.
- Owners and editors bring one person or everybody to their own view from the
  menu of an avatar ("Bring Anna to me", "Bring everyone to me"). Whoever is
  brought follows that view and can go back to where they were.

### Around the boards

- The overview loads boards 48 at a time with "Show more boards", and searches on
  the server, so that accounts with thousands of boards open quickly. Folder tiles
  count their boards on the server. `GET /api/boards?view=…` answers a page,
  `GET /api/folders` the folders; `GET /api/boards` without `view` is unchanged.

### Assistants

- An MCP server at `/mcp` lets AI assistants such as Claude read and edit boards
  for a person, with that person's rights; changes are live and in the history.
- Assistants connect through OAuth (custom connectors in Claude) or with a
  personal access token; _Settings → Assistants_ lists and ends them, and
  administrators can switch assistants off.

### Running it

- `backup.sh` writes the database and the uploaded images into one archive while
  Boardcraft runs, also from a timer; `restore.sh` puts such a backup back, on the
  same or a new server. The setup and `update.sh` put both next to `update.sh`.

## [0.1.0]

The first release. Boardcraft is a whiteboard for teams that you run yourself: two
containers and a PostgreSQL database. It is open source under the MIT License.

### Boards

- An infinite canvas with sticky notes, rectangles, ellipses, diamonds, free text,
  a pen and arrows that stay attached to what they connect. Elements snap to the
  grid and to each other, can be aligned and spaced evenly, locked, and dragged
  into a bin to delete them.
- Text labels on arrows and lines.
- Images by pasting, dropping or choosing files, kept in a folder or in an
  S3-compatible object store.
- YouTube and Vimeo videos on the board, which editors can play for everybody in
  step.
- Emoji and more than 7,000 Material Design Icons, reactions on sticky notes,
  mind maps that branch in four directions, to-do lists, timers on the board and a
  timer for the whole board, and a parking lot that shows who is done.
- A note inbox: guests scan a QR code and send sticky notes from their phone,
  without an account.
- Templates shared with everybody on the server.
- Export of a board as a PNG.

### Working together

- Everybody on a board sees every change, the pointers and the selections of the
  others at once. A lost connection is shown, and work done meanwhile arrives when
  it is back.
- Undo and redo take back your own steps only.
- Boards have an owner, editors and viewers; the owner adds people by email or
  hands out invite links per role that can be revoked.

### Accounts and administration

- Registration with a passkey, sign-in with a passkey or a password, optional
  single sign-on through OpenID Connect and optional email.
- The first account becomes the administrator, who can close registration, reset
  passwords, disable or delete accounts and set defaults such as the size of new
  sticky notes.

### Around the boards

- An overview of your boards as tiles, with personal folders, search, _Recent_,
  _Shared with me_ and a trash that keeps deleted boards for 30 days.
- A drafting-board look with an optional glass effect, contrast of at least 4.5:1,
  respect for reduced motion and transparency, and layouts for phones and tablets
  that work with fingers or a keyboard alone.
- The app tells when a newer version is available and installs it with one button.
- Nothing is loaded from other services.

### Running it

- Two images, `ghcr.io/marc2016/boardcraft-server` and
  `ghcr.io/marc2016/boardcraft-frontend`, for `linux/amd64` and `linux/arm64`,
  running as a non-root user with health checks. The database schema is created
  and updated when the server starts.
- `deploy/install.sh` sets Boardcraft up on a server with Docker Compose, and
  `deploy/update.sh` updates it and asks before it changes any setting.
