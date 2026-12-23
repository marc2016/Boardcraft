# Design

## From the person's tab

`highlightFor` finds the person's connection by the id the panel sends with the request, as `bringTo` does, and sends the `highlight` message with that connection as `by`. Browsers already know that connection as a person on the board, so the notice names the person who asked, in their colour. The message goes to every tab of the room, the asking one included, which a highlight from a browser does not (that tab glows locally); the store treats its own id as its own glow without a notice.

## A step for a reading tool

Tools marked read-only make no step line, so that reading stays quiet. A highlight is read-only (viewers may send one and nothing is stored), but everybody sees it, so `AssistantRuns` makes an exception for it, with the number of elements as the count.
