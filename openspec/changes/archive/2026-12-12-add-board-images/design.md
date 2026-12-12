# Design

## Context

See proposal.md for why. What exists today:

- Elements travel over the board's WebSocket (`BoardSocket`, `BoardRooms`) and are stored as JSON in `board_elements` (`BoardElements`). `ElementCheck` is the one place that decides what an element is; it keeps only known fields per type.
- The only binary data the server keeps is the board preview: a PNG in `board_previews.image` (bytea), uploaded as a raw body (`PUT /api/boards/{id}/preview`, `BoardPreviews`) and delivered with `Cache-Control: private`.
- `BoardAccess.require(board, account, role)` decides access; boards in the trash do not exist there. `BoardPurge` runs hourly and deletes boards whose time in the trash is over; `board_elements` cascades with the board.
- Optional parts (OIDC, SMTP) are records in `BoardcraftProperties`, checked in `BoardcraftSettings` (incomplete configuration fails the start through `InvalidSettingException`), and reported to the web app in `SessionController.SessionView`.
- The frontend switches on the element type in `model.ts`, `geometry.ts`, `motion.ts`, `reading.ts`, `ElementView.tsx`, `Canvas.tsx` and `actions.ts`. `isBox` means "carries text and lines attach to it".
- Pictures of the board (`picture.ts`) render `BoardPicture` to a standalone SVG and draw it into a canvas through an `<img>`. Such an SVG cannot load anything from outside; every resource must be inline.
- The user chose an S3-compatible store over PostgreSQL and a file volume, and later named Google Cloud Storage as the planned host. They chose to reach it through its S3-compatible XML API rather than a native GCS backend.

## Goals / Non-Goals

**Goals:**

- One storage service for uploaded files that later features (#63, #65, #62, #58) reuse, with two backends behind it: S3-compatible object store and local folder.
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

### Two backends behind one interface

`FileStore` has three operations: `put(key, bytes, contentType)`, `open(key)` (stream, or empty when missing) and `delete(keys)`. `S3FileStore` maps them to `PutObject`, `GetObject` and one `DeleteObject` per key. `FolderFileStore` writes `<folder>/<key>` through a temporary file in the same folder and an atomic move, so that a half-written file is never served; it deletes files and ignores missing ones. Everything above (`BoardImages`, records, checks, cleanup) is the same for both. Exactly one backend is created from the settings; with none there is no `FileStore` bean and images are off.

*Alternative:* bundle a self-hosted S3 server (Garage, RustFS, SeaweedFS) in the compose files and support only S3. Rejected as the default: it adds a third container with its own keys and bucket setup to every installation, while a folder on a volume needs nothing. The compose file for development still offers `adobe/s3mock` behind a profile to try the S3 path.

*Alternative:* keep the bytes in PostgreSQL as the fallback. Rejected: it would make the database grow with every photo and make the two backends differ in backup and cleanup.

The folder backend suits a single server instance; several instances behind a load balancer need S3 (or a shared volume). The README says so.

### AWS SDK for Java v2, S3 module only

`software.amazon.awssdk:s3` with the `url-connection-client` HTTP client (no Netty, no Apache client), configured with endpoint override, region (default `us-east-1`), static credentials and `forcePathStyle`. It is the reference client, every S3-compatible store tests against it, and Spring Boot needs no extra starter.

*Alternative:* MinIO Java client. Rejected: smaller, but the project behind it reduced its open-source distribution, and it adds OkHttp and Kotlin to the classpath.

### Google Cloud Storage as the planned target

GCS speaks the S3 protocol through its XML API at `https://storage.googleapis.com` with HMAC keys of a service account (`BOARDCRAFT_S3_ENDPOINT=https://storage.googleapis.com`, `BOARDCRAFT_S3_REGION=auto`, access key and secret from the HMAC key). Two things it does not take are avoided for every store: the multi-object delete (`POST ?delete`), replaced by one `DeleteObject` per key, which the cleanup's batches of 500 per hour make cheap enough; and the CRC checksum headers that newer AWS SDKs send by default, turned off with `requestChecksumCalculation` and `responseChecksumValidation` set to `WHEN_REQUIRED`.

*Alternative:* a native GCS backend with Google's client library and the service account of the runtime (no static keys). Not now: it adds a large dependency tree and a third backend. It can be added behind `FileStore` later without changing the specs.

### Settings

`BOARDCRAFT_S3_ENDPOINT`, `BOARDCRAFT_S3_REGION`, `BOARDCRAFT_S3_BUCKET`, `BOARDCRAFT_S3_ACCESS_KEY`, `BOARDCRAFT_S3_SECRET_KEY`, `BOARDCRAFT_S3_PATH_STYLE` (default `true`, which every self-hosted store understands; AWS also still accepts it). Endpoint, bucket and both keys are needed together; some but not all fails the start like an incomplete OIDC configuration.

`BOARDCRAFT_FILES_DIR` selects the folder backend. At start the server creates the folder if needed and writes and removes a probe file; failing that, it stops with an error naming the folder. Setting both the folder and S3 fails the start, so that nobody wonders where the files went. The compose files set `BOARDCRAFT_FILES_DIR: ${BOARDCRAFT_FILES_DIR-/var/lib/boardcraft/files}` (an empty value in `.env` turns the folder off, for S3) and mount `./files` there. The server image creates `/var/lib/boardcraft/files` owned by user 10001, so that a named or new bind volume is writable; the README tells how to fix the owner of an existing folder. `application-dev.yaml` sets `../files` for `./mvnw spring-boot:run`, and `.gitignore` ignores `files/`. The bucket must exist; the server does not create it, so it needs no rights beyond `GetObject`, `PutObject` and `DeleteObject` on its bucket. The session answer gains `images: boolean`.

### Records in PostgreSQL, bytes in the bucket

Migration `V8__board_images.sql`:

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

### Clipboard

A `paste` listener on the document (not a key handler, so that Ctrl+V, ⌘V and the browser's menu all work, and so that the browser grants access to the data without a permission prompt) takes `clipboardData.files` and the `items` of kind `file` with an `image/*` type. It ignores the event while a text is being edited, while focus is in an input outside the board, for viewers, and when images are off. Several files are placed side by side. The board has no clipboard of its own for elements yet, so there is nothing to choose between; when one comes, image data in the clipboard should win only if no elements were copied.

### Docking and the connected element

With `isAttachable` covering images, docking points, markers, attached ends and elbow routing work for images without changes beyond the type checks, because they work on bounds and sides. The connected copy (`blankCopy`, `besideSource` in `actions.ts`) gets one branch: from an image it makes a `newNote` of `NOTE_SIZE` in `store.noteColor`, placed with the same gap and the same "place already taken" search, and docked at its opposite side.

### Hover on markers

Markers are SVG circles in the overlay of `Canvas.tsx`. The pointer-move handler already finds the marker near the pointer (`markerUnder`) to start arrows; its result is kept in state as `hoveredMarker` while no gesture runs and the pointer type is not touch. The hovered circle gets `data-hovered`, radius `MARKER_RADIUS + 2` and the `fill-primary` class, the same look as the marker an end will dock to during a drag. Growth is a CSS transition on `r` that `prefers-reduced-motion` turns off, as the other motion on the board.

### Placing

`placeImages(store, files, at)` in `actions.ts` uploads each file, then creates the elements in one undo step: scaled to at most 640 on the longer side and at most 80 % of the visible board, centred at `at` (middle of the view for the button and paste, the drop point otherwise), several files side by side with the usual gap, then selected. While uploading the toolbar button shows that it is busy; a refusal shows the server's reason in the board's existing notice.

### Pictures inline the images

Before `pictureSvg` renders, `picture.ts` fetches every image an element refers to (deduplicated), turns it into a data URL and passes a map to `BoardPicture`, which hands it to `ElementView` as the `href`. A failed fetch leaves the placeholder. For the preview, images are drawn as they are; the preview limit of 512 KB can be exceeded by photos, in which case the preview is skipped as today (`previewOf` returns null).

### Cleanup in the hourly purge

`BoardImages.purge()` runs after `Boards.purge()` in `BoardPurge`. It selects up to 500 images that are older than a day and have no row in `board_elements` with `type = 'image' AND data->>'image' = id` on the same board (tombstones count, so undo keeps working for as long as tombstones live, 30 days), plus images whose board row no longer exists. It deletes the objects (one `DeleteObjects` call per batch), then the rows. An object that is already gone counts as deleted. When the store is unreachable it logs and tries again next hour.

### Development and tests

Development uses the folder backend by default (see Settings). `compose.yaml` also gets an `s3` service behind a profile `s3` running `adobe/s3mock` with an initial bucket `boardcraft`, and `.env.example` shows the matching settings for trying the S3 path.

Integration tests use the folder backend with a temporary folder by default, so every test has images available. The image tests run as an abstract class with two subclasses: one with the folder, one with `adobe/s3mock` started through Testcontainers (`GenericContainer`, port 9090). A separate test class runs without any storage setting for the "not available" case.

## Risks / Trade-offs

- [Image bytes pass through the server] → 10 MB limit, streaming instead of buffering on reads, long browser caching.
- [Database and bucket can disagree, e.g. a row whose object is gone after a restore from backup] → the element shows its placeholder; deleting the row is safe because a missing object counts as deleted.
- [Upload succeeds but the element is never created (tab closed)] → the cleanup removes images unreferenced for a day.
- [A board backup is no longer only the database] → the README says that `./files` or the bucket must be backed up together with the database.
- [Folder not writable for the non-root user, e.g. a bind mount created by root] → the start check stops with the folder's name, and the README gives the `chown 10001:10001` fix.
- [Large photos make the PNG export heavy] → the export is already limited to 8000 px per side; images are drawn at board size, not at their pixel size.
- [`adobe/s3mock` differs from real stores in corner cases] → the client uses only `PutObject`, `GetObject` and `DeleteObject`, which it implements fully. Before hosting on GCS, run the image tests once against a real bucket with HMAC keys (task 7.3).

## Migration Plan

The migration only adds a table and an index. An installation that takes the new `deploy/compose.yaml` through the update script gets the folder backend in `./files` and has images after the restart. One that keeps its own compose file behaves as before until it sets `BOARDCRAFT_FILES_DIR` or the `BOARDCRAFT_S3_*` variables. To move from the folder to S3 later, an administrator copies `./files` into the bucket keeping the paths (for example with `rclone copy`), sets the S3 variables and an empty `BOARDCRAFT_FILES_DIR`, and restarts. Rolling back the server version leaves the table unused; image elements are then refused by the older server's check, so a rollback should go with removing image elements or staying on the newer version.

## Open Questions

- Whether the upload limit should be a setting. 10 MB fixed for now; making it configurable later changes no spec beyond the number.
