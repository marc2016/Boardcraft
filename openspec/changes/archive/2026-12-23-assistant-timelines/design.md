# Design

## The same layout as the app

Browsers lay a timeline out only inside their own steps, so changes that come without a browser must already be laid out, as for tables (`TableCells`). `TimelineLayout` ports what decides sizes and places from `timelineLayout.ts`: the width from span and scale, the rows of milestone labels (estimated widths), the lanes used by phases in the range, and the band of notes, each note at its day and resting on those it would overlap. The axis units are not needed on the server. Three shared cases (an empty half year, milestones in two rows with two lanes and stacked notes and dates outside the range, quarters with a high lane) are written by the frontend test and checked by `LayoutCasesTests`.

## Choosing a scale

Without a scale the finest that shows the span is taken, so short plans get days and a half year gets weeks; the person can pick another in the app. A given scale must show the span (`MAX_SPAN` of the app), else the call fails naming the finest that does. On a change of range without a scale, the old scale stays while it fits.

## Notes

New notes have the server's note size, grown for their text (`NoteFit`). A note put on a timeline leaves its table cell, group and stack, and stands upright. Dates outside the range are refused rather than pinned to an end, so the model learns the range. Notes of a timeline lie above it: a note whose layer is below the timeline's is raised, as the app does.

## Today

The model has no clock. The request carries the server's day in UTC; near midnight it may be a day off from the person's, which is good enough for "next month".
