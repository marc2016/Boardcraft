# Design

## Context

A shape is an element of type `shape` with `color` (one of the seven `INK_COLORS`) and `fill: boolean`. `INK_COLORS` gives each colour a `stroke` and a pale `tint`. `ElementView` draws a shape with `fill={fill ? tint : 'none'}` and the stroke on top. It writes the text of notes and shapes in `TEXT_COLOR` (`#111827`), and `TextEditor` does the same while typing. `BoardPicture` draws the export and the preview with the same `ElementView`, so whatever it draws ends up in both. Hitting a shape does not depend on `fill`.

The bar at the selection has a "Colour" button that opens a `DropdownMenu`. It offers the six note colours when only notes are selected and the seven ink colours otherwise. `colorSelection` applies the chosen name to each selected element whose type has it (`withColor` and `colorsFor`). A separate "Filled" button calls `toggleFill`. Changes go through `store.run`, which is one step. `store.begin()` and `store.commit()` keep several changes together in one step. An open step does not set `store.busy`, and only `busy` hides the bar.

`useBoardKeys` ignores keys typed in inputs, dialogs and menus (`[role="dialog"]`, `[role="menu"]`). Otherwise the arrow keys would move the selection. The server's `ElementCheck.shape` keeps `shape`, `color` (checked against the seven ink colours), `fill` and `text`, and drops everything else. The app has a single light colour scheme, and a board is either the light grid or plain white (see the `appearance` spec).

## Goals / Non-Goals

**Goals:**

- Colour, fill and opacity are fields of the shape element, so sync, undo, duplicating, connected copies, export and preview need no changes of their own.
- Every shape stored before keeps its outline, and its fill looks almost the same as before.
- The palette is defined once, in the web app's model. Its fitness (text contrast at every step, distinct colours) is checked by a unit test, not by eye.

**Non-Goals:**

- Text contrast against elements that lie beneath a see-through shape. The text colour is worked out against the board only.
- A shared palette module between the web app and the server. The server only knows the names.

## Decisions

### Data: `color` takes more names, a new optional `fillOpacity`

| Field | Values | Missing means |
| --- | --- | --- |
| `color` (shape) | the 15 shape colour names | – (required, as today) |
| `fill` | `true`, `false` | – (required, as today) |
| `fillOpacity` | `20`, `40`, `60`, `80`, `100` (integer percent) | `20` |

`fill` stays a boolean. `fillOpacity` is kept while `fill` is false, so "No fill" followed by a colour gives back the same opacity, as the spec requires. A new shape is made with `fill: false, fillOpacity: 100`. A reader turns a missing value into 20 with `fillOpacityOf(shape)`, the same pattern as `routeOf(line)`. Twenty is the step at which the new background colours, over white, come closest to the old tints (see below).

Alternatives considered:

- **`fill` as a number, 0 for none.** One field fewer, but the opacity would be lost on "No fill", and stored shapes would have one field with two types.
- **Opacity as a fraction (0.2 … 1).** The server would have to compare floating-point values. An integer percent can be checked exactly.

### The palette: one table, a background and an outline per colour

`model.ts` gets `SHAPE_COLORS: Record<ShapeColor, { stroke: string; fill: string }>`, listed in the order of the palette. The seven names shapes already have keep their `INK_COLORS` stroke, so a blue shape and a blue line keep the same outline. `INK_COLORS` loses `tint` and keeps only the stroke colours for lines, strokes and text. `colorsFor('shape')` returns the 15 names. `withColor` and `colorSelection` then work for shapes without any changes. `COLOR_NAMES` gets the eight new names.

Starting values. The background is roughly the 400 shade of Tailwind's scale and the outline the 600 shade, for hues and grey alike:

| Name | Label | Outline | Background |
| --- | --- | --- | --- |
| white | White | `#9ca3af` | `#ffffff` |
| grey | Grey | `#6b7280` | `#9ca3af` |
| ink | Black | `#111827` | `#111827` |
| red | Red | `#dc2626` | `#f87171` |
| orange | Orange | `#ea580c` | `#fb923c` |
| yellow | Yellow | `#ca8a04` | `#facc15` |
| brown | Brown | `#7c4a24` | `#b8875f` |
| lime | Lime | `#65a30d` | `#a3e635` |
| green | Green | `#16a34a` | `#4ade80` |
| teal | Teal | `#0d9488` | `#2dd4bf` |
| cyan | Cyan | `#0891b2` | `#67e8f9` |
| blue | Blue | `#2563eb` | `#60a5fa` |
| purple | Purple | `#7c3aed` | `#a78bfa` |
| magenta | Magenta | `#c026d3` | `#e879f9` |
| pink | Pink | `#db2777` | `#f472b6` |

These values were checked while planning. Over white, the better of dark and white text reaches at least 4.66:1 on every colour at every step. The closest two backgrounds at 100 % (lime and green) are 0.095 apart in OKLab. At 20 %, six of the seven old colours are within 0.025 of their old tint; black, at 0.07, comes out a little darker grey. The unit test fixes the two properties as thresholds, so the values can still be tuned:

- the contrast of the chosen text colour is at least 4.5:1 for every colour at every step;
- any two backgrounds at 100 % lie at least 0.08 apart in OKLab.

Black has the same outline and background, because nothing is darker. White has a grey outline, so that it can be seen on a white board.

Alternative considered: pale backgrounds (shade 200–300) on which dark text always reads. Fifteen pale hues are hard to tell apart, and at 20 % most of them would look white. A stronger background with a text colour that adapts keeps the colours distinct at every step.

### Text colour: worked out per shape against white

`shapeTextColor(shape)` returns `TEXT_COLOR` for a shape without fill. Otherwise it blends the background over white at its opacity and returns `TEXT_COLOR` or `#ffffff`, whichever has the higher WCAG contrast with the blend. White is the right ground, because the board is always light. `ElementView` uses the result for the lines of a shape, and `TextEditor` uses it for a shape that is being edited. Notes keep `TEXT_COLOR`. The contrast helpers (relative luminance, contrast ratio, blending over white) live in a small module next to the model, and the palette test uses them too.

### Drawing

`ElementView` draws a filled shape with `fill={SHAPE_COLORS[color].fill}` and `fillOpacity={fillOpacityOf(shape) / 100}`, and the outline with `stroke={SHAPE_COLORS[color].stroke}` at full opacity. An SVG fill with an opacity shows the board and the elements beneath it, in the canvas and in the picture alike. `BoardPicture` needs no change of its own.

### The palette in the bar: popover, toggle group, slider

When every selected element is a shape, the "Colour" button becomes the trigger of a `Popover` instead of the `DropdownMenu`. In every other case the dropdown stays as it is. The popover holds a new `ShapePalette` component:

- **Fields:** a `RadioGroup` with 16 items in a 4 × 4 grid. The first row holds No fill, White, Grey and Black. Then come Red, Orange, Yellow, Brown / Lime, Green, Teal, Cyan / Blue, Purple, Magenta, Pink. Each item shows the background with its outline and has an `aria-label` from `COLOR_NAMES`, or "No fill" for the first field, which is drawn as a white field with a diagonal line. The value is the shared colour of the selected shapes when all are filled, `none` when none is filled, and no value otherwise. The radio group brings one tab stop, and the arrow keys move between the fields and choose as they go, as screen reader users expect of radio buttons. Radix chooses only while the arrow key is still held when its delayed focus arrives, so the wrapper also chooses a field that gets the focus within 250 ms of an arrow key. The chosen field has a 2 px ring in `--primary`; the focus is a 2 px outline in `--foreground` 3 px outside it, so that the focus stays visible on the chosen field, and the fields are 8 px apart to leave room for it. The edge of each field stands out from the palette by at least 3:1: pale outlines (white, yellow, and the edge of "No fill") are darkened just enough (`paletteEdge`). Fields are 32 px, and 44 px with a coarse pointer (`useMediaQuery('(pointer: coarse)')`).
- **Slider:** a `Slider` from 20 to 100 in steps of 20, with the visible label "Opacity" and the value in percent next to it. It has `aria-label="Opacity"` and `aria-valuetext="60 %"`. It stands at the highest opacity among the selected shapes, and it is disabled when none of them is filled. Radix rounds a drag to the nearest step and moves one step per arrow key.
- **Undo:** a colour or "No fill" is one `store.run`. For the slider, `onValueChange` opens a step with `store.begin()` if none is open and sets `fillOpacity` on every selected shape. `onValueCommit`, sent on pointer up and after each key, closes it with `store.commit()`. A drag across four stops is therefore one step, and each key press is its own step. If the popover closes or the bar unmounts while a step is open, the step is committed too, so that nothing is left hanging.
- **Keys:** Radix renders the popover content with `role="dialog"`, so `useBoardKeys` already leaves the arrow keys to the slider and the fields. Escape closes the popover and Radix gives the focus back to the trigger.
- **Staying open:** choosing a field does not close the popover. It closes on Escape, on a click outside, and when the selection changes so that it is no longer only shapes.

`Popover`, `RadioGroup` and `Slider` come from the `radix-ui` package that is already installed. They are wrapped in `components/ui/popover.tsx`, `radio-group.tsx` and `slider.tsx` in the style of the existing `switch.tsx` and `dropdown-menu.tsx`. The popover surface uses the same surface classes as the dropdown menu, so it follows the glass look.

Actions in `actions.ts`: `fillSelection(store, color)` sets `color` and `fill: true` on the selected shapes. `unfillSelection(store)` sets `fill: false`. `setSelectionOpacity(store, percent)` sets `fillOpacity` on the selected shapes and does not open a step of its own: the slider handles the step. `toggleFill` and the "Filled" button are removed.

Alternative considered: the slider inside the existing `DropdownMenu`. A menu moves the focus between its items with the arrow keys and closes on a choice. Both get in the way of a slider and of choosing colour and opacity in one go.

### Server

`ElementCheck` gets `SHAPE_COLOURS` (the 15 names) and checks a shape's `color` against it. Lines, strokes and text keep `INK_COLOURS`, so `magenta` on a line is refused. `fillOpacity`: if it is missing or null, 20 is stored. Otherwise it must be a number equal to one of 20, 40, 60, 80 or 100 and is stored as an integer. Anything else is refused with `invalid_element`. As with `route`, nothing is migrated: the server writes the value the next time the shape is changed, and the web app reads a missing value as 20 until then.

## Risks / Trade-offs

- **[Old filled shapes become see-through]** At 20 % they look like their old tint over white, but grid lines and elements beneath now show through. → This is accepted as part of the change and named in the proposal. Anyone who wants a solid shape sets it to 100 %.
- **[Text over a see-through shape lying on a dark element]** The text colour is worked out against white, so dark text on a 20 % shape over a black shape can read badly. → This is a rare case, and the editor can raise the opacity. Working out the text colour against what lies beneath would make it change whenever something moves underneath.
- **[The contrast e2e test relies on a dark filled shape]** `e2e/contrast.spec.ts` uses a black filled shape as the worst background behind the islands. At the new default of 20 % it would be pale. → That test sets `fillOpacity: 100`, which makes it as dark as before, or darker.
- **[A step left open by the slider]** If the pointer is released outside the window, Radix may not send `onValueCommit`. → The step is committed when the popover closes or the bar unmounts, and the next `onValueChange` reuses the open step instead of opening a second one.
- **[Colour names shared with sticky notes]** `orange`, `purple`, `blue`, `green` and now `yellow` exist for notes and for shapes. → The palette is only offered when nothing but shapes is selected, and mixed selections keep the seven ink colours, as today. Nothing changes for notes.

## Migration Plan

The web app and the server are delivered together, and elements are stored as JSON without a schema, so there is no data migration. Shapes stored before keep their fields and are read with `fillOpacity` 20. To roll back, deploy the previous version. Shapes in the 15 colours with an opacity other than 20 % lose it silently: the old `ElementCheck` drops `fillOpacity` on the next change, and the old web app draws the pale tint. Shapes in one of the eight new colours cannot be drawn by the old web app, which looks up `INK_COLORS[color]`, and are refused by the old `ElementCheck` when they are changed. Before a rollback, give these shapes one of the seven old colours. The update script takes no database backup, so a dump made before the update is the only other way back.
