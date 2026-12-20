# Link card with preview picture

Issue: #390

## Why

Boards collect links to documents, tickets and websites. A bare URL in a sticky note says
little; a card with the page's title, a short description and its preview picture is far
easier to scan, and one tap takes you there.

## What Changes

- A new element type `link`: a card that shows the page's preview picture (Open Graph or
  Twitter card data), its title, a short description, the site's name and its icon.
- Pasting a single web address onto the board makes a link card (a video link still makes
  a video). A toolbar entry "Link" asks for the address.
- The server reads the page once, with a time limit, a size limit and protection against
  requests into the internal network (SSRF), and keeps the preview picture as an image of
  the board and the site icon as a small PNG in the card, so that browsers never load foreign pages or pictures.
- A button on the card opens the link in a new tab, for everybody who can see the board.
  Editors change the address from the selection bar or with a double click; the preview
  is fetched again.
- Without preview data the card shows the domain and the address.
- Link cards appear in the board picture, the overview preview, PNG and PDF export, and
  in board files (export and import, copies, templates).
- Self-hosters can turn the fetching off with `BOARDCRAFT_LINKS_PREVIEWS=false`; cards
  then show the domain and the address only.

## Capabilities

### New Capabilities

- `link-cards`: link card elements, how their preview is fetched safely and how they are
  shown, opened and changed.

### Modified Capabilities

None: images, exports and board files take the new type through the rules they already
have for images of the board.

## Impact

- Backend: new `links` package (`LinkPreviews`, `SafeFetcher`, `LinkPages`,
  `PublicAddresses`, `Favicons`), Apache HttpClient 5 as a dependency, endpoint
  `POST /api/boards/{id}/links`, element check for `link`, image cleanup, copies and
  board files count the card's `image`; MCP tools move and resize cards.
- Frontend: model type, drawing, open button overlay, dialog, paste, toolbar item, selection bar, pictures, texts in all eight languages.
- No database migration: elements keep their data as JSON.
