# Translate the done count of the parking lot

Issue: #249

## Why

A parking lot shows how many people are done as a fixed English text, "0 of 1 done",
also when the app speaks German or another language. Every text a person sees is
meant to come from the translated messages.

## What Changes

- The count of a lot comes from the messages in all eight languages, with the right
  plural form where the number decides the wording.

## Capabilities

### Modified Capabilities

- `cursor-parking`: a new requirement that the count is in the person's language.

## Impact

- `frontend/src/whiteboard/parking.ts`: `countText` takes its words from the messages.
- `frontend/src/i18n/*.ts`: a new text `board.parking.count` in every language.
- Tests: the existing English checks stay; a unit test checks the German count.
