# Design

## Context

Images are uploaded as one request body that the server reads into memory (10 MB at most), checks, writes to the `FileStore` and streams back through the JVM on every view. Videos of up to some hundred MB cannot go that way: the body must not be held in memory, and the player needs range requests to start quickly and to jump. Issue #93 proposes signed addresses for images; Marc chose to build videos now with their own delivery instead of waiting for it (decision card, 13 Dec 2026).

Decisions taken with Marc on 13 Dec 2026:

| Question | Choice |
| --- | --- |
| Order with #93 | Now, with own streaming: S3 by signed redirect, folder store with range requests |
| Size | 200 MB per video, changeable by administrators |
| Formats and preview | MP4 and WebM, no conversion, still taken in the browser |
| Board files | Videos go into the exported file |

## Decisions

### A table of its own, the same store

`board_videos (id uuid primary key, board_id uuid not null, content_type text, size bigint, created_by uuid, created_at timestamptz)` with an index on `board_id`; like `board_images` it has no foreign key to `boards`, because the files of a deleted board are removed by the cleanup. A separate table keeps `board_images` and its 10 MB rules untouched; the code that copies and cleans images gets a twin in `BoardVideos`. Keys are `boards/<board>/videos/<id>`, next to `boards/<board>/images/<id>`, so a backup of `./files` (`deploy/backup.sh`) and of the bucket holds them without change.

### Upload: stream to a temporary file, check the first bytes

`POST /api/boards/{id}/video-files` takes the raw body like images. The controller copies at most `limit + 1` bytes of the request stream into a temporary file (`Files.createTempFile`, deleted in `finally`) and refuses with `413 video_too_large` past the limit. The format comes from the first bytes:

- MP4: bytes 4–7 are `ftyp`, and the major brand is not `qt  ` (QuickTime files are refused, browsers outside Safari do not play them).
- WebM: the file starts with the EBML magic `1A 45 DF A3` and the doc type `webm` appears in the first 64 bytes.

Everything else is `400 unsupported_video`. Whether the codec inside plays is left to the browser: the web app loads the file into a `<video>` before the upload and refuses one it cannot play, with its own message. `FileStore` gets `putFile(key, path, contentType)`: the folder store moves the temporary file into place, the S3 store sends it with `RequestBody.fromFile` (content length known, no buffering).

The answer is `{ id, contentType, size }`. The web app then uploads the still as an ordinary board image and places the element; a video uploaded but never placed is removed by the daily cleanup like an image.

### Delivery: redirect for S3, ranges for the folder

`GET /api/video-files/{id}` checks that the person is a member of the video's board (viewer or more, guests included, like images) and then:

- **S3:** `S3Presigner` signs a `GetObject` valid for one hour, built with the same credentials and the address `BOARDCRAFT_S3_PUBLIC_ENDPOINT` or, if it is empty, `BOARDCRAFT_S3_ENDPOINT`. The answer is `302` with `Cache-Control: private, no-store`. The `<video>` element follows the redirect and sends its range requests to the store. A signature is checked when a request starts, so a video that plays longer than an hour and is then sought fails; the player then asks `/api/video-files/{id}` again and goes on where it was.
- **Folder:** `FileStore.localFile(key)` gives the path; the controller answers with a `FileSystemResource`, and Spring MVC answers `Range` headers with `206` itself. `Cache-Control: private, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`.

No JVM thread copies video bytes in the S3 case; in the folder case Tomcat sends the file with `sendfile` where it can.

### The element

A video element with `provider: "file"` keeps the id of the `board_videos` row in `video`, `hash: null`, `start` 0 or more, `title` (the file name without extension, at most 200 characters), `image` (the still, an image of the board, or null) and `together`. `ElementCheck` accepts `file` as a provider with a UUID as `video`; `BoardRooms` refuses an element whose file is not a video of the same board, as it does for images. The box may have any proportions between 1:4 and 4:1; the web app keeps the proportions of the file when resizing (`aspect` from `w/h` of the element, as images do). The minimum size of 160 × 90 stays.

While the administrator's limit is 0 (uploads off) the server refuses uploads; videos on boards still play unless videos are switched off altogether. A `file` video element needs no further rule for that: without an upload there is no file of the board it could name.

### Playing

`VideoPlayers.tsx` gets a `NativePlayer` with the interface of `EmbeddedPlayer` (`state`, `play`, `pause`, `seek`, `setMuted`, `currentTime`, `dispose`) over an `HTMLVideoElement`, so the follower logic of "Play for everybody" and its controls stay as they are. Playing alone shows the browser's own controls (`controls`), playing for everybody hides them. `preload="metadata"`, `playsInline`. On an `error` after the first second of playing, the player reloads the source once at its current position (expired signature).

### Cleanup and copies

`BoardVideos.purge()` runs in the same scheduled job as images with the same rule: a file is removed when its board is gone, or a day after its upload when no element of its board, deleted ones included, and no kept history step or frame shows it (`data ->> 'provider' = 'file' AND data ->> 'video' = id`). Copies of boards and templates (`BoardCopies`) and pastes between boards (`POST /api/boards/{id}/video-files/copies`) copy the files with `FileStore.copy(from, to)`: server-side `CopyObject` for S3, `Files.copy` for the folder; nothing passes through memory.

### Board files

`BoardFiles.export` writes to an `OutputStream` (the controller answers with a `StreamingResponseBody`), images as before, videos under `videos/<id>` streamed from the store, listed in `board.json` under `videos`. The format version stays 1: an older server ignores `videos/` entries and the `videos` list, and its check refuses `file` videos, which are then left out as unknown would be (they fail `ElementCheck`; the import is lenient for element types only, so the export of a newer instance with own videos is refused by an older one with the usual message, which is acceptable).

The import is read from the request into a temporary file of at most 2 GB (`board_file_too_large` beyond), opened with `ZipFile`, and checked per entry: `board.json` ≤ 50 MB, images ≤ 10 MB, videos ≤ the instance's limit; the unpacked total ≤ 2 GB. Videos are copied from the ZIP to a temporary file and stored with `putFile`. If uploads are off or the file is missing, the new board gets a `board_videos` row of size 0 without a file, so that the element keeps its still and title and can still be moved; the server answers 404 for it, and the web app shows "This video cannot be played here" when somebody presses play.

### Frontend container

`client_max_body_size 0;` and `proxy_request_buffering off;` for `/api` in `nginx/default.conf.template`: the server checks sizes itself, and nginx does not write the upload to its own disk first. `proxy_read_timeout` stays; an upload of 200 MB does not wait for the server.

## Risks

- **Codecs:** an MP4 with HEVC plays in Safari but not in Firefox. The browser of the uploader checks only for itself; others see "This browser cannot play the video" in the element. Documented, not solved here.
- **Public S3 address:** a store reached by the server under an internal name (`http://minio:9000`) needs `BOARDCRAFT_S3_PUBLIC_ENDPOINT`; without it videos do not play from S3. The README says so.
- **Disk for temporary files:** uploads and imports use the temp folder of the server container; 2 GB imports need that much free space there.
