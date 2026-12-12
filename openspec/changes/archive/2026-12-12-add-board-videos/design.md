# Design

## Context

Images (#6, change `add-board-images`) gave the board an image element whose data refers to an uploaded file (`data.image`), a file store (`BoardImages` with S3 or folder), a cleanup that keeps files an element refers to, and `BoardCopies`, which copies those files when a board is copied. Both queries look only at `type = 'image'` and `data ->> 'image'`.

Timer elements (#71, change `add-timer-elements`) showed how to keep a running state outside the element data: settings are ordinary element data (undo, copies, templates), the running state is kept by the server per element, changed by a message that is no element change (`timer` with `element`), sent to everybody as `elementTimer` and in `init`, and drawn by an HTML overlay (`TimerControls`) that moves and zooms with the element. `Stopwatch` is a pure record with `start`, `pause`, `resume` and `elapsed`, counted by the server clock; the browser has `serverClock.ts`.

The app sends no Content-Security-Policy for its pages (nginx `default.conf.template` sets none), so embedding `youtube-nocookie.com` and `player.vimeo.com` needs no header change. Instance settings are rows in the settings table read by `InstanceSettings` (`registration_open`); the session answer already carries flags such as `images`.

## Goals / Non-Goals

**Goals:**

- Videos from YouTube and Vimeo as elements, with nothing loaded from the providers in a browser before somebody plays.
- Shared playback that feels like the timers: server clock, no undo step, late joiners catch up.
- Reuse image storage for preview pictures, so export, preview tiles and copies work without new code paths.

**Non-Goals:**

- Own video uploads (MP4/WebM), which need range requests and signed URLs (#93); a separate issue.
- Other providers (Loom, Twitch, PeerTube), playlists, live streams, subtitles chosen by Boardcraft.
- Keeping shared playback across a server restart or after everybody left.
- Fullscreen in a shared screening (the provider's fullscreen works when playing alone).

## Decisions

### 1. Element data

```json
{ "x": 0, "y": 0, "w": 480, "h": 270, "provider": "youtube", "video": "dQw4w9WgXcQ",
  "hash": null, "start": 43, "title": "…", "image": "<uuid>" | null, "together": false }
```

- `provider`: `youtube` or `vimeo`. `video`: YouTube `^[A-Za-z0-9_-]{11}$`, Vimeo `^[0-9]{1,12}$`. `hash`: Vimeo's unlisted hash `^[0-9a-f]{6,20}$` or null; always null for YouTube. Player URLs are built only from these checked parts, never from the pasted link.
- `start`: seconds, 0 to 86 400. `title`: up to 200 characters, may be empty.
- `image`: the preview picture, an image of the same board, or null for the placeholder. Using the same key as image elements lets the cleanup and copy queries change from `type = 'image'` to `type IN ('image', 'video')` and nothing else.
- `together`: "Play for everybody", an ordinary undoable setting.

The box keeps 16:9 when a corner is dragged (like an image at a corner); a side stretches it and the picture is cut to fill (`slice`). Smallest box 160 × 90.

### 2. Resolving a link on the server

`POST /api/boards/{id}/videos` with `{ "url": "…" }`, editors and owner only, answers `{ provider, video, hash, start, title, image, width, height }` or an error (`not_a_video`, `video_unavailable`, `videos_off`). Steps:

1. Parse the link in the server (pure `VideoLinks.parse`, unit-tested with every accepted form): hosts `youtube.com`, `www.`/`m.`/`music.youtube.com`, `youtu.be`, `youtube-nocookie.com`, paths `watch?v=`, `shorts/`, `embed/`, `live/`; `vimeo.com/<id>`, `vimeo.com/<id>/<hash>`, `player.vimeo.com/video/<id>?h=<hash>`; start from `t=`/`start=` (`90`, `1m30s`) or Vimeo `#t=`. The browser has the same parser (`videoLinks.ts`) only to decide whether a paste is a video link; the server's result is what counts.
2. oEmbed: `https://www.youtube.com/oembed?url=…&format=json`, `https://vimeo.com/api/oembed.json?url=…`, built from the parsed id, with Java's `HttpClient`, 5 s timeout, no redirects to other hosts. 401/403/404 → `video_unavailable`. Network error or 5xx → go on without title and picture.
3. Picture: fetch `thumbnail_url` only if its host is `i.ytimg.com` or `i.vimeocdn.com` (no server-side request to arbitrary hosts), at most 2 MB, and store it through `BoardImages` as an uploaded image of the board (format checked by content as for uploads). The picture is the one oEmbed names (for YouTube `hqdefault.jpg`, 480 × 360); the board shows it cut to fill the box. Without image storage the answer has `image: null`. The endpoints and picture hosts are settings with these defaults (`boardcraft.videos.*`), so that tests can point them at a local fake.

The browser then places the element with the answer, as an ordinary `put`. A picture that is never placed is removed by the existing cleanup after a day.

_Alternative:_ let the browser load the thumbnail from `i.ytimg.com`. Rejected: it contacts Google for every member on every opening, taints the export canvas and fails when the provider is blocked.

### 3. Playing alone

`VideoPlayers` is an HTML overlay beside `TimerControls` that holds the players of the videos this browser plays. Pressing play adds the element id to a local set and mounts an `<iframe>` positioned at the element's screen box minus a 28 px frame at the top, sized in screen pixels (not scaled with CSS, which blurs the player), moving and zooming with the view:

- YouTube: `https://www.youtube-nocookie.com/embed/<id>?autoplay=1&start=<s>&rel=0&playsinline=1&enablejsapi=1&origin=<app origin>`.
- Vimeo: `https://player.vimeo.com/video/<id>?h=<hash>&autoplay=1&dnt=1#t=<s>s`.
- `allow="autoplay; encrypted-media; picture-in-picture; fullscreen"`, `referrerpolicy="strict-origin-when-cross-origin"`.

The SVG element under it still draws the frame (title, provider, close button), which selects and drags the element like any other; the iframe takes the pointer only inside the video, so the player's own controls work. During a drag of the board the iframes get `pointer-events: none` so a fast pointer does not fall into one. Below 160 × 90 screen pixels, when the element is deleted or when videos are switched off the player is removed (which stops it). Playing alone is local React state only; nothing is sent.

### 4. Playing for everybody

**State:** a pure record `Playback(UUID run, State state, Duration position, Instant since)` where `position(now)` is `position` while paused and `position + (now − since)` while playing, with `play(now)`, `pause(now)` and `seek(now, to)`. It mirrors `Stopwatch`; the room keeps a `Map<UUID, Playback>` in memory. No table: the decision (spec "Board left alone") is that shared playback ends when the room closes, which avoids a migration and avoids videos that "play" for hours on an empty board.

**Messages,** editors and owner only, `forbidden` before anything else:

```json
{ "type": "video", "element": "<id>", "action": "play" | "pause" | "seek",
  "at": 150000, "seq": 4 }
```

`at` is the position in ms the sender saw (play, pause) or wants (seek); the server takes it as given, since only browsers know where the player really is, clamped to 0 – 24 h. An `element` that is no live video of this board, or whose `together` is false, is `invalid_video`. To everybody (and in `init` as `elementVideos`):

```json
{ "type": "elementVideo", "element": "<id>", "by": "<connection>", "seq": 4, "now": 1765536000000,
  "playback": null | { "state": "playing" | "paused", "positionMs": 150000, "since": 1765535990000 } }
```

Commands are not undo steps, do not call `changed()` and are not in the outbox of `BoardSync`: one made while disconnected is dropped with a notice, as for timers. In `put`, an incoming video whose stored version had `together: true` and now has `false`, or another `provider`/`video`, drops its playback and sends `playback: null`; `delete` drops it silently. Duplicates and templates copy element data only, so copies never play.

**Following:** every browser that has the board open mounts the player of a video with a playback, with the provider's controls off where the provider allows it (YouTube `controls=0`; Vimeo honours `controls=0` only for some uploader plans, otherwise its controls stay visible and local changes are corrected at once). It talks to the player through the messages both players understand (`postMessage`: YouTube's `listening`/`command`/`infoDelivery`, Vimeo's `method`/`event`), in `EmbeddedPlayer`, without loading any script of the providers into the board. Every second and on each message it compares the player's time with `positionMs + (serverNow − since)` and seeks when they differ by more than 1.5 s; pause and play are applied at once. If starting with sound is blocked (`play()` rejected or YouTube stays unstarted), it mutes, starts and shows "Turn sound on". Past the video's end the player shows its end; no server state is needed for that.

**Controls:** `VideoControls`, like `TimerControls`, a row in the frame of each video played for everybody: play/pause, position bar with the time, and for everybody a local volume and mute. Editors get the active controls; viewers get only volume. Dragging the position bar sends one `seek` when let go.

### 5. Pictures of the board

`picture.ts` draws a video like an image (its `image`, or the placeholder: a dark grey box with the provider's name), then the title strip and a round play symbol. Since the picture is a board image served by Boardcraft, the export canvas is not tainted.

### 6. Instance setting

`InstanceSettings.videosEnabled()` reads `videos_enabled` (missing row = on) from the existing settings table, so no migration. The admin page gets a switch next to "Registration open". The session answer gets `videos: boolean`; the room refuses a `video` that is not on the board yet while it is off (`videos_off`), `POST …/videos` answers `videos_off`, and `video` commands are refused. The web app hides the button, ignores pasted links and draws videos without a play button.

### 7. Toolbar and paste

A "Video" button sits next to "Image", with a neutral film icon from the icon set (no brand logo) and, like "Image", no key. It opens a small dialog with one text field, which resolves the link and places the element in the middle of the view, then selects it. The existing paste handler in `BoardScreen` checks, when the clipboard has no image, whether its text is a single video link (`videoLinks.ts`) and then does the same.

## Risks / Trade-offs

- [Providers change embed parameters or block `controls=0`] → shared playback still works with the provider's controls shown; local deviations are corrected by the 2 s check.
- [Autoplay policies differ between browsers] → muted start plus "Turn sound on" works everywhere; tested in Chromium and WebKit e2e with a fake player.
- [A member's network blocks YouTube] → their player stays empty with the preview picture and a note "Video could not be loaded"; the others are not affected.
- [Server-side requests to providers] → only fixed hosts and paths built from checked ids, short timeout, size limit; no request to a host taken from user input.
- [Data protection] → nothing is loaded from the provider before play; the admin switch turns videos off for instances that must not embed them at all.
- [Iframes above the SVG catch pointer events] → frame strip for dragging, `pointer-events: none` during board gestures, minimum size.
- [e2e tests cannot reach YouTube] → tests route the player host to a local fake page that speaks the same messages; the server tests use a fake oEmbed server.

## Migration Plan

No migration. Rolling back leaves `video` elements that the old server refuses to change and the old web app does not draw; before rolling back, delete them (`DELETE FROM board_elements WHERE type = 'video'`) or switch videos off first. Browsers opened before the update ignore `elementVideo` messages until they reload.

## Open Questions

- Should "Play for everybody" also follow the presenter's view (spotlight) automatically? Left out; can come with a presenter mode.
