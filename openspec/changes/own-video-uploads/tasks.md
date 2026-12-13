## 1. Server: storing and delivering

- [ ] 1.1 Flyway `V25__board_videos.sql`: table `board_videos` and index on `board_id`
- [ ] 1.2 `FileStore`: `putFile`, `copy`, `link` (signed, S3 only) and `localFile` (folder only); `S3FileStore` with `S3Presigner` and `BOARDCRAFT_S3_PUBLIC_ENDPOINT`; tests for the folder store
- [ ] 1.3 `VideoFormat.recognise` (MP4 without QuickTime, WebM) with unit tests
- [ ] 1.4 `BoardVideos`: upload from a stream to a temporary file within the limit, open/deliver, `foreign`, copy, purge (scheduled with images)
- [ ] 1.5 `VideoFileController`: upload, delivery (redirect or ranges), copies for pasting; integration tests for roles, limit, format, range answer
- [ ] 1.6 `InstanceSettings.videoUploadLimit` (`video_upload_mb`, default 200), admin API with log entry, `videoUploadMb` in the session answer

## 2. Server: elements, copies and board files

- [ ] 2.1 `ElementCheck`: provider `file` with a UUID as `video`, any proportions 1:4 to 4:1; `BoardRooms` refuses files of other boards and new `file` videos while uploads are off
- [ ] 2.2 `BoardCopies` copies video files; test with a duplicated board
- [ ] 2.3 `BoardFiles`: streamed export with `videos/`, import from a temporary file up to 2 GB with per-entry limits; tests for export and import with a video and for a video above the limit

## 3. Web app

- [ ] 3.1 `model.ts`/`videos.ts`: provider `file`, aspect from the file, `uploadBoardVideo` with progress (XMLHttpRequest), still from a `<video>` via canvas, placing the element
- [ ] 3.2 `VideoDialog`: tabs or two parts "Link" and "File", progress bar, errors for format, size, uploads off
- [ ] 3.3 Drop of a video file on the board; paste between boards copies video files
- [ ] 3.4 `NativePlayer` with the interface of `EmbeddedPlayer`; `VideoPlayers` uses `<video>` for `file`, reload on expired address, message when the browser cannot play it, "file missing" placeholder
- [ ] 3.5 Admin page: largest video file
- [ ] 3.6 All new texts in the eight languages
- [ ] 3.7 Unit tests and an e2e test for uploading and playing with the mocked backend

## 4. Around

- [ ] 4.1 `frontend/nginx/default.conf.template`: `client_max_body_size 0` and `proxy_request_buffering off` for `/api`
- [ ] 4.2 README and `deploy/compose.yaml` comments: videos in the file store, `BOARDCRAFT_S3_PUBLIC_ENDPOINT`
- [ ] 4.3 Check the new screens in German
