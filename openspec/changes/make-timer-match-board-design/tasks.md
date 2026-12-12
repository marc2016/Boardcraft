# Tasks

## 1. Reading and layout

- [ ] 1.1 Add `progress` to `TimerReading` for started countdowns and an accent colour helper; unit test in `TimerElements.test.tsx` (half time left gives 0.5, stopwatch and set give null)
- [ ] 1.2 Extend `timerLayout` with header icon, chip and progress bar positions and fixed gaps; checked by the unit tests and the screenshot in 4.2

## 2. Timer element

- [ ] 2.1 Draw the card in `TimerView.tsx`: shadow rect, no stroke, radius 12, header icon, status chip, progress bar, red ring at the end; verified by unit tests for slots `timer-progress` and `timer-status`
- [ ] 2.2 Restyle the buttons in `TimerControls.tsx` as ghost buttons with a filled primary start/resume; existing e2e `timers.spec.ts` stays green
- [ ] 2.3 Adjust the `timer-ended` animation in `index.css` to the ring; reduced motion stays still

## 3. Board timer island

- [ ] 3.1 Use `TIMER_END_COLOR` for the ended time in `TimerIsland.tsx`; unit or e2e check that it is no longer `bg-primary`

## 4. Verification

- [ ] 4.1 `npm run lint`, `npm run typecheck` (or `tsc -b`), `npm test` and `npx playwright test e2e/timers.spec.ts` pass
- [ ] 4.2 Screenshot of note, running, paused, set and ended timer in the real app, compared with the one in issue #121
