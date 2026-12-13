# Keep a space typed at the end of a topic

Issue: #240

## Why

While a topic of a mind map is typed, a space at the end of its text does not show. The field breaks to a new line instead, and only when the next letter is typed does the extra line go away and the space appear. A topic is exactly as wide as its text without the spaces at its end, so in Safari and Chrome the field has no room for the space and moves the caret to a new line.

## What Changes

- The field over a topic being typed is wider by the spaces at the end of its lines, on both sides, so that its text stays centred where the topic shows it and a space just typed stays on its line.
- The topic itself keeps its size: spaces at the end still do not make it wider.

## Capabilities

### New Capabilities

### Modified Capabilities

- `mind-maps`: typing a space at the end of a topic keeps the caret on its line.

## Impact

- `frontend/src/whiteboard/TextEditor.tsx`: the width of the field over a topic.
- `frontend/e2e/mindmap.spec.ts`: a test in Chromium, Firefox and WebKit.
