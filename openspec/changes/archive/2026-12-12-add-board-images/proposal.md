# Proposal

Issue: #6

## Why

A board holds sticky notes, shapes, text, strokes and arrows, but no pictures. Screenshots, photos of a paper sketch, logos and mock-ups are a large part of what teams put on a whiteboard, and today they have to be described in words or kept elsewhere. Later work (board export and import #63, PDF export #65, import from Miro #62, profile pictures #58) also needs a place where the server keeps uploaded files; this change creates it.

## What Changes

- An editor can put an image on a board: with a new "Image" button in the toolbar that opens the file picker, by dropping image files onto the board, or by pasting an image from the clipboard. PNG, JPEG, GIF and WebP up to 10 MB are accepted.
- Pasting from the clipboard is a first-class way in: screenshots, images copied in the browser and copied image files are placed with Ctrl+V or ⌘V. Text that is being typed still receives pasted text.
- An image is a new kind of element. It can be selected, moved, resized (the corners keep its proportions), duplicated, reordered, deleted and undone like any other element. Everybody on the board sees it at once.
- Images have the four docking points at the middles of their sides like notes, shapes and text: arrows are drawn from and to them and stay docked. A click on an image's marker, or an arrow let go on the empty board, adds a connected sticky note (a copy of the picture would rarely be wanted).
- Asked for in the same go: on every element, the docking point under the pointer stands out (grows and fills with the accent colour), so that it is clear which point a drag or click will use.
- The server keeps the files in an **S3-compatible object store** (Google Cloud Storage, which hosting is planned on, through its S3-compatible XML API with HMAC keys; also AWS S3, Garage, RustFS, SeaweedFS, Cloudflare R2, Hetzner Object Storage and the like) that the administrator configures through environment variables: endpoint, region, bucket, access key, secret key and path-style addressing. The database keeps only what is needed to find a file and to check access.
- For development and for installations without an object store, the server can instead keep the files in a **folder of its own file system**, such as a Docker volume. Both compose files of the repository use such a folder (`./files`) by default, so a new installation and local development have images without running anything extra; switching to S3 needs only the S3 settings.
- Image storage stays optional, like OIDC and email delivery: with neither S3 nor a folder configured Boardcraft works as before, and the web app does not offer images. Elements of images already on a board still show a placeholder if storage is removed later.
- Files are uploaded to and delivered by the server, behind the same login and board roles as everything else: only members of the board see its images, only editors and owners add them. The server checks that a file really is one of the accepted formats, whatever the browser claims.
- Files that no element of a board refers to any more, and the files of boards deleted for good, are removed from the object store after a grace period that keeps undo working.
- The PNG export and the preview tile of the overview show the images.
- SVG files are not accepted in this change: they can carry scripts and need sanitising. A follow-up issue will cover them.

## Capabilities

### New Capabilities

- `board-images`: uploading image files for a board, checking and storing them in an S3-compatible object store or a local folder, delivering them to members only, removing files no longer used, and configuring the store through the environment.

### Modified Capabilities

- `whiteboard-canvas`: a new element type, the image, with how it is placed (button, drop, clipboard), resized and drawn, its docking points and connected element, how the server checks it, and that exported pictures show it; and a hover state for the docking-point markers of all elements.

## Impact

- **Backend**: new dependency on the AWS SDK for Java v2 (S3 client only); new settings `BOARDCRAFT_S3_*` and `BOARDCRAFT_FILES_DIR`; a Flyway migration for the table of images; new endpoints `POST /api/boards/{id}/images` and `GET /api/images/{imageId}`; `ElementCheck` learns the type `image`; the session answer reports whether images are available; the hourly purge also removes unused files.
- **Frontend**: new element type in `model.ts` and everything that switches on the type (geometry, motion, reading, rendering, docking); toolbar button, drop and paste on the canvas; upload in `lib/api.ts`; images inlined when a picture of the board is made.
- **Operations**: both compose files mount `./files` and set the folder by default; the server image creates the folder for its non-root user; `compose.yaml` gets an optional local S3 service for trying the S3 path; `deploy/compose.yaml`, `.env.example` and the README describe the new settings, which the update script then offers as new settings. Backups now cover `./files` (or the bucket) next to the database.
- **Tests**: backend integration tests run against both kinds of storage: a temporary folder, and an S3 container through Testcontainers.
