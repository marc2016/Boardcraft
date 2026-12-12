# Proposal

Issue: #6

## Why

A board holds sticky notes, shapes, text, strokes and arrows, but no pictures. Screenshots, photos of a paper sketch, logos and mock-ups are a large part of what teams put on a whiteboard, and today they have to be described in words or kept elsewhere. Later work (board export and import #63, PDF export #65, import from Miro #62, profile pictures #58) also needs a place where the server keeps uploaded files; this change creates it.

## What Changes

- An editor can put an image on a board: with a new "Image" button in the toolbar that opens the file picker, by dropping image files onto the board, or by pasting an image from the clipboard. PNG, JPEG, GIF and WebP up to 10 MB are accepted.
- An image is a new kind of element. It can be selected, moved, resized (the corners keep its proportions), duplicated, reordered, deleted and undone like any other element, and arrows attach and dock to it. Everybody on the board sees it at once.
- The server keeps the files in an **S3-compatible object store** (AWS S3, Garage, RustFS, SeaweedFS, Cloudflare R2, Hetzner Object Storage and the like) that the administrator configures through environment variables: endpoint, region, bucket, access key, secret key and path-style addressing. The database keeps only what is needed to find a file and to check access.
- Image storage is optional, like OIDC and email delivery: without it Boardcraft works as before, and the web app does not offer images. Elements of images already on a board still show a placeholder if storage is removed later.
- Files are uploaded to and delivered by the server, behind the same login and board roles as everything else: only members of the board see its images, only editors and owners add them. The server checks that a file really is one of the accepted formats, whatever the browser claims.
- Files that no element of a board refers to any more, and the files of boards deleted for good, are removed from the object store after a grace period that keeps undo working.
- The PNG export and the preview tile of the overview show the images.
- SVG files are not accepted in this change: they can carry scripts and need sanitising. A follow-up issue will cover them.

## Capabilities

### New Capabilities

- `board-images`: uploading image files for a board, checking and storing them in an S3-compatible object store, delivering them to members only, removing files no longer used, and configuring the store through the environment.

### Modified Capabilities

- `whiteboard-canvas`: a new element type, the image, with how it is placed, resized and drawn, how the server checks it, and that exported pictures show it.

## Impact

- **Backend**: new dependency on the AWS SDK for Java v2 (S3 client only); new settings `BOARDCRAFT_S3_*`; a Flyway migration for the table of images; new endpoints `POST /api/boards/{id}/images` and `GET /api/images/{imageId}`; `ElementCheck` learns the type `image`; the session answer reports whether images are available; the hourly purge also removes unused files.
- **Frontend**: new element type in `model.ts` and everything that switches on the type (geometry, motion, reading, rendering, docking); toolbar button, drop and paste on the canvas; upload in `lib/api.ts`; images inlined when a picture of the board is made.
- **Operations**: `compose.yaml` gets an optional local S3 service for development; `deploy/compose.yaml`, `.env.example` and the README describe the new settings, which the update script then offers as new settings.
- **Tests**: backend integration tests run against an S3 container through Testcontainers.
