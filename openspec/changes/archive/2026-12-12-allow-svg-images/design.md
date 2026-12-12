## Context

Images are stored as uploaded and shown on the board with an SVG `<image>` element.
A browser never runs scripts of an SVG shown as an image, but the same file opened
directly under `/api/images/{id}` would be a document of the app's origin.

## Decisions

- **Clean on the server with an allow-list**, instead of rasterising. Rasterising would
  need a renderer (Batik or a headless browser) in the server image and lose the
  sharpness that is the point of SVG. The allow-list keeps only SVG-namespace drawing
  elements (shapes, text, gradients, filters, clip paths, masks, markers, `use`,
  `image`, `style`); everything else is removed with its content. `a` and `switch` are
  unwrapped so that the drawing inside stays.
- **Attributes**: everything in other namespaces (editor metadata such as Inkscape's)
  and every `on…` handler goes; `href`/`xlink:href` stays only for `#local` references,
  and on `image`/`feImage` for `data:` PNG, JPEG, GIF or WebP; any value with a `url(…)`
  that does not start with `#`, `javascript:` or `expression(` goes.
- **`<style>`** stays only without `@import`, backslash escapes and outside URLs.
- **Parser**: no external DTDs or entities are loaded; any `<!ENTITY` refuses the file,
  so that entity expansion cannot blow up. A DOCTYPE without entities is dropped.
- **Delivery** keeps `sandbox`, `default-src 'none'` and `nosniff`, adding only
  `style-src 'unsafe-inline'` and `img-src data:` so that cleaned SVGs render the same
  when opened directly. This is defence in depth: even an SVG the cleaner missed would
  not run when opened.
- **Size**: an SVG has no pixel size; width/height in px or unitless win, then the view
  box, then the browser default of 300 × 150, each side between 1 and 10 000.

## Risks / Trade-offs

- SVGs that rely on external fonts, CSS imports or `foreignObject` look different.
  Acceptable for a whiteboard.
- Copying images to other boards (#29) copies the cleaned bytes, so nothing changes there.
