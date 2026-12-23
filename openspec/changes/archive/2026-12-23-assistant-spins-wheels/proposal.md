# Proposal

Issue: #414

## Why

The assistant can place a wheel of fortune (#388) but not spin it, so "spin the wheel" or "pick someone at random" from the chat ends with the assistant telling the person to press the button.

## What Changes

- A new workshop tool `spin_wheel {wheel, startOver}` spins a wheel for everybody, as its button does: it sends the board's `wheel` message for the person, so the server picks, every browser shows the same five-second spin, and the result names the pick. `startOver` brings back the entries a wheel that picks each once has taken out.
- A spin while the wheel still turns, or of a wheel with every entry taken out, fails with a message that says which, so the model can wait or start over.
- `create_elements` and `update_elements` take `once` for wheels (each entry is picked once).
- The panel shows "Spun the wheel of fortune" and "Started the wheel of fortune over" in eight languages. Like the other workshop actions, a spin reaches everybody and undo does not take it back, so the assistant spins only when asked.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: spinning wheels on request.
- `mcp-server`: the tool `spin_wheel`.

## Impact

- Backend: `BoardRooms.command` takes `wheel`; `WorkshopTools.spinWheel`; `ElementSpecs` (`once`); `BoardToolCatalog`; the assistant's instructions and step names.
- Frontend: two step texts in eight languages.
- No migration.
