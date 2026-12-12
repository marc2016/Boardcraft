# Design

## Context

Elements are plain objects with a `type` and a `data` record (`model.ts`). Notes, shapes and text are `BoxElement`s: they have `x, y, w, h`, carry text, and `isBox` decides both "can carry text" and "has docking points, arrows attach to it" (`docking.ts`, line routing, connected copies). `resized` in `geometry.ts` scales each box freely. `ElementView` draws every element as SVG; `BoardPicture` reuses it to draw the PNG export and the overview preview as a standalone SVG, so whatever is drawn must be inline in that SVG, not referenced by URL. Colours are names, mapped in `model.ts` (`NOTE_COLORS`, `INK_COLORS`, `SHAPE_COLORS`); `colorsFor(type)` and `withColor` apply a chosen name to every selected element that has it. The bar at the selection offers the shape palette when only shapes are selected, the note colours when only notes are, and the seven ink colours otherwise.

The toolbar lists tools in `Toolbar.tsx`, keys in `keys.ts` (`TOOL_KEYS`; `i` is free), and the note and shape tools have a flyout. The server's `ElementCheck` keeps only known fields per type and refuses unknown values. The frontend image is nginx serving `dist/`; files under `/assets/` are cached as immutable, everything else with `no-cache`. The README promises that nothing phones home: icons and typeface ship with the app.

`@mdi/js` 7.4.47 is a dependency: each icon is an exported path string, about 6.5 MB together, without names in a searchable form, aliases or categories. `@mdi/svg` of the same version has one SVG file per icon (one `<path>` in a 24 × 24 view box) and `meta.json` with name, aliases, tags (categories, such as "Weather" or "Brand / Logo") and a deprecated flag for 7,447 icons.

## Goals / Non-Goals

**Goals:**

- An icon element that reuses everything boxes already do (select, move, snap, align, dock, copy, undo, sync, picture), with the fewest special cases.
- No cost for people who never use icons: nothing of the icon set is in the main bundle or loaded with a board without icons.
- The picker frame and the "square element without text" behaviour can take emoji (#67) without being rebuilt.

**Non-Goals:**

- The emoji element, its source or a tab for it (#67).
- Translating icon names or categories for search.
- Keeping icons drawable across a future major update of the icon set without a check (see Risks).

## Decisions

### Data: a new type `icon`

| Field | Values |
| --- | --- |
| `x`, `y` | finite numbers, as for boxes |
| `w`, `h` | finite, `h` equal to `w` |
| `icon` | a name from the shipped set, such as `lightbulb-outline` (kebab-case, at most 64 characters) |
| `color` | one of the 15 `ShapeColor` names |

`w` and `h` are both kept, not a single `size`, so that every function that takes a box (`boundsOf`, snapping, alignment, docking) works unchanged. The server sets `h` to `w`. The name is the kebab-case name of `meta.json`, not the `mdiLightbulbOutline` export name, because it is the one the files, the search and the server list share.

Alternatives: storing the SVG path in the element would make the board independent of the shipped set, but lets any client store arbitrary drawings and makes every icon element kilobytes large; storing the codepoint ties the element to the webfont, which the app does not use.

### Two kinds of box: `isBox` and `hasText`

`isBox` now means "has four sides and docking points" and covers notes, shapes, text and icons, so docking, attaching lines, connected copies and the outline a loose end meets take icons without changes (for an icon the outline is its box). A new `hasText` (notes, shapes, text) replaces `isBox` where the question is about text: the text editor, Enter and double-click, and the empty text of a connected copy. `IconElement` gets a small helper group `isGlyph` (today: icons only), used where the behaviour is "square, no text": `resized` keeps glyphs square (a single glyph follows the larger of the two scale factors, so that a side handle works too; inside a larger selection the glyph's centre is mapped like any point and its side scales by the smaller factor), Enter and double-click ignore them, and a connected copy of a glyph does not open the text editor. #67 adds `emoji` to `isGlyph` and gets all of this.

### Colours: the shape names, one drawing colour each

`model.ts` gets `ICON_COLORS: Record<ShapeColor, string>`:

- black, grey, red, orange, green, blue, purple: the `INK_COLORS` stroke, so an icon and a line of the same name match;
- yellow, brown, lime, teal, cyan, magenta, pink: `standingOut(SHAPE_COLORS[c].stroke, '#ffffff', 3)`, the existing helper behind `paletteEdge`; today only yellow (2.94:1) is darkened, slightly;
- white: `#ffffff`.

`colorsFor('icon')` returns the 15 names, so `withColor` and `colorSelection` work unchanged. A unit test checks the contrast of every colour but white against white, and that the seven shared names equal the ink colours.

The bar at the selection: only icons selected → an icon palette, built from the shape palette's component with "No fill" and the slider switched off and each field drawn in its `ICON_COLORS` value (white with the palette edge, as for shapes). Any mix with other types keeps today's rule, which yields the seven ink colours; icons have all seven, so they take the choice. Alternative considered: the 15 colours for icons together with shapes. Left out, because the shape palette's "No fill" and slider would then apply to only part of the selection.

### Shipping the icon set: generated, versioned static files

A script `frontend/scripts/icons.mjs`, run by `npm run build` before Vite (and by `npm run dev`), reads `@mdi/svg` and writes into `public/assets/icons/mdi-<version>/` (git-ignored):

- `index.json`: for every icon that is neither deprecated nor in "Brand / Logo", `[name, aliases, categoryIndex[]]`, plus the list of category names. About 300 KB, about 60 KB compressed.
- `<name>.svg`: a copy of each official SVG file, for every icon including deprecated and brand ones, so that every name the server accepts can be drawn.
- `LICENSE`: the Apache-2.0 licence of `@mdi/svg`.

Under `/assets/` nginx already serves them as immutable, and the version in the folder name makes a new release fetch new files. `@mdi/svg` becomes a dev dependency pinned to the same version as `@mdi/js`; a unit test fails if the two differ.

The same script writes `backend/src/main/resources/icons/mdi-names.txt` (one name per line, all icons), which is committed, because the server is built on its own. A frontend unit test regenerates the list in memory and fails if the committed file differs, so an update of `@mdi/svg` cannot forget the server.

Alternatives: importing `@mdi/js` paths into a lazy chunk (one 6.5 MB chunk, or a chunk per icon via 7,000 dynamic imports, which slows the build); a webfont (cannot be put into the standalone SVG of a picture without embedding the whole font); a CDN (breaks "nothing phones home").

### Loading on the board: an icon cache

`icons.ts` holds a `Map<name, path | 'missing'>` and a `load(names)` that fetches `<name>.svg`, takes the `d` of its single `<path>`, and notifies the store, so that `ElementView` redraws. `ElementView` draws an icon as a nested `<svg x y width height viewBox="0 0 24 24">` with `<path d fill={ICON_COLORS[color]}>` and an invisible rectangle over the box, so the whole box is the hit area. While a path is loading nothing but the hit rectangle is drawn; a `missing` name draws `mdiHelpBoxOutline` from `@mdi/js` in the icon's colour. Each drawn icon asks the cache for its name (`useIconPath`), so a board loads the icons it shows, also those that arrive from someone else.

`picture.ts` awaits `load` for all icon names on the board before it renders `BoardPicture`, as it already awaits the typeface, so export and preview always contain the drawings inline.

### The picker: one lazy component, built from shared parts

`IconPicker` is loaded with `React.lazy` when the icon tool is first chosen, and loads `index.json`. It holds a search field (a combobox over the grid), a category select, a virtualized grid (`listbox`) with a "Recent" section, and the colour row. The parts #67 needs too are kept apart from it: the flyout and the drag of a choice onto the board (`Flyout.tsx`, `useDragOut.tsx`), the colour fields (`IconColors`), and the square, text-free element behaviour (`isGlyph`). A source abstraction is left to #67, which then knows what an emoji tab really needs, rather than guessing it now. The grid shows icons with CSS `mask-image: url(<name>.svg)` over the chosen colour, so the browser fetches and caches only visible cells and the board's icon cache can reuse the same files.

Search runs in memory over the index: an icon matches when every word of the query is a prefix of a word of its name, of an alias, or of a category; name matches rank before alias and category matches, then shorter names first. 7,200 entries need no worker.

The picker keeps the chosen colour (default black) and the last 24 icons in `localStorage`, the way `penStyle` keeps the pen. Choosing an icon sets the store's `iconName`; a click on the board places it centred at 48 × 48 and returns to the select tool; dragging a cell onto the board places it where it is dropped, like the shape flyout. Keyboard: the search field has the focus, the arrow keys move a roving focus in the grid (the grid is a `listbox` with `option`s named after the icon), Enter chooses, Escape closes and returns the focus to the tool.

### Server

`ElementCheck.icon(data)` keeps `x, y, w, h, icon, color`; `w` is checked like a box width, `h` is set to `w`, `icon` must be in `IconNames`, a `Set<String>` read once from `mdi-names.txt`, and `color` in `SHAPE_COLOURS`. The list holds every name of the shipped version, deprecated and brand icons included, so that an icon placed once never becomes invalid when it is deprecated.

## Risks / Trade-offs

- [A new major version of the icon set removes or renames icons] → The update is a deliberate step: the script prints the names that disappear compared with the committed list. Names that disappear are kept in `mdi-names.txt` (the server list only grows) and boards draw the placeholder for them; a mapping old → new can be added then if it matters.
- [7,447 small files make the frontend image larger and the build slower] → About 4 MB uncompressed and a copy step of a few seconds; acceptable against the alternatives. Checked once in the build of the task list.
- [A board with many different icons makes many small requests] → They are parallel over HTTP/2, cached as immutable, and drawn as they come; the hit area is there from the start.
- [White icons are invisible on the white board] → Accepted, as for white shapes: the selection frame shows them, and the palette field for white has a visible edge.
- [Search is English only] → Matches the interface; a later change can add translated keywords to the index.

## Migration Plan

No data migration: elements are stored as JSON and the new type only adds to them. Web app and server ship together in one release. Rolling back after icons were placed would leave elements of a type the older web app and server do not know; delete the icons on those boards first, or do not roll back.
