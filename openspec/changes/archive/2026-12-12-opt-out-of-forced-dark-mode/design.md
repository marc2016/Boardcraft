# Design

## Context

The app is light only since the visual design change: the `.dark` block was removed and `index.html` says `<meta name="color-scheme" content="light">`. That keeps the operating system's preference from switching anything, but browsers with a forced dark mode still darken pages that only support light. Chromium does this while painting, element by element, with thresholds on colour and size. In Chromium with `--blink-settings=forceDarkModeEnabled=true` the floating bars (board menu, toolbar, zoom, selection bar) turn dark grey while the drafting-board backdrop stays light, and what is darkened changes as elements appear. On the reporter's device the whole board was dark and selecting a note flipped it back.

## Goals / Non-Goals

**Goals:** the app looks the same whether or not the browser forces dark mode; a test guards it.

**Non-Goals:** a real dark scheme (#14).

## Decisions

- **`only light`.** CSS Color Adjustment defines the `only` keyword to forbid the user agent from overriding the colour scheme; Chromium turns its auto dark mode off for such pages. It is set both in the meta tag (read before any style loads) and as `color-scheme` on `:root` in `index.css`, so it holds whichever the browser looks at.
- **Test in Chromium with forced dark mode.** The appearance e2e test launches Chromium with `--blink-settings=forceDarkModeEnabled=true`, opens a board with a note, and compares the background colour of the board menu island and of the selection bar in the pixels of a screenshot with the light surface colour. Computed styles would not show it, because the darkening happens while painting. Without the fix the selection bar is painted `rgb(62 62 64)`.

## Risks / Trade-offs

- Browsers that ignore `only` (older ones, or dark-mode extensions that inject their own styles) still darken the page. Nothing in the page can stop an extension; that is accepted.
