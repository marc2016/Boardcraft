## Context

Videos (#113) already turn a link into an element through the server: the server asks the
provider, keeps the preview picture as an image of the board (`BoardImages.upload`) and the
browser never contacts the provider. Link cards follow the same path, but the address is
any web page, so the server must defend itself against being used to reach the internal
network.

## Goals / Non-Goals

**Goals:** a readable card for any http(s) link; preview fetched once, server side, safely;
card in every picture and export of the board.

**Non-Goals:** refreshing previews on a schedule; an admin page switch (a property is
enough for now, see follow-up issue); previews for guests without an account (they can
open cards, not create them, as for videos); embedding the page itself.

## Decisions

### Element data

`link` is a box element: `x, y, w, h`, `url` (http or https, no user info, at most 2,000
characters), `title` (≤ 200), `description` (≤ 300), `site` (≤ 100), `image` (id of an image of the same board, or
null) and `favicon` (a PNG data address of at most 8 KB, or null). Sizes: 320 × 264 with
a picture, 320 × 104 without; smallest 120 × 48; resized freely.

The site icon is drawn again by the server as a PNG of at most 32 pixels a side and kept
inline in the element, instead of as a second image of the board. That keeps every rule
that knows the one `image` field (cleanup, copies, board files, pasting across boards)
as it is, and an icon of a few hundred bytes costs nothing in the element.

The server checks the address with `LinkPages.checkUrl` in `ElementCheck`; the browser uses
the same rule (`linkUrl.ts`). Only `http:` and `https:` are kept, so a card can never
carry `javascript:` or `data:` addresses.

### Fetching safely (`SafeFetcher`)

Apache HttpClient 5 (version managed by Spring Boot) with its own `DnsResolver`: every
address a host name resolves to must be public, otherwise the request is refused before a
connection opens. Because the connection uses exactly the addresses the resolver
returned, DNS rebinding between check and connection is not possible. Refused: loopback,
site-local and unique-local, link-local (cloud metadata 169.254.169.254), carrier-grade
NAT 100.64/10, multicast, any-local, 0/8, IPv4-mapped forms of these, and literal IPs of
these. Only ports 80 and 443. Redirects are followed by hand, at most 4, each through the
same checks. Time limit 5 s to connect and 5 s for the answer; at most 1 MB of HTML read
(only the head matters), 2 MB per picture, 200 KB per icon. `User-Agent: Boardcraft link
preview`. The property `boardcraft.links.allow-private=true` lets tests use a local server.

Alternative considered: the JDK `HttpClient` with a check before sending. Rejected
because the client resolves the name again, which leaves room for DNS rebinding.

### Reading the page (`LinkPages`)

A small, forgiving scan of `<meta>`, `<link>` and `<title>` tags in the first 1 MB (no
HTML library): `og:title` → `twitter:title` → `<title>`; `og:description` →
`twitter:description` → `description`; `og:site_name` → host without `www.`;
`og:image(:secure_url)` → `twitter:image`; icons from `apple-touch-icon`, then `icon` links,
then `/favicon.ico`. HTML entities are decoded, whitespace collapsed, texts cut with "…".
Relative addresses are resolved against the final page address. Charset from the
`Content-Type` header or `<meta charset>`, UTF-8 otherwise. Pictures are kept only if
`BoardImages` accepts their format (PNG, JPEG, GIF, WebP); icons only if Java can read
them (PNG, JPEG, GIF), so `.ico` files are skipped. At most three icons are tried and a
whole preview takes at most 12 seconds.

### Endpoint

`POST /api/boards/{id}/links` with `{url}`, editors only, answers `{url, title,
description, site, image, favicon}`, with `favicon` as the data address; `url` is the address as checked (the final address
after redirects is not used, so the card keeps what was pasted). Errors: `not_a_link` for
anything but an http(s) address. A page that cannot be read is no error: the answer has
empty texts and null pictures, and the card shows the fallback.

### Opening and editing

The card is drawn in SVG like every element. An overlay (like the video play buttons) puts
a real `<a target="_blank" rel="noopener noreferrer">` button on the card's top right
corner, at screen coordinates, for everybody who sees the board. Selecting and moving the
card works as for any element. Editors change the address with "Edit link" in the
selection bar or a double click/tap; the dialog fetches the preview again and replaces the
data as one undoable change.

### Pictures and files

`ElementCheck.imageOf` (`SHOWS_IMAGE`) and the cleanup and copy queries learn `link`;
`BoardFiles` exports and imports its picture like those of images and videos.
`picture.ts` embeds the picture as a data address; the icon is one already.

## Risks / Trade-offs

- Pages that need JavaScript or block bots give no preview → fallback card; acceptable.
- Fetching discloses the instance's address to the linked site → documented, property to
  turn it off.
- Five element types are added in parallel → conflicts in the toolbar, type lists and
  translations, resolved when main is merged before the merge.
