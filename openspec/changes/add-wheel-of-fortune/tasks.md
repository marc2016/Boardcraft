# Tasks

## 1. Model and server

- [ ] 1.1 Add `WheelData`, the element type and `wheel.ts` (layout, slices, resting angle, entries from text); `npm run typecheck` passes
- [ ] 1.2 `ElementCheck.wheel`, `BoardFiles`, MCP and assistant types; `ElementCheckTests`
- [ ] 1.3 `wheel` message (spin, reset), keeping pick and taken-out entries on a put; socket tests

## 2. Board

- [ ] 2.1 Draw wheels in `WheelView.tsx`, turning while they spin, at rest in exported pictures
- [ ] 2.2 Tool "Wheel of fortune" with key `W`, placing a wheel
- [ ] 2.3 Spinning by a press on the button in the middle
- [ ] 2.4 Settings in the selection bar: entries, people, selected notes, each only once, spin, start over
- [ ] 2.5 Announcing the pick to screen readers
- [ ] 2.6 Texts in all eight languages

## 3. Checks

- [ ] 3.1 Unit, component and end-to-end tests
- [ ] 3.2 Screenshots in English and German for the pull request
