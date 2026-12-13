## Context

Following a view (#30) already exists: `store.follow(id)` makes the own view show the middle of the other's view and move with it; `follow` tells the followed person, who then sends their view. Highlights (#242) brought a popup above the bottom islands (`HighlightNotice`), a gliding move (`store.glideTo`) and a limit per connection on the server (`withinLimit`).

## Goals / Non-Goals

**Goals:** one person brings one other person or everybody to their view in one step; whoever is brought can go back at once; it works on a phone.

**Non-Goals:** forcing people to stay (they can always move away), bringing people into a breakout room (#270 owns that), storing anything.

## Decisions

1. **Being brought means following.** The receiver calls `store.follow(by)`, so the bringer's later moves are followed too, like a presenter. The existing follow frame shows it and "Stop" ends it. A one-time jump was the alternative; it leaves people behind as soon as the bringer moves on.
2. **Go back.** Before following, the receiver keeps their view. "Go back" ends following and glides there (at once with reduced motion). "OK" only closes the popup. The popup has the same place, timing and Escape as `HighlightNotice`; a newer one replaces it.
3. **Who may bring.** Owners and editors who are signed in. Viewers and guests are refused: being moved by a passer-by is more intrusive than a highlight. The web app shows the items only to those allowed; the server checks again and drops the rest.
4. **Message.** The client sends `{type: 'bring', ids: [...]}` with connection ids, or `{type: 'bring', all: true}`. A person is all connections of their account, so "Bring Anna" names every connection of Anna's account. The server sends `{type: 'brought', by}` to each named connection on the board other than the sender's own, at most 5 brings per connection in 10 seconds (shared `withinLimit`). Unknown ids are skipped.
5. **The menu.** For people allowed to bring, each avatar becomes a menu trigger (Radix dropdown) with Follow/Stop following, "Bring X to me" and "Bring everyone to me"; one's own avatar only has "Bring everyone to me" and only while somebody else is on the board. For the others the avatar stays a plain toggle.
6. **Telling the bringer.** An announcement and a short status: "Brought Anna to your view" or "Brought 3 people to your view". The `followed` messages then mark who follows.

## Risks / Trade-offs

- A bringer could keep pulling people around: the limit and "Stop"/moving the view keep control with the receiver.
- One more click to follow for owners and editors (menu instead of a toggle); the menu keeps Follow first.
