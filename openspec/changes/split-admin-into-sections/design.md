## Context

`AdminPage` rendered every section one below the other in a `max-w-4xl` column.

## Decisions

- **Sections by address, not by state.** A route `/admin/:section` next to `/admin`
  picks the section, so a section can be linked, bookmarked and survives a reload, and
  the browser's back button moves between sections. The overview has no segment of its
  own, so the old address `/admin` keeps working and opens the cockpit.
- **Tabs as links.** The navigation is a `nav` with links, the current one marked with
  `aria-current="page"`, rather than an ARIA tab list: each tab changes the address
  like any other link, and screen readers announce it as navigation. The links are at
  least 44 px high for fingers, and the row scrolls sideways when it does not fit.
- **Grouping.** Settings that shape the instance (registration, size of sticky notes,
  videos, board history) form "Settings"; the on/off switches for integrations
  (assistants, guest links, Miro import) form "Features". The cockpit is the overview.
- **Full width.** The column limit is removed for the administration and the page of
  an account. Cards in Settings and Features stand in two columns from the `xl`
  breakpoint, so their text keeps a readable line length.

## Risks

- Links to `/admin` that expected the accounts now land on the overview; the tab to
  the accounts is one click away.
