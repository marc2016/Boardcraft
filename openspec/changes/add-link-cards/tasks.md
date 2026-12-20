## 1. Server

- [ ] 1.1 `SafeFetcher` on Apache HttpClient 5 with a public-only `DnsResolver`, ports 80/443, manual redirects, size and time limits; unit tests for refused addresses
- [ ] 1.2 `LinkPages`: address check and head scan (Open Graph, Twitter, title, description, icons, entities, charset); unit tests
- [ ] 1.3 `LinkPreviews` + `POST /api/boards/{id}/links`: role check, pictures kept through `BoardImages`, property `boardcraft.links.previews`; tests with a local page
- [ ] 1.4 `ElementCheck` type `link`; image cleanup, copies and board files count `image` and `favicon`; MCP type lists know `link`

## 2. Web app

- [ ] 2.1 `LinkElement` in the model, sizes, geometry, motion, reading name, colours, clipboard
- [ ] 2.2 Draw the card in `ElementView`: picture, site line with icon, title, description, fallback
- [ ] 2.3 `LinkButtons` overlay with the open button; `LinkDialog` to add and edit; double click edits
- [ ] 2.4 Toolbar item "Link", paste of a single web address, selection bar "Edit link"
- [ ] 2.5 Pictures and PDF embed both pictures
- [ ] 2.6 Texts in all eight languages

## 3. Tests and docs

- [ ] 3.1 Unit tests for drawing, the address rule and placing
- [ ] 3.2 e2e: add by dialog and by paste with a routed server answer, open button, edit, fallback
- [ ] 3.3 README and data protection docs: outbound requests for link previews and the property
- [ ] 3.4 Follow-up issue for an admin page switch
