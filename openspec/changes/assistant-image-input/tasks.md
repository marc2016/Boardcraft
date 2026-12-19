# Tasks

## 1. Server

- [ ] 1.1 Trial: a user message with media through each of the three modules against the local provider servers of `AssistantProviderTests`; note what each sends
- [ ] 1.2 The endpoint takes `multipart/form-data` with `ask` and up to four `image` parts; checks (count, 5 MB, format from the content), error `bad_image`
- [ ] 1.3 `AssistantRuns`: pictures as media of the user message; the history marks earlier pictures as text
- [ ] 1.4 Scaling of stored images; the tool `view_images` and the user message that carries the pictures into the next round; eight pictures per request
- [ ] 1.5 Error `no_images` mapped per provider; instance setting "the model reads images" for an own server and its place in the availability answer
- [ ] 1.6 Instructions and the summary's mark for viewable images

## 2. App

- [ ] 2.1 Attach button, paste and drop, previews with remove, at most four
- [ ] 2.2 Scaling and encoding in a canvas; message for a picture that cannot be read
- [ ] 2.3 Sending as multipart; the turn shows its pictures while the tab lives and "<n> pictures" afterwards
- [ ] 2.4 Admin switch for an own server; privacy note; error texts; all eight languages; check in German on a phone-sized screen

## 3. Checks

- [ ] 3.1 Backend tests: the scripted model receives the media; too many, too large, not an image; `view_images` for an image, an SVG, a foreign id; nothing is written to the store or the log
- [ ] 3.2 Frontend tests: scaling, the limit of four, the multipart body; e2e with a mocked stream on desktop and phone
- [ ] 3.3 `openspec validate assistant-image-input --strict` and `scripts/check-openspec-issues.sh`
- [ ] 3.4 Real runs with a photo of a flip chart per provider belong to #332
