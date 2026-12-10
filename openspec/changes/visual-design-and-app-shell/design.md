# Design

## Context

See proposal.md for motivation and scope. The frontend today (`frontend/`, React 19, Vite, Tailwind CSS 4, shadcn/ui "new-york" with the neutral base colour):

- `src/index.css` holds the shadcn theme as CSS variables, including a `.dark` block and a `dark` custom variant that nothing uses.
- `src/components/ui/` contains `button.tsx` and `card.tsx`. Only `StartPage.tsx` imports icons (three from `lucide-react`).
- `App.tsx` has two routes: `/` (start page) and `*` (not found). Both pages centre themselves on a full-screen grey background.
- Tests run with Vitest + Testing Library in jsdom and render `<App />` inside a `MemoryRouter`. jsdom has no `matchMedia`.
- The backend serves the built app, falls back to the entry page for client routes, and caches `/assets/**` for a year. No backend change is needed for a new client route or for bundled fonts.
- The UI text is English (`<html lang="en">`, "Server not reachable"). The mockups used German labels for discussion only.

Constraints:

- Boardcraft is self-hosted; the app must not depend on third-party hosts at runtime (specs/appearance: "Appearance assets come from the application itself").
- The shadcn registry (`ui.shadcn.com`) is not reachable from every build environment, as `project-foundation` already noted. Components may have to be written by hand.
- There are no accounts yet, so nothing can be stored per user on the server.

The concrete values below (radius, shadows, glass opacity, grid, motion curve) were settled with the owner on design mockups.

## Goals / Non-Goals

**Goals:**

- One place for every visual value, so that later screens get the look by using tokens and two or three shared building blocks, not by copying styles.
- The glass look is switched by one attribute on the document; no component renders differently in React because of it.
- A shell that later changes extend by adding a route and a navigation entry.

**Non-Goals:**

- No dark scheme. The unused `.dark` tokens and variant are removed, not kept "for later".
- No sidebar that collapses to an icon rail on wide screens.
- No translation of the UI; labels stay English.
- No visual regression tooling: the end-to-end tests assert styles, geometry and measured contrast, not reference screenshots.
- No logo variants beyond the coloured mark (see Open Questions).

## Decisions

### Tokens in `index.css`, light only

Keep the shadcn variable names so copied components keep working, and change their values:

| Token | Value | Note |
| --- | --- | --- |
| `--radius` | `0.75rem` | 12 px; the existing scale derives 10 px (`--radius-md`) for small controls |
| `--background` | `#EEF1F5` | ground of the drafting board |
| `--foreground` | `#111827` | |
| `--muted-foreground` | `#475060` | darker than the shadcn default so it keeps 4.5:1 on glass |
| `--primary`, `--ring` | `#2F5BEA` | placeholder accent; `--primary-foreground` white |
| `--card`, `--popover` | `var(--surface)` | surfaces follow the glass state |

New tokens: `--surface`, `--surface-border`, `--surface-filter`, `--shadow-float`, `--grid-minor`, `--grid-major`, `--ease-spring`. The `.dark` block and `@custom-variant dark` are deleted, and `index.html` gets `<meta name="color-scheme" content="light">` so form controls and scrollbars do not turn dark either.

*Alternative*: keep the dark tokens for a future dark scheme. Rejected: they would be untested styles that drift; adding a scheme later is a change of its own.

### One `surface` utility carries shadow, radius and glass

A Tailwind `@utility surface` sets background, border, radius, shadow and backdrop filter from the tokens. The glass state only changes token values, the blur included:

```
:root                      --surface: #FFFFFF
                           --shadow-float: 0 1px 2px rgb(17 24 39 / .14), 0 6px 14px -4px rgb(17 24 39 / .22)
:root[data-glass="on"]     --surface: rgb(255 255 255 / .40)
                           --surface-border: rgb(255 255 255 / .75)
                           --surface-filter: blur(5px) saturate(140%)
                           --shadow-float: inset 0 1px 0 rgb(255 255 255 / .8), 0 1px 2px rgb(17 24 39 / .10),
                                           0 10px 28px -8px rgb(17 24 39 / .24)
```

A `@supports not (backdrop-filter: blur(1px))` rule raises `--surface` to 85 % opacity, which covers "Glass where the browser cannot blur". `Card` and the sidebar use `surface`; so will toolbars and tiles in later changes.

*Alternative*: a `glass` prop or React context read by each component. Rejected: every component would need to know about it, and switching would re-render the tree instead of repainting.

### The backdrop is a CSS background on `body`

Four linear gradients (minor lines every 24 px at 6 % and major lines every 120 px at 13 % of `#2F486E`) over `--background`, with `background-attachment: fixed` so it does not scroll with the content. No image file.

### Appearance state: a small module, applied before first render

`src/appearance/` holds the logic and a React provider:

- Stored choice: `localStorage` key `boardcraft.appearance.glass`, values `on` / `off`; absent means the default, `on`. Reads and writes are wrapped so a browser that refuses storage falls back to memory.
- System override: `matchMedia('(prefers-reduced-transparency: reduce)')`, read once and subscribed to for changes. Missing `matchMedia` counts as "no preference".
- Effective state = override ? off : stored choice. It is written to `document.documentElement.dataset.glass`.
- `main.tsx` applies the effective state before `createRoot(...).render(...)`. The page is empty until then, so there is no flash of the wrong state and no inline script is needed.
- The provider exposes `{ glass, systemOverride, setGlass }` to the settings page.

*Alternative*: an inline script in `index.html`, the usual trick against theme flashes. Rejected: not needed because nothing is rendered before the module runs, and an inline script would stand in the way of a strict Content-Security-Policy later.

*Alternative*: store the choice on the server. Not possible yet (no accounts) and not wanted: whether glass runs smoothly depends on the device.

### Icons: `@mdi/js` with a project-owned `Icon` component

`@mdi/js` exports each icon as an SVG path string, so only imported icons end up in the bundle. `src/components/Icon.tsx` renders a path in a 24×24 `<svg>` with `fill="currentColor"`, `aria-hidden` by default and an optional accessible label. Outline variants are used throughout. `lucide-react` is removed from `package.json`.

`components.json` keeps `"iconLibrary": "lucide"` because the shadcn CLI does not offer Material Design Icons; the rule "replace the icons of every component you add" goes into the README.

*Alternative*: `@mdi/react`. Rejected: it is one small component we can own, and it saves a dependency that lags behind React releases.

### Logo as a component and as the favicon

`src/components/Logo.tsx` draws the mark from two SVG paths (the upper note at 50 % opacity) in `currentColor`, coloured with `--primary`, optionally followed by the name. `public/favicon.svg` is replaced by the same mark with the accent colour written out, because a favicon cannot read CSS variables. Changing the accent colour therefore means changing the token and the favicon.

### Typeface bundled with the app

`@fontsource-variable/inter` (OFL-1.1) is imported once in `main.tsx`; Vite emits the font files as hashed assets under `/assets/`, which the backend already caches for a year. `--font-sans` is set to `"Inter Variable"` with the system stack as fallback.

### Shell as a layout route with a project-owned sidebar

```
<Routes>
  <Route element={<AppShell />}>          sidebar + <main><Outlet /></main>
    <Route path="/"          element={<StartPage />} />
    <Route path="/settings"  element={<SettingsPage />} />
    <Route path="*"          element={<NotFoundPage />} />
  </Route>
</Routes>
```

`src/shell/navigation.ts` is the list of entries (`to`, `label`, `icon`); later changes append to it. The first two are "Home" for the start page and "Settings". The sidebar renders the logo as a link to `/` and the entries as `NavLink`s, which set `aria-current="page"`. `StartPage` and `NotFoundPage` lose their full-screen centring and render as content.

On viewports below 768 px the sidebar is not rendered in the layout; a header bar with the logo and a button labelled "Open navigation" opens it in a dialog (Radix `Dialog` from the `radix-ui` package that is already installed), which gives focus trapping, Escape to close and a labelled region. Choosing an entry closes it.

*Alternative*: the shadcn `sidebar` component in its floating variant. Rejected for now: it brings five further components (sheet, tooltip, separator, skeleton, input) and features this change does not use (icon rail, cookie state, keyboard shortcut), each with Lucide icons to swap, and the registry may not be reachable where the change is implemented. It can replace the own sidebar when the icon rail is wanted.

### Settings page and switch

`/settings` shows a heading and one `surface` card "Appearance" with a switch "Glass look" and a line of description. With the system override active the switch is disabled, shown as off, and a note says that the system setting for reduced transparency keeps the glass look off. The switch is `src/components/ui/switch.tsx`, a thin wrapper around Radix `Switch` in the shadcn style, written by hand.

### Button motion in CSS only

The motion is one Tailwind utility, `pressable`, defined in `index.css`; no animation library. `buttonVariants` includes it, and so do the sidebar's entries, which are links and not `Button`s.

- Hover, only under `@media (hover: hover)`: the button moves up 2 px (3 px for icon-only buttons) and its icon scales to 1.16 and rotates −8°. Transition 200–280 ms with `--ease-spring: cubic-bezier(.34, 1.56, .64, 1)`, which overshoots slightly.
- Press (`:active`): scale to 0.94 (0.86 for icon-only buttons), and the button darkens slightly (`brightness(0.92)`). The darkening is what still shows the pressed state when motion is reduced.
- Selected: elements with `aria-current="page"` or `aria-pressed="true"` play a 400 ms `pop` keyframe once when the state is set. Icon-only buttons pop as a whole (scale 0.6 → 1.18 → 1). On wider elements such as a navigation entry that range looks like a jump, so there the icon pops with it and the element itself only from 0.94 over 1.04 to 1.
- Disabled buttons have none of this.
- `@media (prefers-reduced-motion: reduce)` removes the movement and the keyframes; the colour changes of hover, pressed and selected remain.

The hover media query is what keeps a tapped button from staying lifted on touch screens.

### Tests

- `src/test/setup.ts` gains a `matchMedia` stub that tests can steer (reduced transparency on/off) and clears `localStorage` between tests.
- Unit tests for the appearance module: default on, choice persists, storage failure falls back to memory, override forces off and leaves the stored choice alone, lifting the override restores it.
- Component tests through `<App />`: shell landmarks and logo link, `aria-current` on the right entry, settings route renders and the switch toggles `data-glass` on the document, not-found inside the shell, narrow-screen open/choose/close. The existing start page tests keep passing unchanged in meaning.
- Motion, glass rendering, contrast and layout are CSS and cannot be asserted in jsdom. End-to-end tests with Playwright (`frontend/e2e/`, run by `npm run test:e2e` and in CI) cover every scenario of both specs in Chromium against the built app, with `/api/info` mocked so that no backend is needed. They run at 1440 px and 390 px width and emulate reduced motion, reduced transparency, a dark system scheme, touch input and a browser that refuses storage.
- Contrast is measured, not calculated from tokens: the page is photographed with its text made invisible and every text and icon is compared with the pixels behind it, so glass, blur and grid lines are part of the result.
- Two things Chromium cannot do are tested indirectly. It always supports backdrop blur, so the no-blur fallback is checked by the presence of its `@supports` rule and by measuring contrast with the fallback's values applied. Headless Chromium does not mark an element as pressed during an emulated touch, so the pressed state is forced there.

## Risks / Trade-offs

- [`prefers-reduced-transparency` is not implemented by every browser] → Where it is missing the override never triggers; the user can still switch the glass look off by hand. The spec scenario is verified in a browser that supports the query.
- [Backdrop blur costs rendering time, most of all over a canvas that moves] → Blur radius is small (5 px) and only `surface` elements have it; the setting and the system override are the escape hatches. The whiteboard change must measure this on the board before relying on it.
- [Translucent surfaces lower contrast] → `--muted-foreground` is darkened and glass opacity fixed at 40 % over a light ground; contrast is checked for body and secondary text on glass.
- [Accent colour is a placeholder] → It exists in exactly two places, the `--primary` token and `favicon.svg`; both are named in the README.
- [Hand-written `switch` and sidebar instead of registry components] → They follow shadcn conventions (`data-slot`, `cn`, variants) so a registry version can replace them without touching callers.
- [Removing `lucide-react` breaks components copied from shadcn later] → The build fails on the missing import, which is the intended reminder; the README states the rule.

## Migration Plan

Frontend-only and stateless: deploy the new image; roll back by deploying the previous one. A stored appearance choice left in a browser is ignored by older versions.

## Open Questions

- The final accent colour. It changes two values and no structure.
- Whether a single-colour logo and one for dark backgrounds are needed. Nothing in this change uses them.
