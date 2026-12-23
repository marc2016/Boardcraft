# Changelog

What changes from one release of Boardcraft to the next. Each version has a section
`## [X.Y.Z]`, newest first; the release on GitHub shows the same text. How a release
is made is described in the [README](README.md#releasing).

## [Unreleased]

### Boards

- Link cards: paste a web address onto a board, or choose "Link" in the toolbar, and
  a card shows the page's title, description, site icon and preview picture. The
  server reads the page once and keeps the picture; the button in the card's corner
  opens the page in a new tab. Administrators can turn the reading off with
  `BOARDCRAFT_LINKS_PREVIEWS=false`.
- An AI assistant on every board: the sparkle button next to the chat opens a panel
  in which you describe what you want, for example "make a retro with three
  columns" or "sort the selected notes by topic". The assistant reads and changes
  the board with your rights and shows its steps as they happen; one undo takes a
  whole request back, and deleting more than 20 elements waits for your yes.
  Viewers can ask about a board without changing it. It needs an API key of
  Anthropic (Claude), Google Gemini, OpenAI, Mistral or OpenRouter, which the owner
  stores in the board settings; the board then has its own daily limits.
- Shapes that the assistant makes are high enough for their text at the size it chose
  for it, instead of keeping their usual size until someone changed their format and
  they suddenly grew.
- The assistant works with Google Gemini: every request ended with "The assistant
  could not finish the request", because Gemini does not take the description of two
  tools as it was.
- Anonymous areas: the new tool _Anonymous area_ (key `O`) draws a frame on the
  board. While someone's pointer is inside it, the others do not see it, nor who
  selected what lies in it. The area is moved, resized and renamed like a room of a
  breakout and takes what lies in it along.
- 2×2 matrices: the new tool _2×2 matrix_ (key `X`) places two named axes and four
  quadrants, ready as "Effort / value"; "Urgent / important", "Probability / impact"
  and a blank one are in its settings. Sticky notes dropped on it keep their place,
  move along with it and stay among the quadrants when it is resized; each quadrant
  shows how many notes it holds. A double click renames a quadrant or an axis, and
  the assistant reads which notes lie in which quadrant.

### Administration

- _Administration → Features → AI assistant on boards_: switch the assistant on or
  off for the server, store one API key for all boards (also for an own server that
  speaks the OpenAI API, such as Ollama), choose its model, set how many requests a
  person has per day, allow or forbid keys of boards, and see this month's usage.
- Addresses of disposable email services can no longer be used to register or be
  set later. The list of these domains comes with Boardcraft and is refreshed daily;
  administrators block more domains and allow wrongly listed ones under
  _Administration → Disposable email addresses_. Existing accounts keep their address.
- The administration page opens with a server cockpit: people online, open
  boards, live connections and registered accounts, a chart of the last hour and
  one card per server instance with its version, running time, memory and
  database connections. It refreshes every 5 seconds and shows counts only.
- The administration is split into sections with their own addresses: Overview
  (the cockpit), Accounts, Settings, Features and Log, reached through tabs under the
  heading. It now uses the whole width of the window.

### Running it

- New setting `BOARDCRAFT_ENCRYPTION_KEY`, under which API keys of the assistant
  are stored encrypted. `install.sh` creates it and `update.sh` offers a value when
  it is missing; without it everything works as before, only no key can be stored.
- The server runs on Spring Boot 4.2.
- `sh update.sh` in a terminal shows a menu: update now (Enter, as before), switch
  to another version, back up, restore a backup, show the status or the logs, and
  switch automatic updates on or off. With options or from a timer it updates
  directly, as before.
- `update.sh` fetches the newest `update.sh` first and lets it do the run, so an
  older copy in the folder no longer stays behind.
- Automatic updates run `update.sh --auto` every night from the user's crontab. They
  ask nothing, never change `.env`, write to `update.log`, and make a backup into
  `backups/auto` (the newest 7 are kept) before restarting containers whose images
  changed.

## [0.2.0]

Everything since the first release, among it the MCP server for AI assistants and
Boardcraft in eight languages.

### Languages

- Boardcraft speaks English, German, French, Spanish, Italian, Dutch, Polish and
  Portuguese, everywhere including the board, the guest page and the emails. The
  language is chosen in _Settings_ and kept with the account; without a choice
  the browser's language decides. Every language addresses people informally.
- The emoji and icon search understands words in every one of these languages.

### Boards

- Elements can be grouped, so that they are selected, moved, copied and deleted
  as one; a second click on a member picks it alone. Ctrl/⌘ G groups, Ctrl/⌘
  Shift G ungroups.
- Sticky notes, shapes, free text, icons, emoji and images can be rotated with a
  handle, in steps of 15° with Shift, or a quarter turn from the menu.
- An eraser (key `E`) rubs out the parts of pen strokes it passes over and leaves
  the rest as strokes of their own; one drag is one step for undo. The eraser end
  of a stylus erases too, where the browser reports it.
- Drawing with a stylus such as the Apple Pencil follows its pressure, ignores the
  palm, and lets a finger move the view.
- Sticky notes stack on each other, note pads tear off new sticky notes, and
  tables sort sticky notes into rows and columns. Sticky notes and the note pad
  have a new look that matches the board.
- Comments on elements, with a badge that counts them.
- Editors upload their own MP4 and WebM videos besides YouTube and Vimeo; guests
  can play them too. SVG images are allowed.
- Mind map topics can carry an emoji or an icon, for example for pro and contra.
- A minimap, and a button next to it (Shift+1) that shows the whole board.
- Follow another person's view by their picture in the people island.
- "Show to everyone" highlights an element, and everybody else can jump to it.
- Live reactions: six emoji that rise through the middle of everybody's screen.
- Typing `:` and a name places an emoji; arrows can be drawn with the keyboard.
- Copy and paste elements between boards. Two people typing in the same text at
  once no longer overwrite each other.
- The toolbar shows the tools each person chooses, folds into two rows or columns,
  and can be placed anywhere on the screen.
- A board can have several owners with equal rights.
- Breakout rooms for workshops: owners and editors split everybody into named
  rooms on the board, by hand or shuffled, with an optional time on the board
  timer, and bring them back together.
- Export a board as PDF, or as a Boardcraft file that can be imported again.
- The time machine keeps the history of a board and plays it back.
- Picking several elements in Safari no longer marks the text of the whole page.
- Every board has a chat: the chat button next to the people opens a panel from
  the right edge (on phones it covers the board), and everybody on the board,
  viewers and guests too, writes to each other there. Messages are kept with the
  board, the button counts what is new, and writers or the owner delete them.
- Owners and editors bring one person or everybody to their own view from the
  menu of an avatar ("Bring Anna to me", "Bring everyone to me"). Whoever is
  brought follows that view and can go back to where they were.

### Working together

- Guests join a board through a link without an account, under a name of their
  choice, once an administrator switches guest links on; owners hand out and
  revoke them.
- People added to a board, or to a shared folder, get an email; registered people
  are suggested while typing.

### Around the boards

- Folders inside folders, boards dragged into folders, and shared folders with
  members, invite links and editors who organise them. The overview shows folders
  together with their boards.
- The overview loads boards 48 at a time with "Show more boards", and searches on
  the server, so that accounts with thousands of boards open quickly. Folder tiles
  count their boards on the server. `GET /api/boards?view=…` answers a page,
  `GET /api/folders` the folders; `GET /api/boards` without `view` is unchanged.
- A dark colour scheme, and the pages beside the board lie on one pane.
- A profile picture, cropped when it is chosen, and deleting one's own account.

### Assistants

- An MCP server at `/mcp` lets AI assistants such as Claude read and edit boards
  for a person, with that person's rights; changes are live and in the history.
- Assistants connect through OAuth (custom connectors in Claude) or with a
  personal access token; _Settings → Assistants_ lists and ends them, and
  administrators can switch assistants off.

### Administration

- A page per account, where administrators edit it, sign it out everywhere, or
  act on several accounts at once; the account list is paged and searched on the
  server.
- Administrators create accounts and invite the people by email.
- A log of what administrators did.

### Running it

- `backup.sh` writes the database and the uploaded images into one archive while
  Boardcraft runs, also from a timer; `restore.sh` puts such a backup back, on the
  same or a new server. The setup and `update.sh` put both next to `update.sh`.
- Browser tests run in Chromium, Firefox and WebKit, and against the real server.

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
