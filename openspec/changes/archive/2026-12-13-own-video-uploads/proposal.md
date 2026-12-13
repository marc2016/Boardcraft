# Proposal

Issue: #120

## Why

Videos on a board (#113) come from YouTube and Vimeo only. Some teams cannot or do not want to use those providers, and they need to put their own short clips on a board: a screen recording, a product demo, a clip from a workshop. The video element, its preview picture and "Play for everybody" exist already; what is missing is a way to keep the file on the instance and to deliver it so that people can jump around in it without every byte going through the server.

## What Changes

- The "Video" dialog gets a second way in: **upload a file** next to pasting a link. MP4 and WebM files are accepted, nothing is converted. The browser checks that it can play the file, takes a still from it as the preview picture and uploads both, with a progress bar. Dropping a video file onto the board does the same.
- New table `board_videos` (Flyway `V25`) for the uploaded files: board, format, size, who and when. The files go into the existing file store (folder or S3) under `boards/<board>/videos/<id>`. The upload is streamed to a temporary file and checked by its first bytes, never held in memory.
- A video element with provider `file` names the uploaded file in `video` and keeps its own proportions instead of 16:9. Everything else of the element stays: preview picture, title (the file name), play button, playing alone, "Play for everybody", undo, copies.
- **Delivery with seeking:** `GET /api/video-files/{id}` checks membership like an image. With the folder store the server answers range requests itself. With an S3 store it answers with a redirect to a signed address of the store that is valid for one hour, so that the video streams straight from the store. An optional `BOARDCRAFT_S3_PUBLIC_ENDPOINT` names the store's address as browsers reach it, when it differs from the server's.
- **Limits:** at most 200 MB per video by default. Administrators change the limit in the settings; 0 switches own uploads off while links to YouTube and Vimeo keep working. The existing switch for videos switches both off.
- Uploaded videos follow the rules of images: removed a day after nobody shows them any more (history included), copied with a board, a template and when pasted onto another board.
- **Board files** (#63): the export holds the uploaded videos under `videos/` and is written as a stream. The import is streamed to a temporary file and accepts files up to 2 GB when they hold videos; each video is checked against the instance's limit.
- The frontend container forwards large uploads to the server, which checks the size itself.
- Every new text in all eight languages.

Not part of this change: converting other formats (MOV, AVI), server-made preview pictures, quotas per board or person, and signed addresses for images (#93).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-videos`: uploading own MP4 and WebM files, playing them with the browser's own player, alone or for everybody, and the server's checks for them.
- `board-images`: the file store also keeps videos; their cleanup and copies follow the rules of images.
- `board-files`: exported files hold uploaded videos; large files are imported from a stream.
- `administration`: the largest video file, and switching own uploads off.

## Impact

- Server: `FileStore` (file upload, copy, signed link, local file), `S3FileStore` with `S3Presigner`, new `BoardVideos` service and `VideoFileController`, `ElementCheck`, `BoardRooms`, `BoardCopies`, `BoardFiles`, `InstanceSettings`, `AdminController`, `SessionController`, Flyway `V25__board_videos.sql`, settings `BOARDCRAFT_S3_PUBLIC_ENDPOINT`.
- Web app: `VideoDialog`, `videos.ts`, `VideoPlayers.tsx` with a player for `<video>`, `model.ts`, clipboard, drop, admin page, eight message files.
- Frontend container: `client_max_body_size` for the API.
- Docs: README on storage of videos and the public S3 address.
