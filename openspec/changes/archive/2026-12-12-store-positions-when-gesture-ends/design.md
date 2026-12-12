# Design

## Context

See proposal.md, Why. Today:

- The store groups changes into steps (`begin` … `commit`/`cancel`). A drag, a resize, a drawing and typing into a note are each one step; `commit()` and `cancel()` call `listener.committed()`.
- `BoardSync.changed()` marks an element dirty and starts a 50 ms timer; `flush()` turns everything dirty into numbered `put`/`delete` messages in the outbox. Each `put` is echoed with a new version; until the echo, the element counts as "mine" and others' versions of it are ignored.
- `BoardRooms.put` checks the elements, takes the room's lock, calls `BoardElements.put` (one `INSERT … ON CONFLICT … RETURNING version` per element), copies reactions of duplicated notes (one `typeOf` per note) and sends the stored elements to everybody, still under the lock.
- Pointers (`cursor`) are only passed on: no lock, no database, `sendToOthers`.

## Goals / Non-Goals

**Goals:** no database write and no board lock per 50 ms tick of a gesture; one SQL statement per `put`; the same final state for everybody as today.

**Non-Goals:** changing the version or conflict rules; batching `delete` (already one statement); throttling on the server; changing how others' changes glide (motion stays as it is, it just gets its input from `move` too).

## Decisions

### 1. A new message `move`, passed on like a pointer

Browser → server: `{ type: "move", elements: [{ id, type, z, data }] }`, no `seq`, at most `MAX_BATCH` elements and the usual message length.
Server → others: `{ type: "move", by: <connection id>, elements: [...] }`.

The server requires the editor role (a viewer's `move` is dropped without a refusal, so that a role change mid-drag does not force a reconnect), checks every element with `ElementCheck.check` (no database), drops elements whose id is not in `room.live`, and sends the rest with `sendToOthers`. It stores nothing. `room.live` is read under the room's lock for the set lookup only; that lock is now held briefly, because `put` is rare. A `move` that contains an image element is checked for foreign images like a `put` (one indexed query; images are rarely dragged in numbers). *Alternative:* skip the image check for `move`. Rejected: others would briefly load an image of another board.

Not echoed to the sender and not in the outbox: a lost `move` is fine, the stored `put` follows. *Alternative:* reuse `put` with a flag `transient`. Rejected: old browsers would treat it as stored and the outbox logic would have to tell the two apart anyway.

### 2. When the browser sends what

`BoardSync` keeps one `dirty` map as now. The 50 ms timer now does:

- If no step is open (`store.stepOpen` false), `flush()` as today.
- If a step is open: send a `move` with the current state of the dirty elements that still exist, and **keep them dirty**. If the last stored flush during this step is two seconds or more ago (`CHECKPOINT_EVERY = 2000`), `flush()` instead.

`committed()` flushes as today, so the end of every step (including `cancel`, which puts the elements back and marks them dirty) produces the stored `put`. Elements stay "mine" while dirty, so others' stored versions still do not disturb the gesture, as today.

Deletions inside a step (an element removed while the step is open) are flushed at once like creations, because a `move` cannot carry a deletion.

### 3. New elements are flushed at once

`ChangeListener.changed` gets a third argument `created` that the store sets when the element did not exist before the step (`step.get(id) === null`) and this is its first change in the step. `BoardSync` then flushes at once (stored `put`), so that `move`s only ever name stored elements and the server's `room.live` check lets them through. A cancelled drawing then becomes a stored delete at `cancel`, which everybody sees as a deletion. *Alternative:* pass on new elements as `move` too and let receivers drop them when nothing follows. Rejected: receivers would need to guess when a ghost is gone, and a reload would not show them.

### 4. Receivers show a `move` without a version

`BoardStore.applyMove(by, element)`:

- ignored if the element is unknown here, or in the receiver's own open step, or dirty/pending in the receiver's own sync (same rule as `applyRemote` with `mine`),
- otherwise the element is replaced, **keeping the current version**, reported as a `'remote'` change (so motion glides it and lines follow) and remembered in `moved: Map<personId, Map<elementId, BoardElement /* stored state */>>`.

`applyRemote` (a stored change) drops the element from `moved` of every person: from then on the stored state counts. Because the version is kept, a stored change of any later version is applied as today. `personLeft(id)` puts every element still in `moved` for that person back to its remembered stored state (as a `'remote'` change) and forgets them. `init` (reconnect or reload) clears `moved`.

### 5. One upsert per `put`

`BoardElements.put` becomes one statement over arrays:

```sql
WITH incoming AS (
  SELECT * FROM unnest(?::uuid[], ?::text[], ?::float8[], ?::text[], ?::boolean[])
    AS t(id, type, z, data, restore)
)
INSERT INTO board_elements (board_id, id, type, z, data, version, deleted, updated_by, updated_at)
SELECT ?, id, type, z, CAST(data AS jsonb), 1, false, ?, ? FROM incoming
ON CONFLICT (board_id, id) DO UPDATE
SET type = EXCLUDED.type, z = EXCLUDED.z, data = EXCLUDED.data, deleted = false,
    version = board_elements.version + 1, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
WHERE NOT board_elements.deleted
   OR (SELECT restore FROM incoming WHERE incoming.id = EXCLUDED.id)
RETURNING id, version
```

The result is mapped back onto the incoming elements by id, in their order. PostgreSQL refuses `ON CONFLICT DO UPDATE` touching one row twice, so `put` first keeps only the last element per id (a browser never sends one twice, but the server must not fail on it). *Alternative:* a JDBC batch. Rejected: `RETURNING` with batches is driver-specific, and the elements that stayed deleted must be told apart.

`copyReactions` collects the sources first and asks once: `SELECT id FROM board_elements WHERE board_id = ? AND id = ANY(?) AND type = 'note' AND NOT deleted`. `keepTodoEntries` already only reads to-do lists and stays.

### 6. Sending before storing: not done

Checked: the stored change carries the version the database gives it, and everybody must get stored changes in the same order; both need the lock around store and send. With `move`, the live part of a gesture already goes out without the database, and stored changes drop from ~20 per second per person to one per gesture (or per two seconds), so the remaining latency of a stored change is not felt.

## Risks / Trade-offs

- [A `move` arrives after the stored change of the same gesture (other path)] → Cannot happen for one sender: messages of one connection are handled in order, and `move` is sent before the `put` that ends the step. A `move` of person A after a stored change of person B is shown and then replaced by A's own stored change.
- [A receiver's elements stay at a moved position if the stored change is refused] → The refused sender reconnects and stores nothing; when it leaves or its next stored change arrives the state is corrected. On `refused` the sender also sends nothing further for the step; receivers keep the shown state until the dragging person's next stored change or `left`. Accepted: rare (validation errors), and the sender itself is reset.
- [Old browsers] → They do not know `move` and ignore it; they see a drag of a new browser only at its end. They still send `put` every 50 ms, which keeps working. Acceptable until they reload, which the update banner asks for.
- [Typing in a note is a step] → Others see typing live; it is stored every two seconds and at the end. A closed tab loses at most two seconds of typing, as written in the spec.
- [More traffic for viewers?] → Same as today: today the stored change goes to everybody every 50 ms; now the `move` does.

## Migration Plan

No database migration. Deploy backend and frontend together as usual; old tabs keep working as described above. Rollback: revert; the protocol stays backward compatible because `put` is unchanged.
