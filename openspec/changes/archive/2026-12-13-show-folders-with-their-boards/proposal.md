# Proposal

Issue: #231

## Why

Since the overview loads its boards a page at a time (#26), the folders come from one request and the boards from another. When a search changes, the folder tiles showed at once while the boards were still loading, and for a moment the overview could even show the boards of the previous search. The unit test that clears a search caught this now and then: it saw the folders and found no boards yet, and failed in about one run of six.

## What Changes

- The overview shows its folder tiles only together with the boards of the current view and search, so that folders never stand above a list that is still loading.
- The boards of an earlier view or search are never shown, not even for the moment before the new ones start loading.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `boards`: paging after a change says that folders and boards show together.

## Impact

`frontend/src/boards/useBoardPages.ts` and `frontend/src/pages/boards/OverviewPage.tsx`. No API change.
