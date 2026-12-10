# Tasks

All paths are relative to `frontend/`. "The checks" means `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`.

## 1. Theme and typeface

- [x] 1.1 Add `@fontsource-variable/inter`, import it in `src/main.tsx` and set `--font-sans` to it with the system stack as fallback; verify `npm run build` emits the font under `dist/assets/` and the built CSS references no other host
- [x] 1.2 Rewrite the tokens in `src/index.css` as in design.md (radius, background, foreground, muted foreground, primary and ring, plus `--surface`, `--surface-border`, `--shadow-float`, `--grid-minor`, `--grid-major`, `--ease-spring`), delete the `.dark` block and the `dark` custom variant, and add `<meta name="color-scheme" content="light">` to `index.html`; verify `grep -n "dark" src/index.css` finds nothing and the checks pass
- [x] 1.3 Add the drafting-board backdrop to `body` (minor and major line grid, fixed attachment); verify in the browser that the grid shows behind the page and does not scroll with it

## 2. Icons and logo

- [x] 2.1 Add `@mdi/js` and `src/components/Icon.tsx` (24×24 SVG from a path, `currentColor`, hidden from assistive technology unless a label is given) with a test for both the hidden and the labelled case; verify the test passes
- [x] 2.2 Replace the three Lucide icons in `src/pages/StartPage.tsx` with outline Material Design Icons and remove `lucide-react` from `package.json`; verify `grep -rn "lucide" src package.json` finds nothing and the start page tests pass
- [x] 2.3 Add `src/components/Logo.tsx` (mark of two stacked notes forming a B, optional name "Boardcraft", coloured with `--primary`) and replace `public/favicon.svg` with the same mark in the accent colour; verify a test finds the name and the browser tab shows the new icon
- [x] 2.4 Add a "Design conventions" section to the README's Development part: Material Design Icons only and the rule to replace the icons of every shadcn/ui component that is added, the `surface` utility, and the two places that hold the accent colour (`--primary` and `favicon.svg`); verify the named files and tokens exist as written

## 3. Surfaces and the glass look

- [x] 3.1 Add the `surface` utility and the `data-glass="on"` token overrides and blur to `src/index.css`, including the `@supports not (backdrop-filter: ...)` fallback, and make `Card` use `surface`; verify in the browser that setting `data-glass` to `on` and `off` on `<html>` by hand switches the card between translucent and opaque
- [x] 3.2 Extend `src/test/setup.ts` with a steerable `matchMedia` stub and clear `localStorage` between tests; verify the existing tests still pass
- [x] 3.3 Implement the appearance logic in `src/appearance/` (stored choice under `boardcraft.appearance.glass`, default on, in-memory fallback when storage fails, reduced-transparency override, effective state written to `document.documentElement.dataset.glass`) with unit tests for: first visit, choice persists, storage refuses, override forces off without changing the stored choice, override lifted; verify the tests pass
- [x] 3.4 Apply the effective state in `src/main.tsx` before the first render and add the React provider exposing `glass`, `systemOverride` and `setGlass`; verify by reloading with the choice stored as `off` that no translucent frame is shown first
- [x] 3.5 Check contrast in the browser with the glass look on and off: body text and secondary text on a surface, and text directly on the backdrop, each at least 4.5:1; record the measured ratios in the pull request and adjust `--muted-foreground` or the glass opacity if one fails
  - Note: no pull request exists yet, so the ratios are in the commit message of the implementation. Lowest values: 4.87:1 for secondary text directly on the backdrop where a major grid line crosses it, 5.14:1 for an icon on glass, 7.31:1 for secondary text on glass.

## 4. Button motion

- [x] 4.1 Add hover lift and icon tilt (only under `(hover: hover)`), press scale and the `pop` keyframe for `aria-current="page"` and `aria-pressed="true"` to `buttonVariants` and `src/index.css`, with none of it on disabled buttons; verify each of the scenarios "Pointer over a button", "Pressing a button", "Becoming selected", "Disabled button" and "Touch input" (touch emulation) in the browser
  - Note: headless Chromium does not mark an element as pressed during an emulated touch. The touch scenario was checked by forcing the pressed state on a device without hover, and by a real tap for "does not stay lifted".
- [x] 4.2 Switch all of it off under `prefers-reduced-motion: reduce` while keeping the colour changes; verify with reduced motion emulated that nothing moves and hover, pressed and selected still look different

## 5. App shell

- [x] 5.1 Add `src/shell/navigation.ts` (entries for the start page and "Settings" with their icons) and `src/shell/Sidebar.tsx` (a `surface` with the logo linking to `/` and the entries as `NavLink`s inside a labelled `<nav>`); verify a test finds the navigation landmark, both entries and the logo link
- [x] 5.2 Add `src/shell/AppShell.tsx` as a layout route (sidebar plus `<main>` with the outlet) and move the routes in `src/App.tsx` under it; change `StartPage` and `NotFoundPage` to render as content instead of full-screen pages; verify tests for: start page inside the shell, `aria-current` on the right entry after navigating, and "Page not found" inside the shell with its link back
- [x] 5.3 Add the narrow-screen behaviour below 768 px: sidebar out of the layout, a header button "Open navigation" that opens it in a Radix dialog, closing on choice and on dismissal; verify tests for open, choose and dismiss with the `matchMedia` stub set to a narrow viewport, and check at 390 px width in the browser
- [x] 5.4 Verify keyboard use in the browser: Tab reaches the logo, each entry and the page's controls with a visible focus ring, and Enter on an entry opens its page

## 6. Settings page

- [x] 6.1 Add `src/components/ui/switch.tsx` (Radix `Switch` in the shadcn style); verify a test toggles it with the keyboard and reads its state by role
- [x] 6.2 Add `src/pages/SettingsPage.tsx` at `/settings` with the "Appearance" card: the switch "Glass look" bound to the appearance provider, and with the system override active a disabled switch shown as off plus the explanatory note; verify tests for: the switch reflects the current state, toggling it changes `data-glass` on the document and the stored choice, and the override case

## 7. Integration checks

- [x] 7.1 Run the checks and `npm run format:check`; verify all pass
- [x] 7.2 Start the whole application with `docker compose --profile app up --build`, open `/`, go to the settings, switch the glass look off and on, and reload `/settings` directly; verify each step matches the spec scenarios and the backend's deep-link fallback serves the settings page
  - Note: the image could not be built in the implementation sandbox, because its build containers do not trust the sandbox's network proxy. The check ran against the same build steps done by hand (frontend build copied into the backend, jar packaged with JDK 25, run against PostgreSQL from `compose.yaml`). The image itself is built by CI (7.5).
- [x] 7.3 With the browser's network panel open, visit every page; verify there is no request to an origin other than the application's own
- [x] 7.4 Emulate reduced transparency in a browser that supports the media query; verify the surfaces are opaque, the settings page shows the note, and the stored choice returns when the emulation is switched off
- [x] 7.5 Push the branch and verify the CI jobs `Backend`, `Frontend` and `Container image` pass

## 8. End-to-end tests

- [x] 8.1 Add `@playwright/test` with `playwright.config.ts` (Chromium, built app served by `vite preview`), shared fixtures in `e2e/fixtures.ts` that mock `/api/info`, the script `npm run test:e2e`, and keep Vitest away from `e2e/`; verify `npm test` still runs only the unit tests and the checks pass
- [x] 8.2 Cover every scenario of `specs/app-shell/spec.md` in `e2e/shell.spec.ts` and `e2e/settings.spec.ts`, and the start page in `e2e/start-page.spec.ts`; verify each scenario has a test and they pass
- [x] 8.3 Cover every scenario of `specs/appearance/spec.md` in `e2e/appearance.spec.ts`, `e2e/motion.spec.ts` and `e2e/contrast.spec.ts` (contrast measured against the rendered pixels in every state and width); verify each scenario has a test and they pass three times in a row
- [x] 8.4 Run the end-to-end tests in the CI job `Frontend` and describe them in the README; verify the job passes on the pushed branch
