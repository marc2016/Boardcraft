# Show the timer mode choice

Issue: #170

## Why

In a timer's settings the Countdown/Stopwatch choice renders as two empty, zero-size radio buttons: only the labels can be clicked and nothing shows which mode is chosen.

## What Changes

- The two modes become segmented buttons that carry their names and show the chosen one filled.

## Capabilities

### New Capabilities

### Modified Capabilities

- `timer-elements`: the mode choice in the settings is visible and shows which mode is chosen.

## Impact

`TimerSettings.tsx` and its tests only.
