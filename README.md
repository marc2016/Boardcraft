<p align="center">
  <img src="frontend/public/favicon.svg" width="72" height="72" alt="">
</p>

<h1 align="center">Boardcraft</h1>

<p align="center">
  <strong>The whiteboard your team hosts itself.</strong><br>
  An infinite canvas with sticky notes, tables, mind maps, timers and live cursors,<br>
  delivered as two small containers next to a PostgreSQL database.
</p>

<p align="center">
  <a href="https://github.com/marc2016/Boardcraft/actions/workflows/ci.yml"><img src="https://github.com/marc2016/Boardcraft/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  &nbsp;·&nbsp;
  <a href="https://marc2016.github.io/Boardcraft/">Website</a>
  &nbsp;·&nbsp;
  <a href="https://marc2016.github.io/Boardcraft/#film">Film (3 min)</a>
  &nbsp;·&nbsp;
  <a href="#try-it">Try it</a>
  &nbsp;·&nbsp;
  <a href="#roadmap">Roadmap</a>
</p>

<p align="center">
  <img src="website/assets/app-workshop-wide.png" width="860" alt="A workshop board in Boardcraft: a mind map, a timer, a parking lot, a to-do list, a stack of sticky notes, a note with reactions and a comment, the pointers of two other people, the toolbar at the bottom and the people on the board at the top right">
</p>

> **Status: in early development, growing fast.** Version 0.2.0 is the newest
> release, and `main` keeps growing: see [What works today](#what-works-today).
> Releases are listed on [GitHub](https://github.com/marc2016/Boardcraft/releases) and
> in [`CHANGELOG.md`](CHANGELOG.md); the image tag `latest` is the newest of them.

## Contents

- [What works today](#what-works-today)
- [Screenshots of the app](#screenshots-of-the-app)
- [Roadmap](#roadmap)
- [Try it](#try-it)
- [Stack](#stack)
- [Repository layout](#repository-layout)
- [Development](#development)
- [Running a published image](#running-a-published-image)
- [Website](#website)
- [Screenshots](#screenshots)
- [Licence](#licence)

## What works today

Everything below is on `main`. The [website](https://marc2016.github.io/Boardcraft/)
shows the same with more pictures and short videos of the app at work.

### The canvas

- **An infinite board.** Move the view with the wheel, the space bar, the right mouse
  button or two fingers,
  zoom at the pointer, find your way with the minimap, and bring everything back into
  view with _Show everything_ (`Shift`+`1`).
- **Sticky notes** in six colours, drawn as paper cards with rounded corners. The
  colour and size you last chose are kept on your device; the administrator sets the
  size of new notes (96 to 288). Text that no longer fits gets smaller, down to 10 px,
  before the note grows.
- **Shapes and text.** Rectangles, ellipses and diamonds in fifteen colours with
  backgrounds you can see through, and free text in three sizes. The text in a shape
  is aligned horizontally and vertically, in four fonts (sans-serif, serif, monospace,
  handwriting) and four sizes, bold, italic, underlined or struck through.
- **Pen, highlighter and eraser.** Writing on a sticky note stays on the note and
  moves with it. The eraser (`E`) rubs out only the parts of strokes it passes over;
  one drag is one step for undo.
- **Arrows that stay attached** to what they connect. They dock to the middle of a
  side, run straight, at right angles or in a curve, carry six kinds of heads, solid,
  dashed or dotted, and a text label in the middle. A click on a docking point adds
  the next element with its arrow; _Connect with arrows_ joins a selection in order,
  and `Alt`+`Shift`+arrow key makes a connected copy.
- **Images** by pasting, dropping or choosing files (PNG, JPEG, GIF, WebP and SVG up
  to 10 MB; SVG is cleaned on the server).
- **Videos.** Upload MP4 and WebM files, or paste a YouTube or Vimeo link: the board
  shows title and picture, fetched once by the server, and nothing is loaded from the
  provider until somebody presses play. _Play for everybody_ keeps the board in step.
- **Emoji and icons.** Every emoji, drawn the same on every device, and more than
  7,000 Material Design Icons in the fifteen colours. Type `:` and a name on the
  board to place an emoji at the pointer.
- **Order without effort.** Snapping to the grid and to other elements with guide
  lines, align and space evenly, group (`Ctrl`/`⌘`+`G`), rotate in steps of 15° with
  `Shift`, lock elements, and drag what you no longer need into the bin.
- **Copy and paste between boards**, images included, and undo and redo of your own
  steps only.

### Workshop tools

- **Tables** with named columns and optional rows. Sticky notes dropped into a cell
  line up in reading order, rows grow with their notes, each column counts its notes,
  and the table moves with everything in it.
- **Mind maps** (`M`) that grow in four directions, with one colour per branch.
  `Tab` adds a child, `Enter` a sibling, the arrow keys walk the map, `Ctrl`/`⌘`+`/`
  folds a branch, and "+" buttons on a topic work with mouse, trackpad and finger.
- **Timers.** Countdowns and stopwatches as elements, several at once, and a timer for
  the whole board from the board menu. Everybody sees the same time; the end sound can
  be muted. Viewers watch, editors control.
- **A parking lot** where people park their pointer when they are done, counted
  against everybody on the board ("2 of 3 done").
- **To-do lists** that several people tick and write at once without overwriting
  each other.
- **Note pads and stacks.** Tear new notes off a pad. Drop a note onto another to
  stack them; a stack moves as one, can be spread out in a row or a grid, and gives
  its top note.
- **Reactions, live reactions and comments.** Six quick reactions or any emoji on a
  sticky note; 👍 ❤️ 👏 😂 😮 🎉 from the button next to the people rise through the
  middle of every screen for a moment, without being stored; comments on any element, which viewers
  may write too.
- **A note inbox for guests** (`Q`). Opened for 30 minutes, 2 hours or a day, it shows
  a QR code; whoever scans it gets sticky notes on their phone, may give a name, and
  sends notes that land in the inbox for everybody. Guests see nothing else of the
  board. The server takes at most 10 notes a minute from one phone, 30 from one
  network address and 300 per opening, each up to 500 characters.
- **Dot voting.** A dot pool (`D`) gives dots in up to six colours to drag onto what
  you vote for, named with initials or anonymous; while somebody takes an anonymous
  dot, the others do not see their pointer.
- **Mood meters** (`U`). Everybody moves their own slider from a sad to a happy face;
  the meter shows every answer and the average, named or anonymous.
- **Anonymous areas** (`O`). A frame inside which nobody sees the others' pointers or
  selections, for votes and feedback without being watched.
- **Breakout rooms.** Owners and editors split everybody into named rooms on the
  board, by hand or shuffled, with an optional time on the board timer, and bring
  them back together.
- **Templates** that a board's owner publishes for everybody on the server, with
  ratings and search.

### Working together

- **Live.** Everybody on a board sees every change, the pointers and selections of
  the others at once. Two people typing in the same text are merged, not
  overwritten. A lost connection is shown, and work done meanwhile arrives when it is
  back.
- **Follow someone** by clicking their picture: your view follows theirs. Owners and
  editors bring one person or everybody to their own view ("Bring everyone to me"),
  and whoever is brought can go back to where they were.
- **Show it to everyone.** Highlight an element, and everybody else gets a note with
  your name and jumps there with one press.
- **A chat on every board.** The chat button next to the people opens a panel from
  the side for everybody on the board, viewers and guests too. Messages stay with the
  board, and the button counts what is new. The chat and the assistant panel can be
  moved and resized, and stay where each person put them.
- **The time machine.** Every change is a step, kept for 90 days. Play a board back at
  1×, 4× or 16×, see who made each step, and restore an earlier state as one change
  that undo can take back. Owners switch it off per board, administrators for the
  server.
- **Roles.** A board has owners, editors and viewers; one or several owners. Add people by email address,
  with suggestions from the server's accounts, or hand out an invite link per role
  that can be revoked. With a mail server, people hear by email when they are added.
  An owner can make other members owners too.
- **Guest links.** Once an administrator switches them on, the owner hands out a link
  to view and one to edit. Whoever opens it joins under a name of their choice,
  without an account, and is marked as a guest; guests never become members, but react
  to sticky notes. Whoever is signed in may join with their account instead, as a
  member with the link's role. See
  [Sharing a board](#sharing-a-board).

### AI assistants

Boardcraft has its own MCP server, so that Claude and other assistants read and edit
boards for one person, with exactly that person's rights. Add the address from
_Settings → Assistants_ as a custom connector, sign in as usual and agree on a consent
page; scripts and other clients use a personal access token with a scope and an
expiry. Edits appear live for everybody and in the board's history; locked elements
stay locked. See [AI assistants (MCP)](#ai-assistants-mcp).

Scripts and other tools use the **public REST API** under `/api/v1`, described with
OpenAPI and with a Swagger page to try it out: list and create boards, read their
elements and create, change and delete them, live for everybody on the board. A
token works for the whole account or, made in a board's settings, for that board
only. See [Public API](#public-api).

Every board also has an **assistant panel**: describe what you want, such as "make a
retro with three columns" or "sort the selected notes by topic", and the assistant
reads and changes the board for you, with your rights. Its steps show as they happen,
one undo takes a whole request back, and deleting more than 20 elements waits for
your yes. It works with an API key of Anthropic (Claude), Google Gemini, OpenAI,
Mistral or OpenRouter, or with a server of your own such as Ollama: one key for the
whole server, or one per board. Besides notes, shapes and arrows it builds mind maps,
tables, to-do lists, timers, dot pools, mood meters and note inboxes, draws with the
pen, from a quick sketch to a detailed picture of hundreds of strokes, formats, locks, copies and tidies up, and runs timers, breakouts,
dots and inboxes when asked.
Requests can be typed, spoken or come with up to four pictures; answers point to the
elements they are about, ask back with options to tap, and summarise results, themes,
votes and next steps with one tap, which it builds on the board or writes as a
results document to save as PDF. It reaches other boards only after the person
allows each one, and keeps each person's conversation encrypted for them alone. See
[The assistant on a board](#the-assistant-on-a-board).

### Your boards

- **Overview** as tiles with a picture of each board, _Recent_, _Shared with me_ and
  search.
- **Folders in folders**, up to eight levels; drag a board onto a folder to file it.
- **Shared folders.** Share a folder by email or with an invite link per role, and
  the people become members of every board you own in it, at any depth. Editors
  create boards and folders in it and arrange it; viewers see it read only; people
  hear by email when a folder is shared with them.
- **A trash** that keeps a deleted board for 30 days.
- **In and out.** Export a board as a PNG, as a PDF (fit to the board, A4, A3 or
  Letter), or as a Boardcraft file with its images that any Boardcraft server imports
  again.

### Accounts and administration

- **Sign-in** with a passkey or a password, optional single sign-on through OpenID
  Connect and optional email. A profile picture, cropped to a square, replaces the
  initials. People can delete their own account; boards they shared go to the next
  member.
- **The first account becomes the administrator**, who can open or close
  registration, find, sort, filter and page through accounts, open a page per account
  with its boards, sessions and recent sign-ins, edit accounts, remove ways to sign
  in, sign someone out everywhere, disable, enable or delete several accounts at
  once, and make others administrators. The administration is split into an overview
  with the load of the server, accounts, settings, features and a log.
- **No throwaway addresses.** Registration refuses disposable email addresses from a
  list that updates itself daily; administrators add or allow domains.
- **Inviting people.** Administrators create accounts with a name, an address and a
  language, also with registration closed; the person chooses a password through a
  link that works once for 7 days.
- **Server settings** for the size of new notes, guest links, videos and the size of
  uploaded videos, board history and assistants, the assistant's key for all boards
  and a speech service, and a log of what administrators did.

### Look, languages and devices

- **A drafting board behind every page**, floating surfaces in a glass look that each
  person can switch off, and a light, dark or system colour scheme; boards stay light
  paper.
- **Eight languages:** English, German, French, Spanish, Italian, Dutch, Polish and
  Portuguese, chosen per account: every screen, the board included, and the emails.
- **Your toolbar.** Choose which tools it shows and in which order, dock it to any
  edge or place it anywhere on the screen, and fold it into two rows or columns with
  one button. The choice follows the
  account.
- **Phones, tablets and pencils.** Everything works with fingers alone: double-tap to
  edit text, hold a finger for menus, pinch to zoom. An Apple Pencil draws with
  pressure, a resting hand is ignored, the finger moves the view, and the eraser end
  erases.
- **Readable and considerate.** Text keeps a contrast of at least 4.5:1, everything
  works with a keyboard alone, and the app follows the system's wish for less motion
  and less transparency.
- **Always current.** The app tells when a newer version is deployed and switches with
  one button.

### Running it

- **Two images** for `linux/amd64` and `linux/arm64` that run as a non-root user and
  report their health; the database schema is created and updated at start.
- **Scripts** to set up (`install.sh`), update (`update.sh`), back up (`backup.sh`)
  and restore (`restore.sh`) a server, see
  [Running a published image](#running-a-published-image).
- **Images** in a folder next to the database or in an S3-compatible object store.
- **Nothing phones home.** Typeface, icons and emoji ship with the app. It makes no
  request to any other service.

## Screenshots of the app

<p>
  <img src="website/assets/app-workshop-wide.png" width="860" alt="A workshop board: a mind map with four branches, a ten-minute timer, a parking lot in which two people have parked, a to-do list, a stack of sticky notes, a note with reactions and a comment, a note pad, an emoji and an icon, and the pointers of two other people">
</p>

| The assistant on a board | Dot voting and a mood meter |
| --- | --- |
| <img src="website/assets/app-assistant.png" alt="A retrospective with the assistant panel open: asked what the votes say, it lists the notes with the most dots as links and the average of the mood meter"> | <img src="website/assets/app-voting.png" alt="Six sticky notes with dots on them, a dot pool and a mood meter in an anonymous area"> |
| **Tables** | **Guests by QR code** |
| <img src="website/assets/app-table.png" alt="A table with the columns To do, Doing and Done and eight sticky notes sorted into them"> | <img src="website/assets/app-inbox.png" alt="A note inbox with a QR code and five sticky notes sent by guests"> |
| **Guest links** | **Sharing a board** |
| <img src="website/assets/app-guest-links.png" alt="The guest links of a board: a link to edit until December 19 and the guests Sam and Kim who came through it"> | <img src="website/assets/app-sharing.png" alt="The settings dialog of a board with three people, their roles and an invite link"> |
| **Comments** | **Emoji and icons** |
| <img src="website/assets/app-comments.png" alt="A sticky note selected, with the comments panel open at the right"> | <img src="website/assets/app-picker.png" alt="The picker for emoji and icons open above the toolbar"> |
| **An assistant asks to connect** | **Assistants in the settings** |
| <img src="website/assets/app-connect.png" alt="The consent page on which Claude asks to use the boards"> | <img src="website/assets/app-assistants.png" alt="The settings section Assistants with Claude connected and an access token"> |
| **Dark scheme, in German** | **Appearance and toolbar settings** |
| <img src="website/assets/app-boards-dark.png" alt="The overview of boards in the dark scheme and in German"> | <img src="website/assets/app-settings.png" alt="The settings at Appearance and Toolbar"> |

### Working on a board

Tools sit in a bar that snaps to any edge of the window or stays where you put it.
The sticky note and the shape tool open a small flyout to choose from, and a bar at
the selection offers colour, duplicate, order, lock, comments and delete.
Shift-click, ⌘-click on a Mac or Ctrl-click on Windows and Linux adds an element to
the selection or takes it out.
Viewers see everything and can move around, but not change the board.

<p>
  <img src="docs/screenshots/board-editing.png" width="860" alt="The sprint planning board with one sticky note selected: handles at its corners, a small bar above it, and the colours of the sticky note in a flyout above the toolbar">
</p>

### The overview of boards

<p>
  <img src="docs/screenshots/boards.png" width="860" alt="The overview of boards: a floating sidebar, two folders as flat tiles and five boards as tiles that each show a picture of the board">
</p>

### Sharing a board

Name, people, invite links and details of a board are in one dialog. It opens from
the menu of a tile and from the _Share_ button on the page of a board; what it lets
you change depends on your role. An owner can make other members owners as well;
all owners can do the same, and a board always keeps at least one. To hand a board
over, make the person an owner and leave the board.

<p>
  <img src="docs/screenshots/board-settings.png" width="860" alt="The settings dialog of a board over the dimmed overview: the name, three people with their roles, a field to add a person, and an invite link for editors with buttons to copy and to revoke it">
</p>

Guest links let people without an account onto a board, once an administrator has
switched them on under _Administration → Guest links_ (they are off on a new
instance). The owner creates one link to view and one to edit, each for 1, 7 or 30
days or until revoked. Whoever opens it gives a name and is on the board live, marked
as a guest; guests never become members, cannot react, comment, upload, export or
open the time machine, and see no email addresses. The owner sees the guests of each
link and can remove one; revoking the link, its end, the trash or the switch takes
every guest off at once. At most 20 guests join from one network address in ten
minutes, and at most 30 are on a board at the same time.

### Signing in

<p>
  <img src="docs/screenshots/sign-in.png" width="860" alt="The sign-in page: the Boardcraft logo above a floating card with fields for email address and password, a button for passkeys and a link to register">
</p>

### The glass look, on and off

The setting lives under _Settings → Appearance_ and is remembered per browser.

| Glass look on | Glass look off |
| --- | --- |
| <img src="docs/screenshots/settings-glass.png" alt="The settings page with translucent surfaces that let the drafting board show through"> | <img src="docs/screenshots/settings-plain.png" alt="The same settings page with solid white surfaces"> |

### On a phone

<p>
  <img src="docs/screenshots/phone-board.png" width="260" alt="A board on a phone: the name of the board and the people at the top, undo and zoom below them, the toolbar at the bottom">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-boards.png" width="260" alt="The overview on a phone: a header with the logo and a button that opens the navigation, then the folders and the boards below each other">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-navigation.png" width="260" alt="The navigation opened as a panel over the page on a phone">
</p>

All pictures are taken from the real app by `npm run screenshots` in `frontend/`. Short
videos of the app at work are on the [website](https://marc2016.github.io/Boardcraft/#motion).

## Roadmap

| Step | What it brings | State |
| --- | --- | --- |
| The first plan | Foundation and container images, the look and the app shell, accounts with passkeys and single sign-on, boards and sharing, and the real-time whiteboard | Done |
| Release 0.1.0 | The first release, with a changelog, release notes on GitHub, published images and the MIT License | Done |
| Release 0.2.0 | Groups, rotation, eraser, Apple Pencil input, stacks, note pads, tables, comments, live reactions, the time machine, follow mode, minimap, PDF and file export, nested and shared folders, dark scheme, eight languages throughout, MCP server for assistants, richer administration, backup and restore, guests through a link, own video uploads and a chat on every board | Done |
| Since 0.2.0 | The assistant panel on every board with spoken requests, pictures, summaries, conclusions and a results document, dot voting, mood meters, anonymous areas, formatted text in shapes, reactions from guests, movable panels and an administration in sections | Done, on `main` |
| More for assistants | MCP resources and prompts ([#198](https://github.com/marc2016/Boardcraft/issues/198)), assistant edits marked in the history ([#196](https://github.com/marc2016/Boardcraft/issues/196)) | Planned |
| Later | Formatted text in sticky notes ([#349](https://github.com/marc2016/Boardcraft/issues/349)), links to Jira ([#316](https://github.com/marc2016/Boardcraft/issues/316), [#317](https://github.com/marc2016/Boardcraft/issues/317)), several server instances ([#19](https://github.com/marc2016/Boardcraft/issues/19)) | Planned |

Every feature starts as a written proposal with requirements, a design and a task
list, linked to its issue. They live in [`openspec/`](openspec/) next to the code.

### To do

What is still missing is kept as
[GitHub Issues](https://github.com/marc2016/boardcraft/issues). The labels show the
state (`status: open`, `status: in progress`) and the area (`area: release`,
`area: board`, `area: around`). How the two of us and our agents keep it up to date
is described in [`AGENTS.md`](AGENTS.md).

## Try it

You need Git and Docker. This builds the two images from the source, the frontend and
the server, and starts them together with a database:

```bash
git clone https://github.com/marc2016/Boardcraft.git
cd Boardcraft
docker compose --profile app up --build
```

Then open <http://localhost:8080> and register. The first account becomes the
administrator. To run it on a server, see
[Running a published image](#running-a-published-image).

## Stack

| Part       | Technology                                                    |
| ---------- | ------------------------------------------------------------- |
| Frontend   | React, TypeScript, Vite, Tailwind CSS, shadcn/ui              |
| Backend    | Java 25, Spring Boot 4.2, Flyway                              |
| Database   | PostgreSQL                                                    |
| Delivery   | Two container images on GitHub Container Registry, built by CI |

Boardcraft runs as two containers plus a PostgreSQL database:

```
browser ──▶ frontend ──▶ server ──▶ PostgreSQL
            web app      API
```

- The **frontend** container is a web server (nginx) that delivers the built web app.
  It is the only entry point for browsers and forwards everything under `/api/` to the
  server, so the web app and the API share one origin.
- The **server** container is the Spring Boot application with the API, the health
  endpoint and the database migrations. It does not deliver the web app.

## Repository layout

```
backend/             Spring Boot application (Maven) and the Dockerfile of the server image
frontend/            React web app (Vite), the Dockerfile of the frontend image and its
                     web server rules (nginx/)
compose.yaml         PostgreSQL for development, plus both containers behind a profile
.env.example         The settings of compose.yaml; copy to .env to change them
deploy/              Runs the published images on a server: install.sh, update.sh,
                     backup.sh, restore.sh, compose.yaml and .env.example
scripts/             Smoke test that starts both containers and checks them together,
                     and tests of the setup, update, backup and restore scripts
website/             Product website, published to GitHub Pages
docs/screenshots/    Pictures of the app used in this README
.github/workflows/   CI, image publishing and the website
openspec/            Specifications, designs and task lists
```

## Development

Requirements: JDK 25, Node.js 24 and Docker.

Start the backend. It starts PostgreSQL from `compose.yaml` by itself and listens on
port 8080:

```bash
cd backend
./mvnw spring-boot:run
```

Start the frontend in a second terminal. The dev server proxies `/api` to the
backend:

```bash
cd frontend
npm install
npm run dev
```

Then open <http://localhost:5173> and register; the first account becomes the
administrator. Started this way, the backend takes `http://localhost:5173` as the
address of the application, so passkeys work in development too.

### Settings and data

All settings of `compose.yaml` (database name, user, password and port, the port of
the application, the image names, and the optional OIDC provider and mail server)
come from a file `.env` next to it. The file is
optional: without it the values in [`.env.example`](.env.example) apply. Copy that
file to `.env` to change them; `.env` is not committed.

The development database keeps its files in `./data`, which is not committed
either. Delete that folder to start with an empty database. Uploaded images go to
`./files`, also not committed, both with `./mvnw spring-boot:run` and with the
`app` profile. To try the S3 store instead, start the stand-in S3 server with
`docker compose --profile s3 up -d s3` and set the S3 settings from `.env.example`
(endpoint `http://localhost:9090`, or `http://s3:9090` for the `app` profile, bucket
`boardcraft`, any keys) together with an empty `BOARDCRAFT_FILES_DIR=`.

### Checks

Backend, including integration tests against a real PostgreSQL (needs Docker):

```bash
cd backend
./mvnw verify
```

Frontend:

```bash
cd frontend
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`npm run test:e2e` runs the end-to-end tests in `frontend/e2e/` with Playwright: the
built app in a real browser, with the server's answers mocked, so no backend is
needed. They cover what the unit tests cannot see, such as styles, motion, contrast
and layout. Install the browser once with `npx playwright install chromium`.

`npm run test:e2e:real` runs the browser tests in `frontend/e2e-real/` against a
running instance, with nothing mocked: they register accounts, create a board, store a
note and check that a second person sees changes live. They use
`BOARDCRAFT_REAL_URL` (default `http://127.0.0.1:18080`, the address of the smoke test
below). Against the development setup, start the server with
`BOARDCRAFT_BASE_URL=http://localhost:5173 ./mvnw spring-boot:run` and the web app with
`npm run dev -- --port 5173`, then run
`BOARDCRAFT_REAL_URL=http://localhost:5173 npm run test:e2e:real`.

### Design conventions

The look of the web app is defined once, in `frontend/src/index.css`, and reused
everywhere else:

- **Icons**: [Material Design Icons](https://pictogrammers.com/library/mdi/) only,
  in their outline variants, imported from `@mdi/js` and rendered with
  `frontend/src/components/Icon.tsx`. The shadcn/ui CLI ships its components with
  Lucide icons, and `lucide-react` is not installed: replace the icons of every
  component you add. Icons on a board come from the same set: `npm run icons`
  (part of `dev` and `build`) copies every icon of `@mdi/svg` into
  `public/assets/icons/`, with its Apache-2.0 licence, and writes the names the
  server accepts to `backend/src/main/resources/icons/mdi-names.txt`, which is
  checked in. Keep `@mdi/js`, `@mdi/svg` and `ICON_SET_VERSION` in
  `frontend/src/whiteboard/icons.ts` at the same version; a unit test checks it.
- **Emoji**: [Twemoji](https://github.com/jdecked/twemoji) (CC-BY 4.0, taken from
  `@iconify-json/twemoji`) with names, keywords and shortcodes from
  [emojibase](https://github.com/milesj/emojibase) (MIT). `npm run icons` also runs
  `frontend/scripts/emoji.mjs`, which writes one SVG per emoji, a search index and
  the licence into `public/assets/emoji/`, and the emoji the server accepts to
  `backend/src/main/resources/emoji/emoji.txt`, which is checked in and only grows.
  CC-BY asks for a visible credit: the emoji tab of the picker shows it. Keep
  `EMOJI_SET_VERSION` in `frontend/src/whiteboard/emoji.ts` at the version of
  `@iconify-json/twemoji`; a unit test checks it.
- **Surfaces**: anything that floats above the page (cards, the sidebar, later
  toolbars and tiles) uses the `surface` utility class. It carries the radius, the
  shadow and the glass look, which is switched by the `data-glass` attribute on
  `<html>`; components never check that state themselves.
- **Accent colour**: the `--primary` token in `frontend/src/index.css`. The browser
  tab icon cannot read it, so `frontend/public/favicon.svg` repeats the value;
  change both together.
- **Buttons**: the `Button` component brings the hover, press and selection motion
  with it. Other clickable elements get it from the `pressable` utility class.

### Running the whole application locally

This builds the server image from `backend/Dockerfile` and the frontend image from
`frontend/Dockerfile`, starts both with a database and serves the application on
<http://localhost:8080>:

```bash
docker compose --profile app up --build
```

To check that the two containers work together, the way CI does:

```bash
scripts/smoke-test.sh
```

It builds both images, starts them as a Compose project of its own next to your
development setup, and checks the start page, a deep link, the forwarded API, the
cache rules and the health of both containers through the frontend's port. It also
registers an account, uses its session, restarts the server and signs out, which
proves that cookies, the CSRF protection and the forwarding work together. In between
it creates a board and lets a second account find it closed, then join through an
invite link. With `scripts/smoke-test.sh --browser` it also runs the browser tests of
`frontend/e2e-real/` against the containers, as CI does.

## Running a published image

Boardcraft is published as two images that belong together, plus the PostgreSQL
database they need:

| Image | What it is |
| --- | --- |
| `ghcr.io/marc2016/boardcraft-frontend` | The web app and the web server in front of the API. Browsers talk to this container. |
| `ghcr.io/marc2016/boardcraft-server` | The API, the health endpoint and the database migrations. |

The quickest way is the setup script in [`deploy/`](deploy/). Run it in a terminal on
your server, with Docker installed:

```bash
curl -fsSLO https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/install.sh
sh install.sh
```

It asks whether to install into the current folder or into a subfolder of it
(`boardcraft` unless you name another), downloads `compose.yaml`, `update.sh`, `backup.sh`,
`restore.sh` and the settings template into it,
creates the `data` folder for the database, asks for the version, the port, the
address under which browsers will reach Boardcraft and the database password (or
generates one), writes them to `.env` and offers to start Boardcraft. It can be run again to change the settings or to fetch a newer
`compose.yaml`; an existing `.env` and its password are kept.

### Updating

The setup also puts `update.sh` into the folder. Run it in that folder: it fetches the
current `compose.yaml`, `backup.sh` and `restore.sh`, brings `.env` up to date with you, pulls the images of the
version in `.env` and restarts the containers that changed. The database is kept.

```bash
sh update.sh
```

In a terminal it shows a menu; Enter updates:

```
  1) Update now
  2) Switch to another version
  3) Back up now
  4) Restore a backup
  5) Show the status
  6) Show the logs
  7) Switch automatic updates on (now: off)
  0) Quit
```

After each choice the menu comes back. `sh update.sh --update` updates without the
menu. Before anything else the script fetches the newest `update.sh`; when the one in
the folder is older, it is replaced and the new one does the run.

For `.env` it compares your settings with the current template and asks about each
difference: a new setting (with its description, offering the template's value; an
optional one can be left out and is then added as a comment), a setting that is only
commented out but is required now, and a setting Boardcraft no longer uses (which it
offers to comment out). Passwords and secrets are typed without being shown. It then
shows every change and writes `.env` only after your yes; the one from before is kept
as `.env.previous`. Values you have set are never changed.

`sh update.sh 1.2.3` switches to another version (a release, `latest` or `edge`), and
`sh update.sh --keep-compose` leaves a `compose.yaml` you changed as it is. Without a
terminal, for example from a timer, or with `--no-questions`, it asks nothing and only
names the settings to look at. The script finds the installation in the folder you
run it in, or else in the folder it lies in, so it can also come straight from the
repository:

```bash
curl -fsSL https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/update.sh | sh
```

**Automatic updates.** Choice 7 adds a line to your crontab (`crontab -e` shows it)
that runs `sh update.sh --auto` in the folder every night, at 04:00 unless you name
another time; choosing 7 again removes it. An automatic update asks nothing and never
changes `.env`: settings to look at are named in `update.log`, where each run is
written. When an image or `compose.yaml` changed, it first makes a backup into
`backups/auto`, keeping the newest 7 there, and leaves the containers alone if the
backup fails; when nothing changed, it does nothing. With `latest` in `.env` this
brings each new release, with a fixed version only new builds of it. Without `crontab`
let a timer of your own run `cd <folder> && sh update.sh --auto`.

If your folder is older than the script, fetch it once:

```bash
curl -fsSLO https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/update.sh
```

To do the same by hand:

```bash
mkdir -p boardcraft/data && cd boardcraft
curl -fsSLO https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/compose.yaml
curl -fsSL -o .env https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/.env.example

nano .env               # set POSTGRES_PASSWORD and BOARDCRAFT_BASE_URL
docker compose up -d
```

`latest` is the newest release; what each release brings is in
[`CHANGELOG.md`](CHANGELOG.md). To run the latest build of the default branch instead,
set `BOARDCRAFT_VERSION=edge` in `.env`; the script suggests it by itself when it finds
no release. Both packages are public, so no `docker login` is needed.

Boardcraft then answers on port 8080. Put your reverse proxy with TLS in front of it,
open Boardcraft and register: **the first account becomes the administrator**, so do
this right after the first start, and after updating an installation that had no
accounts yet.

All settings live in `.env`; `compose.yaml` itself does not have to be changed:

| Setting              | Purpose                              | Default  |
| -------------------- | ------------------------------------ | -------- |
| `POSTGRES_PASSWORD`  | Password of the database user        | none, required |
| `POSTGRES_DB`        | Name of the database                 | `boardcraft` |
| `POSTGRES_USER`      | Database user                        | `boardcraft` |
| `BOARDCRAFT_VERSION` | Image tag of both images             | `latest` |
| `BOARDCRAFT_PORT`    | Port on the machine                  | `8080`   |
| `BOARDCRAFT_BASE_URL` | Address under which browsers reach Boardcraft, e.g. `https://boards.example.com` | `http://localhost:<port>` |
| `BOARDCRAFT_ENCRYPTION_KEY` | Key under which API keys of the [assistant on a board](#the-assistant-on-a-board) are stored: 32 random bytes in base64 | made by `install.sh` |

The optional settings for single sign-on and email are described under
[Accounts and sign-in](#accounts-and-sign-in).

The database keeps its files in `data` next to `compose.yaml`, uploaded images are in
`files`. Back them up with `backup.sh`, see [Backup and restore](#backup-and-restore);
a copy of `data` taken while the database runs may not start. The password is set when the
database is created on first start; changing it in `.env` later does not change it in
an existing database.

### Backup and restore

The setup puts `backup.sh` and `restore.sh` next to `update.sh` (`update.sh` fetches
them into older installations). Run them in the installation folder.

```bash
sh backup.sh
```

writes one archive `backups/boardcraft-<date>-<time>.tar.gz` while Boardcraft keeps
running. It holds a dump of the database (made with `pg_dump` in the database
container, so it is consistent), the uploaded images from `files`, and `.env` and
`compose.yaml`. Only its owner can read it: the dump and `.env` hold password hashes
and secrets. `--to <folder>` writes it elsewhere, `--keep <n>` then deletes all but the
newest `n` backups there. When images are kept in an S3 bucket, the archive holds the
database only; back up the bucket with the tools of its provider.

The script asks nothing, so a timer can run it. A nightly backup at 3:00 that keeps
two weeks, in the crontab of the user that owns the folder (`crontab -e`):

```
0 3 * * * cd /srv/boardcraft && sh backup.sh --keep 14 >>backups/backup.log 2>&1
```

Copy the archives to another machine as well; a backup on the same disk does not
help when the disk fails.

```bash
sh restore.sh backups/boardcraft-20261212-030000.tar.gz
```

shows the date and version of the backup and asks before it changes anything. Then it
stops the server and the frontend, replaces the database and the images with those of
the backup, and starts everything again. All changes since the backup are lost, so
make a fresh backup first if you may want them. `.env` is not changed; `tar -xzOf
<archive> .env` shows the one from the backup. `--yes` skips the question, for
scripts.

**Moving to a new server.** Make a backup on the old one, run `install.sh` on the new
one (its own database password is fine), copy the archive over and run `sh restore.sh
<archive>` there. Take over settings such as the address, mail or single sign-on from
the `.env` in the archive.

**Versions.** A backup goes back into the same or a newer version of Boardcraft: the
server updates the restored database when it starts. Restoring into an older version
fails when the server starts, and `restore.sh` says so: set the version of the backup
(`BOARDCRAFT_VERSION` in `.env`) and run `sh update.sh`.

### Accounts and sign-in

**The address of the application.** `BOARDCRAFT_BASE_URL` is the one setting to
change for a real installation: the address as people type it into the browser, with
the scheme and without a path, for example `https://boards.example.com`. Boardcraft
uses it for the links in emails, for passkeys and for the way back from the OIDC
provider, and with an `https` address it restricts its cookies to https. If it does
not match the address in the browser, signing in with a password may still work while
passkeys are refused, or a sign-in does not stick.

**The first account** to be registered becomes the administrator. Administrators
find an "Administration" entry in the sidebar, with the list of accounts, a link to
reset an account's password, and the switch for registration. For every account but
their own they can also:

- **Make it an administrator**, or take the role away again.
- **Disable it.** The person is signed out at once and cannot sign in with a
  password, a passkey or the OIDC provider. Boards and memberships stay, and
  enabling the account brings everything back.
- **Delete it.** When the account owns boards alone, the administrator chooses whether to
  take them over or to delete them for all their members. Boards it owns together
  with others stay with the other owners. Boards that are taken
  over appear in the administrator's overview and can be handed on from the board
  settings ("Make owner").

None of this can be done to the own account, so an installation always keeps an
administrator who can sign in.

**Registration is open by default:** anyone who can reach the installation can
create an account. An administrator can close it under "Administration"; from then
on, new accounts only come from the first sign-in at the OIDC provider, if one is
configured. The setting is kept in the database.

**Single sign-on (optional).** Set the three OIDC settings together and the sign-in
page shows a button for the provider. Register this return address at the provider:
`<BOARDCRAFT_BASE_URL>/api/auth/oidc/callback`. A person who signs in there for the
first time gets an account. If an account with the same email address exists
already, it is not taken over: the person signs in to it as before and connects the
provider under "Settings".

| Setting | Purpose | Default |
| --- | --- | --- |
| `BOARDCRAFT_OIDC_ISSUER` | Issuer address of the provider, e.g. `https://id.example.com/realms/main` | none |
| `BOARDCRAFT_OIDC_CLIENT_ID` | Client ID registered at the provider | none |
| `BOARDCRAFT_OIDC_CLIENT_SECRET` | Client secret | none |
| `BOARDCRAFT_OIDC_NAME` | Label of the button, "Sign in with …" | `Single sign-on` |

**Email (optional).** With a mail server, people confirm their email address before
the first sign-in and can ask for a link to reset a forgotten password. Without one,
addresses are not confirmed, and an administrator generates the reset link and
passes it on.

| Setting | Purpose | Default |
| --- | --- | --- |
| `BOARDCRAFT_SMTP_HOST` | Host name of the mail server | none |
| `BOARDCRAFT_SMTP_PORT` | Port | `587`, or `465` with `tls` |
| `BOARDCRAFT_SMTP_USERNAME` | User name, if the server asks for one | none |
| `BOARDCRAFT_SMTP_PASSWORD` | Password | none |
| `BOARDCRAFT_SMTP_SECURITY` | `starttls`, `tls` or `none` | `starttls` |
| `BOARDCRAFT_MAIL_FROM` | Sender of the emails, required with a mail server | none |

An empty value counts as not set. If the settings are incomplete or cannot be used,
the server does not start and names the setting.

**Disposable email addresses.** Addresses of throwaway email services cannot be used to
register, nor set later. The list of these domains comes with Boardcraft, from
[disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains),
and the server fetches a fresh copy once a day. Set `BOARDCRAFT_DISPOSABLE_EMAILS_SOURCE`
to another address of such a list, or to an empty value to keep the list that came with
the release. Administrators block further domains and allow wrongly listed ones under
_Administration → Disposable email addresses_.

**Behind a reverse proxy.** Boardcraft limits failed sign-ins per email address and
per client address. It takes the client address from the `X-Forwarded-For` header,
but only from proxies with a private address (`10.x`, `172.16`–`172.31`, `192.168.x`,
loopback), which covers the frontend container and a proxy on the same host or
network. If your proxy reaches Boardcraft from a public address, name it in
`SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` on the server container (a regular
expression matching the proxy's address); otherwise all visitors count as one client.

### Images and uploaded files

Images placed on boards are files of their own, not rows in the database. The server
keeps them in one of two places, chosen by settings in `.env`:

- **A folder (the default).** `compose.yaml` keeps them in `./files` next to it and
  hands that folder to the server's user before the server starts. Nothing to set
  up. This suits a single server; several server containers would each see only
  their own folder.
- **An S3-compatible object store.** Set the endpoint, the bucket and both keys, and
  set `BOARDCRAFT_FILES_DIR=` to an empty value so that the folder is off. Setting
  both is refused at start, so that nobody wonders where the files went. The bucket
  must exist; the server only needs to read, write and delete objects in it.

For **Google Cloud Storage**, use its S3 interface with an HMAC key:

1. Create a bucket (uniform access, not public) and a service account with the role
   *Storage Object User* on that bucket.
2. Under *Cloud Storage → Settings → Interoperability*, create an HMAC key for the
   service account.
3. Put these lines in `.env` and restart with `docker compose up -d`:

   ```bash
   BOARDCRAFT_FILES_DIR=
   BOARDCRAFT_S3_ENDPOINT=https://storage.googleapis.com
   BOARDCRAFT_S3_REGION=auto
   BOARDCRAFT_S3_BUCKET=boardcraft-images
   BOARDCRAFT_S3_ACCESS_KEY=GOOG1E...
   BOARDCRAFT_S3_SECRET_KEY=...
   ```

Other stores (Amazon S3, Cloudflare R2, MinIO, Garage) work the same way with their
own endpoint and region. `BOARDCRAFT_S3_PATH_STYLE` is `true` by default, which every
store understands.

**Moving from the folder to a bucket.** Copy `./files` into the bucket keeping the
paths, for example `rclone copy ./files gcs:boardcraft-images`, then change the
settings as above and restart.

**Backups.** A backup of Boardcraft is the database together with `./files` (or the
bucket); `backup.sh` takes both, see [Backup and restore](#backup-and-restore). Images
that no board uses any more are removed after a day.

**If the server stops because it "cannot create or write to" the folder.** The folder belongs to
another user, for example when you mount your own folder. The server runs as user
`10001`: `sudo chown -R 10001:10001 files` fixes it.

When no storage is configured at all (your own compose file without these
settings), Boardcraft runs as before and the image button is hidden.

### Videos

Videos come from YouTube and Vimeo, or are MP4 and WebM files that editors upload.
When an editor
adds a link, the server asks the provider once for the title and the preview picture
and keeps the picture with the images of the board. For that the server needs
outgoing HTTPS to `www.youtube.com`, `vimeo.com`, `i.ytimg.com` and `i.vimeocdn.com`
(through the proxy of the JVM, if one is set). Without it, or without image storage,
videos show a placeholder with the provider's name and still play.

Browsers contact the provider only when somebody presses play, and then only
`www.youtube-nocookie.com` or `player.vimeo.com` with `dnt=1`. Where even that is not
wanted, an administrator switches videos off under _Administration → Videos_: the
button goes away, links are no longer turned into videos, and videos already on
boards show only their picture.

**Uploaded video files** are kept in the same folder or bucket as images, under
`boards/<board>/videos/`, and are part of every backup of `./files` or the bucket.
Editors upload them in the "Video" dialog or by dropping them onto a board; the
browser checks that it can play the file and takes a still from it as its preview
picture. Nothing is converted, so a file plays only in browsers that know its codec
(H.264 and VP8/VP9 play everywhere, HEVC not). Each file may be at most 200 MB;
administrators change that under _Administration → Videos_, and 0 switches uploads off
while links keep working. Board files exported from a board hold its videos too, so
they can be large; their import takes up to 2 GB and needs that much free space in the
server container's temporary folder.

Players seek in a video without loading all of it. From a folder, the server answers
the range requests itself. From an S3 store, the server checks who asks and then sends
the browser to a signed address of the store that is valid for an hour, so that the
video streams from the store and not through the server. Browsers must reach the store
for that: when the server reaches it under an internal address, such as
`http://minio:9000`, set `BOARDCRAFT_S3_PUBLIC_ENDPOINT` to the address browsers use,
for example `https://files.example.org`. A reverse proxy in front of Boardcraft must
let large uploads through (for nginx `client_max_body_size 0;`); the frontend
container already does.


### Link cards

Pasting a web address onto a board, or choosing "Link" in the toolbar, makes a card with
the page's title, description, site icon and preview picture (Open Graph and Twitter card
data). The server reads the page once, when the card is added or its address changed,
and keeps the preview picture with the images of the board; browsers never load the
linked site to show a card, only when somebody presses the card's open button.

To read pages the server needs outgoing HTTP and HTTPS to the linked sites. It connects
directly, not through the proxy of the JVM, and only to public addresses on ports 80
and 443: addresses of the own machine, of private networks (10/8, 172.16/12,
192.168/16, fc00::/7), link-local addresses such as the cloud metadata service
169.254.169.254, and other reserved ranges are refused, also after a redirect (at most
four). It waits at most 5 seconds and reads at most 1 MB of a page, 2 MB of a picture
and 200 KB of an icon. Where the server should not reach other sites at all, set
`BOARDCRAFT_LINKS_PREVIEWS=false`: cards then show the domain and the address only.
### Import from Miro

The import is hidden in the app for now, because connecting Miro does not work yet
([#282](https://github.com/marc2016/Boardcraft/issues/282)); what follows describes it
for when it comes back.

People import a Miro board from the overview ("Import from Miro"). The server reads
the board through Miro's REST API (`api.miro.com`, outgoing HTTPS through the proxy of
the JVM, if one is set), fetches the pictures from the addresses Miro hands out
(public addresses only) and creates the new board at the end, so that a failed import
leaves nothing behind. Frames become rectangles with their title, cards become sticky
notes; documents, other embeds and mind maps are left out and listed.

Access to Miro works in one of two ways:

- **A Miro token**, always: the person creates an app in Miro's developer settings
  with the permission `boards:read`, installs it to their team and pastes its access
  token. It is used for that one import and never stored.
- **Connect Miro**, when the instance has a Miro app: create an app at
  [Miro's developer settings](https://miro.com/app/settings/user-profile/apps) with the
  permission `boards:read` and the redirect URI
  `<BOARDCRAFT_BASE_URL>/api/miro/callback`, and set `BOARDCRAFT_MIRO_CLIENT_ID` and
  `BOARDCRAFT_MIRO_CLIENT_SECRET` in `.env`. People then press "Connect Miro" and
  allow access; the access is kept in memory for that import only. For people of
  other Miro teams, enable distribution of the app in Miro.

An administrator switches the import off under _Administration → Import from Miro_.

### AI assistants (MCP)

Boardcraft has its own [MCP](https://modelcontextprotocol.io) server at
`<BOARDCRAFT_BASE_URL>/mcp`. An assistant connected to it reads and edits boards
for one person, with that person's role on each board: list boards, read a board,
search, create notes, shapes, text and arrows, draw with the pen, change, delete,
group and arrange elements. Changes appear live for everybody on the board and in its history as the
person's own. Locked elements are not touched.

- **Claude (claude.ai, Desktop, mobile)** and other clients with OAuth: add the
  address as a custom connector. Claude registers itself, the person signs in to
  Boardcraft as usual, agrees on a consent page and is connected. Connected apps are
  listed under _Settings → Assistants_ and can be disconnected there.
- **Claude Code, Cursor, scripts:** OAuth works the same way; alternatively create a
  personal access token under _Settings → Assistants_ and send it as a header, for
  example `claude mcp add --transport http boardcraft <BOARDCRAFT_BASE_URL>/mcp
  --header "Authorization: Bearer bct_…"`.
- The [MCP Inspector](https://github.com/modelcontextprotocol/inspector) connects
  the same way, for trying the tools by hand.

Tokens are only valid for `/mcp` and the [public API](#public-api), never for the
rest of the API; only their hashes
are stored. OAuth access tokens last an hour, refresh tokens rotate, and "Sign out
everywhere" ends every connection of the account. For hosted Claude the instance
must be reachable from the internet over HTTPS. When a client gives the address of
its metadata document as its id, the server fetches that document (public
addresses only). An administrator switches assistants off for the whole instance
under _Administration → Assistants (MCP)_. A reverse proxy in front of the frontend
container must pass `/mcp`, `/oauth/` and `/.well-known/oauth-*` on like `/api`.

### Public API

Scripts and other tools reach boards through a REST API under
`<BOARDCRAFT_BASE_URL>/api/v1`. It is described as OpenAPI 3.1 at `/api/v1/openapi.json`;
the Swagger page at `/api/v1/docs` shows every call and tries it out with a token
("Authorize").

- **Tokens.** A personal access token from _Settings → Assistants and API_ reaches every
  board of the account; a token made under _API tokens_ in a board's settings reaches
  that board only. Viewers make tokens that only read; owners see and revoke every
  token of their board. A token never allows more than its person's current role, and
  is sent as `Authorization: Bearer bct_…`. OAuth access tokens of connected apps work
  too. User name and password are not accepted.
- **Resources.** `GET /me`; `GET|POST /boards`; `GET /boards/{id}`;
  `GET|POST|PATCH|DELETE /boards/{id}/elements` (filters `type`, `area`, `q`,
  `changedSince`, paging with `offset`; up to 200 elements per change, all or none);
  `GET|PATCH|DELETE /boards/{id}/elements/{elementId}`; and `POST /tools/{name}` for
  every other tool of the MCP server (mind maps, tables, timers, dot voting, tidying
  up …) with the same arguments.
- **Rules.** The same as over MCP: changes are live and the person's own, locked
  elements answer 409 `locked`, and a token makes 120 calls and changes 2000 elements
  a minute, counted together with the MCP server. Errors are
  `application/problem+json` with a stable `code`.

```bash
curl -H "Authorization: Bearer bct_…" -H "Content-Type: application/json" \
  -d '{"elements": [{"type": "note", "text": "From a script", "color": "green"}]}' \
  https://boards.example.com/api/v1/boards/<board-id>/elements
```

An administrator switches the API off under _Administration → Public API_; it then
answers 404. The frontend container passes `/api/` on already, so a reverse proxy
needs nothing new.

### The assistant on a board

The panel behind the sparkle button on a board sends what a person writes, together
with the content of that board, to an AI provider and carries out what the model
asks for with the same tools as the MCP server. It needs an API key:

- **For the whole server:** an administrator stores a key under _Administration →
  Features → AI assistant on boards_, with the provider and the model. Boards without
  a key of their own use it while _Use the server's key on all boards_ is on. Each
  person has 50 requests a day with it, which the administrator changes there. Only
  an administrator can enter the address of an own server that speaks the OpenAI API,
  such as `http://ollama:11434/v1`; then no board content leaves your systems.
- **For one board:** its owner stores a key in the board settings and pays for its
  requests. The board then has its own limits: 200 requests per person and 1,000 on
  the board per day by default. An administrator can switch keys of boards off.

Providers: Anthropic (Claude), Google Gemini, OpenAI, Mistral and OpenRouter. The
models offered are the ones the provider lists for the key; the key is proven there
before it is stored. Keys are stored encrypted with `BOARDCRAFT_ENCRYPTION_KEY` (32
random bytes in base64, `head -c 32 /dev/urandom | base64`), which `install.sh`
creates and `update.sh` offers to create; without it no key can be stored. Keep it
with your backups: keys stored under a lost one have to be entered again. A key is
never shown again, only its last four characters, and it is not part of board files,
copies or templates.

Who may do what: editors and owners let the assistant change the board, viewers only
ask about it, and guests through a link do not have it. The assistant never has more
rights than the person asking, locked elements stay as they are, and one request ends
after 20 steps or 5 minutes. The first time on a board the panel says where the
content goes. The conversation lives in the browser tab only; the server stores how
many requests and tokens were used, not what was said. A reverse proxy in front of
Boardcraft must not buffer `POST /api/boards/*/assistant`, which answers as a stream
(`text/event-stream`); the nginx of the frontend image already does this right.

### Running the containers yourself

If you do not use the Compose file, these are the settings of each container.

Server (`boardcraft-server`), listens on port 8080:

| Variable                     | Purpose                                             | Default |
| ---------------------------- | --------------------------------------------------- | ------- |
| `SPRING_DATASOURCE_URL`      | JDBC URL, e.g. `jdbc:postgresql://db:5432/boardcraft` | none    |
| `SPRING_DATASOURCE_USERNAME` | Database user                                       | none    |
| `SPRING_DATASOURCE_PASSWORD` | Database password                                   | none    |
| `SERVER_PORT`                | HTTP port inside the container                      | `8080`  |
| `BOARDCRAFT_BASE_URL`        | Address under which browsers reach Boardcraft       | `http://localhost:8080` |
| `BOARDCRAFT_FILES_DIR`       | Folder for uploaded images, writable for user 10001 | none (images off) |
| `BOARDCRAFT_ENCRYPTION_KEY`  | Key for stored API keys of the assistant, 32 random bytes in base64 | none (no keys can be stored) |
| `BOARDCRAFT_S3_ENDPOINT`, `_REGION`, `_BUCKET`, `_ACCESS_KEY`, `_SECRET_KEY`, `_PATH_STYLE` | S3-compatible store for uploaded images instead of the folder, see [Images and uploaded files](#images-and-uploaded-files) | none, region `us-east-1`, path style `true` |

The settings for single sign-on and email under
[Accounts and sign-in](#accounts-and-sign-in) are variables of the server container
too.

Frontend (`boardcraft-frontend`), listens on port 8080:

| Variable                | Purpose                                                    | Default |
| ----------------------- | ---------------------------------------------------------- | ------- |
| `BOARDCRAFT_SERVER_URL` | Address of the server container, e.g. `http://server:8080` | none, required |

```bash
docker network create boardcraft

docker run -d --name server --network boardcraft \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://db.example.internal:5432/boardcraft \
  -e SPRING_DATASOURCE_USERNAME=boardcraft \
  -e SPRING_DATASOURCE_PASSWORD=change-me \
  -e BOARDCRAFT_BASE_URL=https://boards.example.com \
  ghcr.io/marc2016/boardcraft-server:latest

docker run -d --name frontend --network boardcraft -p 8080:8080 \
  -e BOARDCRAFT_SERVER_URL=http://server:8080 \
  ghcr.io/marc2016/boardcraft-frontend:latest
```

Things to know:

- **Same version for both.** The two images are published together with the same
  tags. Always run the frontend and the server with the same tag.
- **Publish only the frontend's port.** Browsers reach the API through the frontend
  under `/api/`. The server does not deliver the web app and does not need to be
  reachable from outside.
- **The frontend starts without the server.** It delivers the web app right away and
  answers API requests with `502` or `504` until the server is reachable. Without
  `BOARDCRAFT_SERVER_URL` it exits with an error that names the variable.
- **Sessions live in the database.** A restart or an update of the server does not
  sign anybody out.
- **The database schema** is created and updated automatically when the server
  starts. If the database cannot be reached, the server exits with an error that
  names the connection.
- **Server names.** The frontend looks up the server's name with the container's DNS
  servers and does not apply DNS search domains. Where short names rely on those,
  as in Kubernetes, use the fully qualified name, e.g.
  `http://boardcraft-server.my-namespace.svc.cluster.local:8080`.

Health and version:

- Server: `GET /actuator/health` on the server container answers `200` with status
  `UP`, or `503` with `DOWN`. It is not reachable through the frontend.
- Frontend: `GET /healthz` answers `200` as long as the web app can be delivered,
  whatever the state of the server.
- Both images declare a container health check based on these.
- Version: `GET /api/info` reports the name, version and commit of the running server.
- Both containers run as a non-root user and support `linux/amd64` and `linux/arm64`.

### Image tags

Both images always get the same tags:

| Tag            | Built from                                  |
| -------------- | ------------------------------------------- |
| `edge`         | Latest commit on the default branch         |
| `sha-<commit>` | A specific commit on the default branch     |
| `X.Y.Z`        | Release tag `vX.Y.Z`                        |
| `X.Y`          | Latest release of that minor version        |
| `latest`       | Latest release (pre-releases are excluded)  |

Images are only published after all checks of the same CI run have passed, including
a smoke test that starts both images together with a database. Both images are built
for all platforms before either is pushed.

The single image `ghcr.io/marc2016/boardcraft` of earlier builds is no longer
published.

### Releasing

1. In a pull request, rename the section `## [Unreleased]` of
   [`CHANGELOG.md`](CHANGELOG.md) to the new version, such as `## [0.2.0]`, and add a
   new empty `## [Unreleased]` above it. Merge it.
2. Tag the merge commit on `main` and push the tag:

   ```bash
   git tag v0.2.0
   git push origin v0.2.0
   ```

CI then runs all checks, publishes both images with the tags `0.2.0`, `0.2` and
`latest`, and creates the GitHub release with the notes of that section and the pull
commands. The server reports that version. A tag with a pre-release suffix, such as
`v0.2.0-rc.1`, needs its own section `## [0.2.0-rc.1]`, moves neither `latest` nor
`0.2`, and becomes a pre-release on GitHub.

`scripts/release-notes.sh 0.2.0` prints the notes as the release will show them. A tag
whose version has no section, or an empty one, fails CI before any image is published:
delete the tag (`git push origin :v0.2.0`, `git tag -d v0.2.0`), merge the section and
tag again.

### Making the images public

The packages of this repository are public. In a fork, GitHub creates each container
package as private on first publish. To allow pulling
without authentication, open both packages on GitHub (`Packages` on the repository
page), go to `Package settings` and change the visibility to public.

## Website

The product website lives in [`website/`](website/) as plain HTML, CSS and a few lines
of JavaScript. It uses the same design language as the app and makes no request to any
other service. It speaks the eight languages of the app: `website/index.html` is the
English page, and every text on it carries a key (`data-t="…"` for the content of an
element, `data-t-alt="…"` and the like for an attribute). The other languages are in
[`website/i18n/`](website/i18n/), one file per language, and
[`scripts/build-website.mjs`](scripts/build-website.mjs) writes the English page and
one folder per other language, such as `de/`, into `_site/`. A first-time visitor of
the English page is sent on to the browser's language; the language menu in the header
switches and remembers the choice.

```bash
node scripts/build-website.mjs                         # build all languages into _site/
python3 -m http.server 4180 --directory _site          # http://localhost:4180
```

`website/i18n/en.json` holds the English texts the translations were made from. When
you add or change a text on the page, give it a key, put its translation into every
language file, and run `node scripts/build-website.mjs --update-english`.
`node scripts/build-website.mjs --check`, which CI runs, fails as long as a language
misses a text or an English text changed without its translations.

Every push to `main` that changes `website/` publishes it to GitHub Pages at
<https://marc2016.github.io/Boardcraft/>. This needs the repository setting
`Settings → Pages → Source` to be `GitHub Actions`.

The pictures and the short videos on it are taken from the real app by
`npm run screenshots` in `frontend/`, like the pictures in this README. To retake only
some of them, name a part of their file names, such as
`npm run screenshots -- video-mind-map app-inbox`.

## Screenshots

The pictures in this README (`docs/screenshots/` and `website/assets/`) and the
pictures and short videos on the website are taken by a script. Retake them after
the look of the app has changed:

```bash
cd frontend
npm run screenshots
```

It builds the app, opens it in Chromium and mocks the server's answers with what a
build from source reports and one signed-in person, so no backend is needed. The
boards in the pictures are described in `frontend/scripts/scenes.mjs`; the pictures
on the tiles are the previews the app itself makes when a board is left. The videos
are recorded with Playwright's screencast, with a pointer drawn in. To retake only
some files, name a part of their names: `npm run screenshots -- video-mind-map
app-table`.

## Licence

Boardcraft is open source under the [MIT License](LICENSE). The typeface, icons and
emoji that ship with it keep their own licences: Inter under the SIL Open Font License,
Material Design Icons under the Apache License 2.0 and Twemoji under CC-BY 4.0 (see
[Design conventions](#design-conventions) for where each comes from).
