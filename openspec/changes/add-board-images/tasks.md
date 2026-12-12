# Tasks

## 1. Backend: object store and settings

- [ ] 1.1 Add `software.amazon.awssdk:s3` and `url-connection-client` (versions through the AWS BOM) to `backend/pom.xml`; verify `./mvnw -q compile` succeeds
- [ ] 1.2 Add `S3` (endpoint, region, bucket, accessKey, secretKey, pathStyle) to `BoardcraftProperties`, check it in `BoardcraftSettings` (empty counts as missing, partial configuration throws `InvalidSettingException` naming the missing settings); verify with cases in `EnvironmentConfigurationTests` for nothing set, complete, and partial
- [ ] 1.3 Add an `ImageStore` service (put, open as stream, delete many) built on the S3 client only when configured; start the `adobe/s3mock` image in `TestcontainersConfiguration` with bucket `boardcraft` and wire the settings; verify with a test that writes, reads and deletes an object
- [ ] 1.4 Report `images` in `SessionController.SessionView`; verify in `NoWebAppTests`/session tests that it is `true` with the store and `false` in a test class without the settings
- [ ] 1.5 Verify that the server starts while the store is unreachable (settings pointing to a closed port) and that `/api/session` and the health endpoint answer

## 2. Backend: upload, delivery and records

- [ ] 2.1 Add migration `V7__board_images.sql` (table `board_images` without foreign key to `boards`, expression index on `board_elements ((data->>'image')) WHERE type = 'image'`); verify `DatabaseMigrationTests` passes
- [ ] 2.2 Add format detection from magic bytes with pixel size for PNG, JPEG, GIF and WebP; verify with unit tests on small sample files of each format, an SVG, a PDF and a text file
- [ ] 2.3 Add `BoardImages` with `upload(board, account, bytes)` (role `EDITOR`, 10 MB limit, format check, object then row, row not written when the store fails) and `POST /api/boards/{id}/images` answering `{ id, width, height, contentType }`; verify with `ImageTests` cases: success, viewer, not a member, too large, SVG, text sent as `image/png`, images not configured, store unreachable
- [ ] 2.4 Add `GET /api/images/{imageId}` streaming the object with stored content type, `nosniff`, sandbox CSP and immutable private caching; verify with `ImageTests` cases: member in each role, not a member, not signed in, board in the trash, unknown id
- [ ] 2.5 Accept type `image` in `ElementCheck` (x, y, w, h, image id, name ≤ 255) and check in `BoardRooms` that every referenced image belongs to the board; verify with `ElementCheckTests` and `WhiteboardTests` cases: image survives closing, image of another board, unknown image, name too long
- [ ] 2.6 Add `BoardImages.purge()` to `BoardPurge` (unreferenced for a day, board gone; tombstones count; objects then rows; missing object counts as deleted); verify with `ImageTests` using `MovableClock`: never placed and older than a day is removed, deleted element within tombstone time is kept, board deleted for good removes all its images, store unreachable leaves rows for the next run

## 3. Web app: the image element

- [ ] 3.1 Add `ImageElement` to `model.ts`, `isAttachable` next to `isBox`, and teach `geometry.ts`, `motion.ts`, `reading.ts`, `docking.ts`, `snapping.ts` and `actions.ts` (no colour, duplicate keeps the image id) about it; verify with cases in `geometry.test.ts`, `model.test.ts` and `reading.test.ts` ("Image “photo.png”")
- [ ] 3.2 Draw images in `ElementView` with placeholder and `onError` fallback; verify with a `BoardScreen.test.tsx` case that an image element renders an `<image>` with `/api/images/<id>` and that the placeholder remains when loading fails
- [ ] 3.3 Keep proportions when a single image is resized at a corner in `Canvas.tsx`, stretch at the sides; verify with a `BoardScreen.test.tsx` case for each
- [ ] 3.4 Let lines attach and dock to images in `Canvas.tsx`; verify with a `BoardScreen.test.tsx` case drawing an arrow to an image's docking point and moving the image

## 4. Web app: placing images

- [ ] 4.1 Add `uploadBoardImage(boardId, file)` and `images` in `Session` to `lib/api.ts`, and the upload endpoint to the mock server in `src/test/server.ts`; verify with a case in `api.test.ts`
- [ ] 4.2 Add `placeImages` to `actions.ts` (size from width and height, at most 640 and 80 % of the view, side by side, one undo step, selected); verify with `store.test.ts`/`actions` cases for one large photo, two files at a drop point, and undo
- [ ] 4.3 Add the "Image" button to `Toolbar.tsx` (only for editors and when `images` is true, busy while uploading) with a hidden file input; verify with `BoardScreen.test.tsx` cases: button present, absent for viewers and without storage, chosen file appears selected, refusal shows the reason
- [ ] 4.4 Accept dropped files and pasted images on the canvas (paste only while no text is edited); verify with `BoardScreen.test.tsx` cases for drop and paste

## 5. Web app: pictures of the board

- [ ] 5.1 Inline images as data URLs in `picture.ts` before rendering `BoardPicture`, placeholder for failures; verify with a test that the SVG for export contains a `data:image/png` `href` and that a failed fetch leaves the placeholder

## 6. Operations and documentation

- [ ] 6.1 Add the `s3` service (profile `images`, `adobe/s3mock`, bucket `boardcraft`) to `compose.yaml` and the `BOARDCRAFT_S3_*` variables to both compose files and `.env.example`; verify `docker compose --profile images config` succeeds and `deploy/update.sh` lists the new settings when run against an old `.env`
- [ ] 6.2 Describe images and the S3 settings in the README (what works today, configuration, backup of the bucket together with the database); verify with `npm run format:check` in `frontend/` if it covers the README, otherwise by reading the rendered section
- [ ] 6.3 Create the follow-up issue for SVG images with `status: open` and `area: board`, and verify it is listed in the open issues

## 7. Integration

- [ ] 7.1 Run the backend tests, `npm run typecheck`, `npm run lint`, `npm test` and `scripts/check-openspec-issues.sh`; verify all pass
- [ ] 7.2 Run the app with the `images` profile, put an image on a board in two browsers, export the board, and verify the image shows in both browsers, in the PNG and on the overview tile

## Workflow follow-up

- Archive the change with `openspec-archive-change` once implemented, and open the pull request with `Closes #6`.
