## Context

The board connection already passes on messages that are never stored: `cursor`, `view`, `follow` and `live` (live reactions, #203). A highlight is one more of these. The store knows the view (`setView`), the bounds of elements (`boundsOf`) and how to fit a box into the window (`showEverything`).

## Decisions

- **Message.** The browser sends `{type: "highlight", ids}`. The server keeps only ids of elements on the board (at most 50), drops the message when none is left or the limit is reached, and sends `{type: "highlight", by, ids}` to the others. The sender shows its own glow at once, without an echo.
- **Limit.** At most 5 per 10 seconds per connection, sliding window, as for live reactions. More are dropped without an error.
- **Who.** Every member, viewers and guests too, as with live reactions: pointing at something changes nothing. Viewers get the menu on an element with this one item, and a button in the small selection bar they already have for reactions and comments; that bar now shows for any selection of a viewer.
- **How to start it.** The item "Show to everyone" in the menu of the selection and Shift+P with something selected (plain `P` is the pen). One highlight covers all selected elements; a group counts as its members.
- **The glow.** A soft ring in the sender's colour around the bounds of the elements, pulsing three times over about 3 seconds, with a small name tag at its top left corner. It is drawn above the elements and takes no pointer events. With reduced motion the ring is shown steady for 3 seconds and fades.
- **When the popup appears.** Only when the highlighted elements are not all inside the receiver's view. When they are, the glow alone is enough and nothing covers the board.
- **Where the popup sits.** Centred, floating 24 px above the bottom islands (history and zoom), or above the bottom edge on a phone, where they move to the side. Never at the top edge, where the toolbar, people and update notice already are. Width at most 360 px, the board's paper colour, a shadow like the islands. The sender's avatar and the text in the first row, the buttons right-aligned in the second, so that long German words still fit on a phone. It slides up and fades in; with reduced motion it only fades.
- **What it says.** "Marc wants to show you something", and below it the kind of element (the toolbar's name: sticky note, shape, image, …) for one element, else the count, such as "3 elements". The sender's initial sits in a circle of their colour. A sentence without the kind keeps the grammar simple in all eight languages.
- **Buttons.** "Jump there" (primary) and "Dismiss". Escape dismisses while the focus is in the popup; the popup does not take the focus when it appears, so typing on the board goes on. It closes by itself after 12 seconds; while the pointer is over it or it holds the focus, the time stands still.
- **Jumping.** The view glides in about 400 ms to put the bounds of the elements in the middle of the free room between the islands, at the current zoom when they fit, otherwise zoomed out just enough (never below the least zoom, never in). Then the glow starts again for 3 seconds. Jumping ends following a person, as moving the view by hand does. With reduced motion the view jumps without gliding.
- **Several at once.** One popup at a time: a newer highlight replaces it. Glows from several people may be shown together.
- **Gone elements.** When all highlighted elements are deleted while the popup is open, it closes. Elements that are deleted before jumping are left out of the move.
- **Time machine.** While a person replays the history, highlights do not show a popup to them; the glow is skipped too, as the replayed board may not hold the elements.
- **Screen readers.** The popup is a `role="status"` region, announced politely once; the glow is not announced.

## Risks

- A busy meeting could bring many highlights; the limit per person and one popup at a time keep the screen usable.
- Gliding the view over long distances can feel abrupt; 400 ms with ease-out is short enough not to get in the way.
