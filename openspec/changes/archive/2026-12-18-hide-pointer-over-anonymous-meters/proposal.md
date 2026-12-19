# Proposal

Issue: #326

## Why

On an anonymous mood meter the pointer was hidden only from the press on. Others could still watch it move over the meter to a spot and then vanish, which tells who answers what. Marc wants the pointer gone as soon as it is over an anonymous meter.

## What Changes

- The pointer of a person is hidden from the others as soon as it lies on an anonymous mood meter or within 16 board units around it, as in an anonymous area (#322), and shows again once it leaves.
- Receiving browsers also drop a pointer that lies there, also from an older app.

## Capabilities

### Modified Capabilities

- `mood-meters`: "Answering anonymously unseen" hides the pointer over the meter, not only while dragging.

## Impact

- Frontend: `onAnonymousMeter` in `mood.ts`, used by `BoardSync.pointerAt` and when a pointer arrives. No server change.
