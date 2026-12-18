# Design

## An anonymous area is a room with a flag

A room of a breakout (#270) is already a named frame below everything that takes what lies in it along. An anonymous area needs exactly that, so it is a `room` element with `anonymous: true` rather than a new element type. Everything that knows rooms (drawing, grabbing by name or edge, moving the contents, renaming, the server check, files, MCP) works for it at once. The breakout leaves anonymous rooms out: they are not offered as breakout rooms.

The server's smallest room (400 by 300) holds for areas too; a drawn frame smaller than that grows to it.

## Hiding happens on both sides

- **Sender.** `BoardSync.pointerAt` looks up whether the point lies in an anonymous area. On entering, it sends `{type: 'cursor', hidden: true}`, the message dot pools brought, and sends nothing while inside. On leaving, the next position goes out as usual. This is separate from the hiding of an anonymous pull, which keeps its own timer.
- **Receiver.** `RemoteCursors` does not draw a pointer whose position lies inside an anonymous area. Older apps, which still send their pointer, are hidden too, and a pointer that is let go on the edge does not linger.

Nobody sees their own pointer hidden: the incognito mark at the top of the area says that the area is anonymous.

## Selections

`BoardSync.selected` already leaves anonymous dots out of the selection it shares. It now also leaves out elements whose middle lies in an anonymous area (the same rule as what a room carries). After a change is committed, the shared selection is sent again when its filtered ids changed, so that a note dragged into an area stops showing who holds it.

## Not in this change

- The board's history still names who changed what inside an area. Leaving names out, as for anonymous dots, can follow as its own issue.
- Following someone and the people list still show where a person looks.
