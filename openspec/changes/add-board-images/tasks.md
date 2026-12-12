# Tasks

## 1. Backend: object store and settings

- [ ] 1.1 Add `software.amazon.awssdk:s3` and `url-connection-client` (versions through the AWS BOM) to `backend/pom.xml`; verify `./mvnw -q compile` succeeds
- [ ] 1.2 Add `S3` (endpoint, region, bucket, accessKey, secretKey, pathStyle) and `filesDir` to `BoardcraftProperties`, check them in `BoardcraftSettings` (empty counts as missing, partial S3 configuration names the missing settings, folder and S3 together are refused, folder created and probed with a write); verify with cases in `EnvironmentConfigurationTests` for nothing set, S3 complete, S3 partial, folder, folder not writable, and both
- [ ] 1.3 Add the `FileStore` interface with `FolderFileStore` (temporary file and atomic move, missing files ignored on delete) and `S3FileStore`; make the integration tests use a temporary folder by default; verify with one shared contract test, run once against a temporary folder and once against `adobe/s3mock` started through Testcontainers, that writes, reads, reports a missing key and deletes
- [ ] 1.4 Report `images` in `SessionController.SessionView`; verify in session tests that it is `true` with either backend and `false` in a test class without any storage setting
- [ ] 1.5 Verify that the server starts while the S3 store is unreachable (settings pointing to a closed port) and that `/api/session` and the health endpoint answer

## 2. Backend: upload, delivery and records

- [ ] 2.1 Add migration `V7__board_images.sql` (table `board_images` without foreign key to `boards`, expression index on `board_elements ((data->>'image')) WHERE type = 'image'`); verify `DatabaseMigrationTests` passes
- [ ] 2.2 Add format detection from magic bytes with pixel size for PNG, JPEG, GIF and WebP; verify with unit tests on small sample files of each format, an SVG, a PDF and a text file
- [ ] 2.3 Add `BoardImages` with `upload(board, account, bytes)` (role `EDITOR`, 10 MB limit, format check, object then row, row not written when the store fails) and `POST /api/boards/{id}/images` answering `{ id, width, height, contentType }`; verify with `ImageTests` cases (run against both backends): success, viewer, not a member, too large, SVG, text sent as `image/png`, images not configured, store unreachable or folder not writable
- [ ] 2.4 Add `GET /api/images/{imageId}` streaming the object with stored content type, `nosniff`, sandbox CSP and immutable private caching; verify with `ImageTests` cases: member in each role, not a member, not signed in, board in the trash, unknown id
- [ ] 2.5 Accept type `image` in `ElementCheck` (x, y, w, h, image id, name ≤ 255) and check in `BoardRooms` that every referenced image belongs to the board; verify with `ElementCheckTests` and `WhiteboardTests` cases: image survives closing, image of another board, unknown image, name too long
- [ ] 2.6 Add `BoardImages.purge()` to `BoardPurge` (unreferenced for a day, board gone; tombstones count; objects then rows; missing object counts as deleted); verify with `ImageTests` using `MovableClock`: never placed and older than a day is removed, deleted element within tombstone time is kept, board deleted for good removes all its images, store unreachable leaves rows for the next run

## 3. Web app: the image element

- [ ] 3.1 Add `ImageElement` to `model.ts`, `isAttachable` next to `isBox`, and teach `geometry.ts`, `motion.ts`, `reading.ts`, `docking.ts`, `snapping.ts` and `actions.ts` (no colour, duplicate keeps the image id) about it; verify with cases in `geometry.test.ts`, `model.test.ts` and `reading.test.ts` ("Image “photo.png”")
- [ ] 3.2 Draw images in `ElementView` with placeholder and `onError` fallback; verify with a `BoardScreen.test.tsx` case that an image element renders an `<image>` with `/api/images/<id>` and that the placeholder remains when loading fails
- [ ] 3.3 Keep proportions when a single image is resized at a corner in `Canvas.tsx`, stretch at the sides; verify with a `BoardScreen.test.tsx` case for each
- [ ] 3.4 Let lines attach and dock to images in `Canvas.tsx` (markers, docked and loose ends, elbow routing); verify with `BoardScreen.test.tsx` cases: markers on hover, arrow from an image's right marker to a note's left marker, arrow to an image's top marker staying docked through move and resize, loose end in the middle, image deleted leaves a free end
- [ ] 3.5 Make the connected element from an image a sticky note in `actions.ts`; verify with `BoardScreen.test.tsx` cases for a click on an image's marker and a drag to the empty board, each undone in one step
- [ ] 3.6 Highlight the marker under the pointer on all elements (`data-hovered`, larger radius, accent fill, transition off with reduced motion, nothing on touch); verify with `BoardScreen.test.tsx` cases: hover one marker of a shape and only it is marked, leaving it restores it, the same on a note and an image, and a touch pointer marks nothing

## 4. Web app: placing images

- [ ] 4.1 Add `uploadBoardImage(boardId, file)` and `images` in `Session` to `lib/api.ts`, and the upload endpoint to the mock server in `src/test/server.ts`; verify with a case in `api.test.ts`
- [ ] 4.2 Add `placeImages` to `actions.ts` (size from width and height, at most 640 and 80 % of the view, side by side, one undo step, selected); verify with `store.test.ts`/`actions` cases for one large photo, two files at a drop point, and undo
- [ ] 4.3 Add the "Image" button to `Toolbar.tsx` (only for editors and when `images` is true, busy while uploading) with a hidden file input; verify with `BoardScreen.test.tsx` cases: button present, absent for viewers and without storage, chosen file appears selected, refusal shows the reason
- [ ] 4.4 Accept dropped image files on the canvas at the drop point; verify with a `BoardScreen.test.tsx` case dropping two files
- [ ] 4.5 Add the `paste` listener for image data and copied image files (ignored while editing text, in other inputs, for viewers and without images); verify with `BoardScreen.test.tsx` cases: a pasted PNG blob is placed and selected, two pasted files side by side, pasting while editing a note puts text in the note and places nothing, a clipboard without an image does nothing, a viewer's paste does nothing

## 5. Web app: pictures of the board

- [ ] 5.1 Inline images as data URLs in `picture.ts` before rendering `BoardPicture`, placeholder for failures; verify with a test that the SVG for export contains a `data:image/png` `href` and that a failed fetch leaves the placeholder

## 6. Operations and documentation

- [ ] 6.1 Set `BOARDCRAFT_FILES_DIR` (default `/var/lib/boardcraft/files`, empty turns it off) and mount `./files` in both compose files, create the folder for user 10001 in `backend/Dockerfile`, set `../files` in `application-dev.yaml` and ignore `files/` in `.gitignore`; verify `docker compose --profile app up --build` starts with images available and files appear in `./files`
- [ ] 6.2 Add the `s3` service (profile `s3`, `adobe/s3mock`, bucket `boardcraft`) to `compose.yaml` and the `BOARDCRAFT_S3_*` variables to both compose files and `.env.example`; verify `docker compose --profile s3 config` succeeds and `deploy/update.sh` lists the new settings when run against an old `.env`
- [ ] 6.3 Describe images and both kinds of storage in the README, with Google Cloud Storage (HMAC keys, `https://storage.googleapis.com`, region `auto`) as the documented example for S3 (what works today, folder by default, switching to S3 and copying `./files` over, single instance only for the folder, owner fix for the folder, backup of `./files` or the bucket together with the database); verify by reading the rendered section
- [ ] 6.4 Create the follow-up issue for SVG images with `status: open` and `area: board`, and verify it is listed in the open issues

## 7. Integration

- [ ] 7.1 Run the backend tests, `npm run typecheck`, `npm run lint`, `npm test` and `scripts/check-openspec-issues.sh`; verify all pass
- [ ] 7.2 Run the app with the folder backend and once with the `s3` profile; in Chrome, Firefox and Safari paste a screenshot, drop a file and choose one with the button, connect an image to a note through its docking points, export the board, and verify the images show in a second browser, in the PNG and on the overview tile

- [ ] 7.3 Run `S3ImageTests` once against a Google Cloud Storage bucket with HMAC keys (endpoint `https://storage.googleapis.com`, region `auto`) and verify upload, delivery and cleanup pass

## Workflow follow-up

- Archive the change with `openspec-archive-change` once implemented, and open the pull request with `Closes #6`.
