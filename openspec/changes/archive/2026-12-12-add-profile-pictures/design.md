## Decisions

- **Cropping happens in the browser.** The person chooses the section on the original;
  the browser draws it onto a 512 × 512 canvas and sends a JPEG. The server only checks
  type, size and pixel size, so it needs no image processing. 512 px stays sharp in the
  largest avatar (64 px on the settings page) on screens with twice the pixels.
- **Round, not square or round**: every avatar in the app is a circle, so the dialog
  shows the circle others will see over the square crop. A choice of shape would have no
  effect anywhere; the square is kept, so a square use later needs no new upload.
- **Stored in the database** (bytea, ≤ 512 KB) rather than the image store: images on
  boards need optional object storage, pictures should work on every instance.
- **Cache-friendly address**: `/api/accounts/{id}/picture?v=<millis>` with the time of the
  last change; delivered `private, immutable` for a year, `nosniff` and a sandboxing CSP.
- **Who sees it**: everybody signed in on the instance, like names on shared boards.
- **Presence** carries the address from when the person connected; a change shows on
  boards at the next connection.
- **Initials stay underneath** the picture, so they show while it loads or if it fails.
- Migration number V16 (V15 is the toolbar).
