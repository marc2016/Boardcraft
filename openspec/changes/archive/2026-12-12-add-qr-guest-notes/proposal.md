# Proposal: Send sticky notes from a phone by scanning a QR code

Issue: #114

## Why

In workshops and retros, many people in the room have no Boardcraft account, and a phone is a poor screen for a whole board. Collecting their ideas today means someone types them in. A QR code on the board that opens a stack of sticky notes on the phone lets everybody in the room add notes in seconds, without signing up and without seeing the board.

## What Changes

- A new board element, the **note inbox**: a frame with a label, a QR code and a landing zone. Owners and editors place it from the toolbar and open it for guests for a chosen time.
- Opening an inbox creates a secret link for that element. The QR code shows the link; a "Copy link" button gives the same link. Closing the inbox, or letting its time run out, ends the link at once; opening it again creates a new link, so an old photo of the code no longer works.
- A new **phone page** at the link, without sign-in: it shows the board's name, the inbox label and a stack of sticky notes. A guest picks a colour, writes a note and sends it; the note flies off the stack. An optional name is asked once and remembered on the device. Guests never see the board or other people's notes.
- Notes from guests land in the inbox's landing zone, in a grid, live for everybody on the board, and show the guest's name if one was given. The zone grows downward when it is full.
- A new public server endpoint, outside the signed-in API, that only reads the inbox's label and state and only adds notes to that inbox. It limits note length, notes per guest per minute and notes per opening of the inbox.
- Copies of an inbox (duplicate, template, copy to another board) come out closed, with no link.
- No moderation queue, no drawing or photos from the phone, and no full guest access to the board (that is #13).

## Capabilities

### New Capabilities

- `guest-notes`: the note inbox element, opening and closing it, the phone page for guests, how guest notes land on the board, and the limits that protect it.

### Modified Capabilities

- `board-sharing`: "Access requires membership" gains one narrow exception: the link of an open note inbox lets anybody read the board's name and the inbox label and add notes to that inbox, nothing more.

## Impact

- Backend: new table for inbox links (migration), new public controller under `/api/guest/**`, a way for `BoardRooms` to add elements on behalf of nobody (no account), an in-memory rate limiter, element check for the new type and for the guest name on notes.
- Frontend: new element type, tool and view with QR code and landing zone, a selection-bar control to open, close and renew the inbox, and a new public route for the phone page.
- New frontend dependency: a small QR code generator (MIT, no further dependencies).
- Security: first endpoint that changes a board without sign-in; CSRF and rate limits apply. Related issues: #13 (guests on the whole board), #41 (stacks of notes), #38 (touch support the phone page builds on), #19 (several server instances: the rate limiter is per instance).
