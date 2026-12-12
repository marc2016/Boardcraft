## 1. Server: links, element and setting

- [x] 1.1 `VideoLinks.parse` (pure) for every accepted YouTube and Vimeo link form, start times included, with unit tests for accepted and refused links
- [x] 1.2 `ElementCheck`: type `video` with provider, id and hash patterns, start 0–86 400 s, title ≤ 200, `image` of the same board or null, `together`; tests for each refusal
- [x] 1.3 `BoardImages` cleanup and `BoardCopies` treat `type IN ('image', 'video')` alike; tests for a kept preview picture and a copied template with a video
- [x] 1.4 `InstanceSettings.videosEnabled` (`videos_enabled`, default on), admin API to switch it, `videos` in the session answer; refuse new video elements while off
- [x] 1.5 `POST /api/boards/{id}/videos`: role check, oEmbed lookup with `HttpClient` (5 s, fixed hosts), thumbnail from `i.ytimg.com` / `i.vimeocdn.com` only, ≤ 2 MB, stored through `BoardImages`; tests with a fake oEmbed server for success, private video, unreachable provider and images off

## 2. Server: playing for everybody

- [x] 2.1 Pure `Playback` record (`play`, `pause`, `seek`, `position(now)`) with unit tests
- [x] 2.2 `video` message in `BoardRooms` under the room's lock: editors only, `invalid_video` for no live video or `together: false`, broadcast `elementVideo`, `elementVideos` in `init`, no `changed()`
- [x] 2.3 Drop the playback in `put` when `together` goes off or the video changes, and in `delete`; tests for undo, delete and late joining

## 3. Web app: element and pictures

- [x] 3.1 `VideoElement` in `model.ts` (16:9 at corners, smallest 160 × 90, attachable), `videoLinks.ts` with the same cases as the server
- [x] 3.2 Draw the element in `ElementView`: preview picture or placeholder, title strip, provider, play button, screen reader name
- [x] 3.3 `picture.ts`: preview picture, title and play symbol in export and preview tile
- [x] 3.4 "Video" button and dialog next to "Image"; paste of a single video link in `BoardScreen`; error texts for `not_a_video`, `video_unavailable`, `videos_off`

## 4. Web app: players

- [x] 4.1 `EmbeddedPlayer` that steers YouTube (`youtube-nocookie.com`) and Vimeo (`dnt=1`) players through their `postMessage` interfaces, only once played
- [x] 4.2 `VideoPlayers` overlay: iframe at the element's screen box below the frame, follows pan and zoom, `pointer-events: none` during board gestures, closes below 160 × 90, on delete, on close button and when videos are off
- [x] 4.3 Setting "Play for everybody" in the selection bar for a single video, as an undoable change
- [x] 4.4 `elementVideo` / `elementVideos` in the store and `BoardSync`, `sync.video(...)` dropped with a notice while disconnected
- [x] 4.5 Following: mount players for videos with a playback, correct drift above 1.5 s every 2 s, muted start with "Turn sound on" when sound is blocked
- [x] 4.6 `VideoControls`: play/pause and position bar for editors, volume and mute for everybody
- [x] 4.7 Admin page switch for videos

## 5. Tests and docs

- [x] 5.1 Unit tests for `videoLinks.ts`, drawing, picture and the store
- [x] 5.2 e2e with routed oEmbed and player hosts: add by dialog and by paste, nothing loaded from providers before play, play alone, play for everybody in two browsers (start, pause, seek, late join), viewer without controls, admin switch
- [x] 5.3 Mention videos and the admin switch in the README and the docs on data protection; note the outbound hosts the server needs
- [x] 5.4 File the follow-up issue for own video uploads (after #93)
