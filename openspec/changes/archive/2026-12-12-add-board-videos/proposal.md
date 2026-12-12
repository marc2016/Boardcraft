# Proposal

Issue: #113

## Why

People want to show a video on a board, for example a short clip to discuss in a workshop or a tutorial next to the notes about it. Today they can only paste the link as text and everybody opens it somewhere else, each at a different moment. Images exist since #6; videos from YouTube and Vimeo are the next step and need no storage of our own.

## What Changes

- New element type `video`: a link to a YouTube or Vimeo video, shown on the board as a box with the video's preview picture, its title and a play button. Editors add one with a "Video" button in the toolbar (paste a link into a small dialog) or by pasting a YouTube or Vimeo link onto the board.
- Nothing is loaded from YouTube or Vimeo in the browser until somebody presses play. The preview picture and the title are fetched once by the server when the video is added and kept as a board image, so the board, its export and its preview tile show them without contacting the provider.
- Pressing play opens the provider's privacy-enhanced player (`youtube-nocookie.com`, Vimeo with `dnt=1`) inside the element. By default everybody plays the video for themselves; that is no change of the board.
- A setting of the element, "Play for everybody": then the video is a shared screening. Editors start, pause and jump with the element's own controls, the server keeps the playing state by its clock, and every browser on the board follows within about two seconds, also people who join late. Viewers watch without controlling.
- The server checks video elements: only YouTube and Vimeo, only a valid video id (and Vimeo's private hash), title at most 200 characters, preview picture an image of the same board.
- Administrators can switch videos off for their instance (for example for data-protection reasons). Default: on. Then the "Video" button is gone, links are not turned into videos, and existing video elements show their preview picture without playing.
- Own video uploads are **not** part of this change; they need large files, range requests and signed URLs (#93) and get their own issue.

## Capabilities

### New Capabilities

- `board-videos`: video elements from YouTube and Vimeo: adding them, what they show, playing alone or for everybody, the server's checks, pictures of the board and the instance setting.

### Modified Capabilities

- `board-images`: preview pictures of videos count as images that an element shows, for cleanup and when a board is copied.
- `whiteboard-collaboration`: the playing state of a video played for everybody reaches everybody on the board.
- `administration`: administrators switch videos on and off.

## Impact

- Backend: `ElementCheck` (type `video`), a `VideoController` that resolves a link through oEmbed and stores the preview with `BoardImages`, a pure `Playback` record and `video` / `elementVideo` messages in `BoardRooms`, `BoardImages` and `BoardCopies` queries that also look at video elements, `InstanceSettings` with `videos_enabled`, the session answer with `videos`. Outbound HTTPS from the server to `www.youtube.com`, `vimeo.com`, `i.ytimg.com` and `i.vimeocdn.com`; no migration (the playing state lives in the room's memory, the setting in the existing settings table).
- Frontend: `VideoElement` in the model, drawing in `ElementView` and `picture.ts`, a `VideoPlayers` overlay with the embedded players and `VideoControls`, the toolbar button and paste handling, the setting popover, the admin switch.
- No new npm or Maven dependency, and no script of the providers in the board: the players are steered through their `postMessage` interfaces.
