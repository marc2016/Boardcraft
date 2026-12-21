# Tasks

## 1. Model and server

- [x] 1.1 Add `WheelData`, the element type and `wheel.ts` (layout, slices, resting angle, entries from text); `npm run typecheck` passes
- [x] 1.2 `ElementCheck.wheel`, `BoardFiles`, MCP and assistant types; `ElementCheckTests`
- [x] 1.3 `wheel` message (spin, reset), keeping pick and taken-out entries on a put; socket tests

## 2. Board

- [x] 2.1 Draw wheels in `WheelView.tsx`, turning while they spin, at rest in exported pictures
- [x] 2.2 Tool "Wheel of fortune" with key `W`, placing a wheel
- [x] 2.3 Spinning by a press on the button in the middle
- [x] 2.4 Settings in the selection bar: entries, people, selected notes, each only once, spin, start over
- [x] 2.5 Announcing the pick to screen readers
- [x] 2.6 Texts in all eight languages

## 3. Checks

- [x] 3.1 Unit, component and end-to-end tests
- [x] 3.2 Screenshots in English and German for the pull request
