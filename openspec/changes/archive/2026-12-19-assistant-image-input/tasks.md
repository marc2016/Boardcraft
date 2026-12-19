# Tasks

## 1. Server

- [x] 1.1 A user message with media goes through Spring AI's `UserMessage` with `Media`; what each real provider makes of it is checked with #332
- [x] 1.2 The endpoint takes `images` (base64) in the JSON body, up to four; checks (count, 5 MB, format from the content), error `bad_image`
- [x] 1.3 `AssistantRuns`: pictures as media of the user message; the history marks earlier pictures as text
- [x] 1.4 Scaling of stored images; the tool `view_images` and the user message that carries the pictures into the next round; eight pictures per request
- [x] 1.5 Error `no_images` mapped per provider; instance setting "the model reads images" for an own server and its place in the availability answer
- [x] 1.6 Instructions and the summary's mark for viewable images

## 2. App

- [x] 2.1 Attach button, paste and drop, previews with remove, at most four
- [x] 2.2 Scaling and encoding in a canvas; message for a picture that cannot be read
- [x] 2.3 Sending as `images` in the body; the turn shows its pictures while the tab lives and "<n> pictures" afterwards
- [x] 2.4 Admin switch for an own server; privacy note; error texts; all eight languages; check in German on a phone-sized screen

## 3. Checks

- [x] 3.1 Backend tests: the scripted model receives the media; too many, too large, not an image; `view_images` for an image, an SVG, a foreign id; nothing is written to the store or the log
- [x] 3.2 Frontend tests: scaling, the limit of four, the body with `images`; e2e with a mocked stream on desktop and phone
- [x] 3.3 `openspec validate assistant-image-input --strict` and `scripts/check-openspec-issues.sh`
- [x] 3.4 Real runs with a photo of a flip chart per provider belong to #332
