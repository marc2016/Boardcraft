# Design

- `startersFor({ elements, selected, write })` in `assistant.ts` picks the cards from fixed
  lists; each card says whether it shows the overview, sends its request or fills the field,
  and whether it writes (left out for viewers).
- The overview is a view of the panel (`Abilities`), not a turn, so it is not kept on the
  server and does not go into the history of the next request.
- The cards replace the conversation's list while they show; the chips of #347/#348 keep
  their row above the field.
- The cards lie in a container query, so a wider panel (#357) shows them in two columns.
