# Proposal

Issue: #415

## Why

People can highlight ("ping") elements so that the others jump there (#242), but the assistant cannot. "Show everyone the open points" ends with links in the panel that only the person who asked sees.

## What Changes

- A new tool `highlight_elements {ids}` (up to 50) in the assistant panel sends a highlight from the tab of the person who asked, as the app's highlight does: the elements glow for everybody, the others get the notice with the person's name and colour and can jump there. The person's own tab glows too, without the notice.
- Like a highlight by hand, it is open to viewers, changes nothing on the board, is not stored and keeps the limit of five highlights a minute per tab.
- It works only from the board, where the person has a tab: over MCP there is nobody whose highlight it would be, so the tool is not offered there, as `bring_people`.
- The panel shows "Highlighted 3 elements for everybody" in eight languages, also for viewers, although the tool only reads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: highlighting elements on request.

## Impact

- Backend: `BoardRooms.highlightFor`, `WorkshopTools.highlightElements`, `BoardToolCatalog` (board only), `AssistantRuns` (a step line for this reading tool), the instructions.
- Frontend: `BoardStore.highlightArrived` takes a highlight with the tab's own id as its own glow; one step text in eight languages.
- No migration.
