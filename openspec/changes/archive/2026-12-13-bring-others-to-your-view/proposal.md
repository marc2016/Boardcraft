# Bring others to your own view

Issue: #272

## Why

In a workshop the facilitator often says "come over here, everybody". Following a view (#30) has to be started by each person who looks, and a highlight (#242) only points to elements. Nothing lets one person bring one other person, or everybody, to what they see. Breakout rooms (#270) need the same when the rooms end.

## What Changes

- The avatars in the people island open a small menu for owners and editors: "Follow Anna" (or "Stop following Anna"), "Bring Anna to me" and "Bring everyone to me". One's own avatar offers "Bring everyone to me" too, so that it can be reached on a phone where few avatars fit. Viewers and guests keep pressing an avatar to follow, as today.
- Whoever is brought follows the bringer's view at once, with the follow frame of #30, and gets a popup above the bottom islands, like that of a highlight: "Marc brought you to their view", with "Go back" and "OK". "Go back" ends following and glides back to where the person was. The popup closes by itself after 12 seconds; the person keeps following until they move the view or press "Stop".
- The bringer is told how many people were brought.
- The server passes `bring` on live to the people meant, only from owners and editors who are not guests, at most 5 in 10 seconds per connection. Nothing is stored.

## Capabilities

### New Capabilities

- `view-bringing`: bringing one person or everybody to one's own view, the popup and going back.

### Modified Capabilities

## Impact

Server: live message `bring` in `BoardRooms` with a role check and a limit, no migration. Web app: store and sync, a menu on the avatars in `PeopleIsland`, a popup `BringNotice` next to `HighlightNotice`. Texts in all eight languages. Related: #30 (follow a view), #242 (highlights), #270 (breakout rooms, "bring everyone back").
