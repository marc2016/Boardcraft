# Split the administration into sections and use the full width

Issue: #319

## Why

The administration shows everything on one long page: the server cockpit, the
instance settings, the switches for features, the accounts and the log. An
administrator who looks for one part, such as the accounts, has to scroll past all the
others. The page also keeps to a narrow column and leaves wide empty margins on large
screens, where the table of accounts and the log would have room to show more.

## What Changes

- The administration is split into five sections, reached through a row of tabs under
  the heading: Overview (the server cockpit), Accounts, Settings (registration, sticky
  notes, videos, board history), Features (assistants, guest links, import from Miro)
  and Log.
- Each section has its own address: `/admin` is the overview, the others are
  `/admin/accounts`, `/admin/settings`, `/admin/features` and `/admin/log`. An unknown
  section shows "Page not found".
- The page of one account (`/admin/accounts/<id>`) leads back to the accounts section.
- The administration and the page of an account use the whole width beside the
  sidebar. Settings and features stand in two columns where there is room.
- On a phone the tabs scroll sideways.
- The names of the sections in all eight languages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `administration`: sections with their own addresses, full width.

## Impact

- Frontend only: `AdminPage`, a new `AdminSectionNav`, `AdminAccountPage`, the routes
  in `App.tsx`, messages in `frontend/src/i18n/`, unit and e2e tests.
- No change to the server or its API.
