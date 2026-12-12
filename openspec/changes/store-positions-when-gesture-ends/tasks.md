## 1. Server

- [ ] 1.1 `BoardElements.put`: store all elements with one `unnest` upsert, keep the last element per id, map `RETURNING id, version` back in the incoming order
- [ ] 1.2 `BoardRooms.copyReactions`: look up which sources are notes with one query
- [ ] 1.3 `BoardRooms`: handle `move` (editor only, `ElementCheck`, foreign-image check, only ids in `room.live`, `MAX_BATCH`), pass it on to the others with `by`, store nothing
- [ ] 1.4 `WhiteboardTests`: a `move` reaches the other connection and is not stored (reload shows the stored state); a viewer's `move` is passed on to nobody; `move` of an unknown element is dropped; a `put` with many elements, with a deleted one with and without `restore`, and with a duplicate id returns the right versions

## 2. Browser: sending

- [ ] 2.1 `ChangeListener.changed` gets `created`; `BoardStore.set`/`remove` set it for elements created in the step, and deletions inside a step are reported for an immediate flush
- [ ] 2.2 `BoardSync`: while a step is open, the 50 ms tick sends `move` with the dirty elements and keeps them dirty; a stored flush at most every two seconds during a step; creations and deletions flushed at once; `committed()` flushes as today
- [ ] 2.3 `sync.test.ts`: a drag sends only `move` until commit and then one `put`; a long step sends a `put` every two seconds; a new element is put at once; cancel sends a `put` back to the stored state; no step → `put` as before

## 3. Browser: receiving

- [ ] 3.1 `BoardStore.applyMove`: show the element with its version kept, as a remote change; ignore own step and own pending elements; remember the stored state per person
- [ ] 3.2 `applyRemote` forgets the remembered state; `personLeft` puts remembered elements back; `reset` clears it
- [ ] 3.3 `BoardSync.receive` handles `move`
- [ ] 3.4 `store.test.ts`/`sync.test.ts`: a move is shown and then replaced by the stored change; a move does not disturb one's own drag; the elements go back when the mover leaves

## 4. End to end

- [ ] 4.1 `e2e/boardServer.ts` passes `move` on like the real server
- [ ] 4.2 `collaboration.spec.ts`: the other page sees a note move during the drag and the mocked server stored only the end position
- [ ] 4.3 Run frontend unit tests, lint, type check, e2e, and backend `mvnw verify`
- [ ] 4.4 Check with two browsers on the real app that a drag is live for the other and stored once at the end

## Workflow follow-up

- Archive the change and open the pull request with `Closes #89`
