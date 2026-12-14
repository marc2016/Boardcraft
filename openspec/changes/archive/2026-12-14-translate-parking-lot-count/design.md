## Context

`countText` in `frontend/src/whiteboard/parking.ts` builds "P of N done" with a
template string. It is used by the lot on the board (`ParkingLots.tsx`).

## Decisions

- New text `board.parking.count(done, total)` in every language file; `countText`
  reads it with `currentMessages()`, like other texts outside React.
- Where the verb follows the number of people done, the form comes from
  `plural(...)` on that number: French "a terminé / ont terminé", Spanish "ha
  terminado / han terminado", Italian "ha finito / hanno finito".
- Languages whose wording does not change with the number use one form: German
  "P von N fertig", Dutch "P van N klaar", Polish "Gotowe: P z N" and Portuguese
  "Concluído: P de N" (the label form keeps the past participle out of agreement).

## Risks

- None beyond wording; the numbers and the layout of the lot stay the same.
