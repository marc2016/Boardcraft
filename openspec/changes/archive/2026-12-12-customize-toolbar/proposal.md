## Why

Issue: #146

The toolbar of a board shows every tool at once. Most people use only some of them,
and the long bar takes room and makes the common tools harder to find. Each person
should decide which tools sit in the bar, in which order, and which wait behind
"More tools".

## What Changes

- Each person can show or hide every toolbar button (tools, Image, Video) and change
  their order. Hidden buttons are in the "More tools" menu and keep their keys. Select
  always stays in the bar.
- "Customize toolbar…" in the "More tools" menu opens a dialog; the settings page gets
  a section "Toolbar" with the same list and "Reset to default".
- The choice is saved with the account (new table `account_toolbars`, endpoints
  `GET/PUT/DELETE /api/account/toolbar`) and copied to `localStorage` so that the bar
  is right before the server answers.
- On small screens the existing overflow stays and uses the person's order.
- Viewers keep their bar (select and hand) unchanged.

## Capabilities

### New Capabilities

- `toolbar-customization`: choosing and ordering the buttons of the toolbar per person.

### Modified Capabilities

## Impact

- Backend: migration V15, `Toolbars`, `AccountController`.
- Frontend: `toolbarLayout.ts`, `useToolbarLayout.ts`, `ToolbarCustomizer.tsx`, `Toolbar.tsx`, settings page.
