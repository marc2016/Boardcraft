## Why

Issue: #81

Images on a board accept PNG, JPEG, GIF and WebP. SVG files were refused because an SVG
can carry scripts, event handlers and links to other servers. Logos, icons and diagrams
are often SVG, so people had to convert them first.

## What Changes

- The server accepts SVG uploads and cleans them before storing: only drawing
  elements and their presentation attributes stay. Scripts, event handlers,
  `foreignObject`, animations, links to other places, external references in
  `url(…)` and `@import` are removed. Embedded raster images stay only as
  `data:image/png|jpeg|gif|webp` URLs.
- Documents with entity declarations, or that are no SVG, are refused.
- The size comes from `width`/`height`, else the `viewBox`, else 300 × 150; the cleaned
  file gets explicit `width` and `height`.
- Images are delivered with a policy that forbids scripts and outside loads; an SVG may
  keep inline styles and embedded data images.
- The file picker of the toolbar offers SVG files; the error message names SVG.

## Capabilities

### New Capabilities

### Modified Capabilities

- `board-images`: SVG uploads, cleaned on the server.

## Impact

- Backend: new `SvgImages`, `BoardImages.upload`, `ImageController` headers.
- Frontend: `Toolbar.tsx` accept list, `errors.ts` message.
- No migration.
