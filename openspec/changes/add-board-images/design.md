# Design

## Context

See proposal.md for why. What exists today:

- Elements travel over the board's WebSocket (`BoardSocket`, `BoardRooms`) and are stored as JSON in `board_elements` (`BoardElements`). `ElementCheck` is the one place that decides what an element is; it keeps only known fields per type.
- The only binary data the server keeps is the board preview: a PNG in `board_previews.image` (bytea), uploaded as a raw body (`PUT /api/boards/{id}/preview`, `BoardPreviews`) and delivered with `Cache-Control: private`.
- `BoardAccess.require(board, account, role)` decides access; boards in the trash do not exist there. `BoardPurge` runs hourly and deletes boards whose time in the trash is over; `board_elements` cascades with the board.
- Optional parts (OIDC, SMTP) are records in `BoardcraftProperties`, checked in `BoardcraftSettings` (incomplete configuration fails the start through `InvalidSettingException`), and reported to the web app in `SessionController.SessionView`.
- The frontend switches on the element type in `model.ts`, `geometry.ts`, `motion.ts`, `reading.ts`, `ElementView.tsx`, `Canvas.tsx` and `actions.ts`. `isBox` means "carries text and lines attach to it".
- Pictures of the board (`picture.ts`) render `BoardPicture` to a standalone SVG and draw it into a canvas through an `<img>`. Such an SVG cannot load anything from outside; every resource must be inline.
- The user chose an S3-compatible store over PostgreSQL and a file volume.

## Goals / Non-Goals

**Goals:**

- One storage service for uploaded files that later features (#63, #65, #62, #58) reuse.
- Images stay behind the existing login and board roles; no file is reachable by URL alone.
- Works with any S3-compatible store, including self-hosted ones on a path-style address.

**Non-Goals:**

- SVG upload (needs sanitising; follow-up issue).
- Cropping, rotating, filters, captions or alt text typed by the person.
- Downscaling or thumbnails on the server. The browser shows the original; the 10 MB limit bounds the cost.
- Copying images when a board is copied or exported; #63 decides that.
- Migrating existing installations to a bundled object store: storage stays optional.

## Decisions

### The server proxies every read and write

Uploads go to the server (`POST /api/boards/{id}/images`, raw body), which checks role and format and writes the object. Reads go to `GET /api/images/{imageId}`, which looks up the image's board, requires `VIEWER` through `BoardAccess`, and streams the object.

*Alternative:* presigned URLs straight to the bucket. Rejected: a presigned URL works for anybody who has it until it expires, the bucket would need CORS for the export (which `fetch`es images to inline them), and many self-hosted setups do not expose the store to browsers at all. Proxying keeps one origin and one access model. The cost is that image bytes pass through the server; with the 10 MB limit and browser caching that is acceptable.

The read path is global (`/api/images/{id}`) rather than under the board, so that rendering an element needs only the image id. The server still checks the board the image belongs to.

### AWS SDK for Java v2, S3 module only

`software.amazon.awssdk:s3` with the `url-connection-client` HTTP client (no Netty, no Apache client), configured with endpoint override, region (default `us-east-1`), static credentials and `forcePathStyle`. It is the reference client, every S3-compatible store tests against it, and Spring Boot needs no extra starter.

*Alternative:* MinIO Java client. Rejected: smaller, but the project behind it reduced its open-source distribution, and it adds OkHttp and Kotlin to the classpath.

### Settings

`BOARDCRAFT_S3_ENDPOINT`, `BOARDCRAFT_S3_REGION`, `BOARDCRAFT_S3_BUCKET`, `BOARDCRAFT_S3_ACCESS_KEY`, `BOARDCRAFT_S3_SECRET_KEY`, `BOARDCRAFT_S3_PATH_STYLE` (default `true`, which every self-hosted store understands; AWS also still accepts it). Endpoint, bucket and both keys are needed together; some but not all fails the start like an incomplete OIDC configuration. The bucket must exist; the server does not create it, so it needs no rights beyond `GetObject`, `PutObject` and `DeleteObject` on its bucket. The session answer gains `images: boolean`.

### Records in PostgreSQL, bytes in the bucket

Migration `V7__board_images.sql`:

```
board_images (id uuid PK, board_id uuid NOT NULL, content_type text, size bigint,
              width int, height int, created_by uuid, created_at timestamptz)
```

No foreign key to `boards`: when a board is deleted for good its rows must outlive it until the cleanup has deleted the objects. Object key: `boards/<boardId>/images/<imageId>`, so that a board's files can also be found by prefix.

An expression index `board_elements ((data->>'image')) WHERE type = 'image'` makes the "still referenced" check cheap.

### Format from the bytes

The server reads the magic bytes (PNG signature, JPEG `FF D8 FF`, `GIF87a`/`GIF89a`, `RIFF....WEBP`) and the pixel size from the header of each format, and stores the content type it found. The `Content-Type` of the request is ignored. The body is read with a limit of 10 MB + 1 byte, as `storePreview` does; Spring's multipart is not used.

Delivery sets the stored `Content-Type`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, and `Cache-Control: private, max-age=31536000, immutable` (an image id never gets other bytes).

### The image element

```
type: 'image', data: { x, y, w, h, image: <uuid>, name: <file name, ≤ 255> }
```

`ElementCheck` checks the shape of the data as for other boxes. Whether `image` belongs to the board needs the database, so `BoardRooms` checks it before storing (one query for all image ids of a change) and answers `invalid_element` like any other refusal. Elements from before are unaffected.

In the frontend, `isBox` is split: `isAttachable` (note, shape, text, image: lines attach, docking points, snapping targets) and `isBox` stays for elements with text. Images go through `boundsOf`, `hits`, `moved`, `resized` like notes. Resizing keeps proportions when a single image is resized at a corner; side handles stretch. `withColor` and the colour bar skip images. `ElementView` draws `<image href="/api/images/<id>" preserveAspectRatio="none">` over a light placeholder rectangle with an image icon, which shows while loading and when loading fails.

### Placing

`placeImages(store, files, at)` in `actions.ts` uploads each file, then creates the elements in one undo step: scaled to at most 640 on the longer side and at most 80 % of the visible board, centred at `at` (middle of the view for the button and paste, the drop point otherwise), several files side by side with the usual gap, then selected. While uploading the toolbar button shows that it is busy; a refusal shows the server's reason in the board's existing notice.

### Pictures inline the images

Before `pictureSvg` renders, `picture.ts` fetches every image an element refers to (deduplicated), turns it into a data URL and passes a map to `BoardPicture`, which hands it to `ElementView` as the `href`. A failed fetch leaves the placeholder. For the preview, images are drawn as they are; the preview limit of 512 KB can be exceeded by photos, in which case the preview is skipped as today (`previewOf` returns null).

### Cleanup in the hourly purge

`BoardImages.purge()` runs after `Boards.purge()` in `BoardPurge`. It selects up to 500 images that are older than a day and have no row in `board_elements` with `type = 'image' AND data->>'image' = id` on the same board (tombstones count, so undo keeps working for as long as tombstones live, 30 days), plus images whose board row no longer exists. It deletes the objects (one `DeleteObjects` call per batch), then the rows. An object that is already gone counts as deleted. When the store is unreachable it logs and tries again next hour.

### Development and tests

`compose.yaml` gets an `s3` service behind a profile `images` running `adobe/s3mock` with an initial bucket `boardcraft`, and `.env.example` shows the matching settings. Backend tests start the same image through Testcontainers (`GenericContainer`, port 9090) in `TestcontainersConfiguration`, so every integration test has images available; a separate test class runs without the settings to check the "not available" case.

## Risks / Trade-offs

- [Image bytes pass through the server] → 10 MB limit, streaming instead of buffering on reads, long browser caching.
- [Database and bucket can disagree, e.g. a row whose object is gone after a restore from backup] → the element shows its placeholder; deleting the row is safe because a missing object counts as deleted.
- [Upload succeeds but the element is never created (tab closed)] → the cleanup removes images unreferenced for a day.
- [A board backup is no longer only the database] → the README says that the bucket must be backed up together with the database.
- [Large photos make the PNG export heavy] → the export is already limited to 8000 px per side; images are drawn at board size, not at their pixel size.
- [`adobe/s3mock` differs from real stores in corner cases] → the client uses only `PutObject`, `GetObject`, `DeleteObjects` and `HeadBucket`, which it implements fully.

## Migration Plan

The migration only adds a table and an index. Installations without the new settings behave as before. To turn images on, an administrator creates a bucket, sets the `BOARDCRAFT_S3_*` variables (the update script offers them as new settings) and restarts. Rolling back the server version leaves the table unused; image elements are then refused by the older server's check, so a rollback should go with removing image elements or staying on the newer version.

## Open Questions

- Whether the upload limit should be a setting. 10 MB fixed for now; making it configurable later changes no spec beyond the number.
