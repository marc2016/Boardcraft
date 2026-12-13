## Context

The board connection already carries messages that are passed on and never stored: `cursor`, `view`, `follow`. Live reactions are one more of these.

## Decisions

- **Message.** The browser sends `{type: "live", emoji}`. The server checks the emoji against its fixed set of six, applies the limit and sends `{type: "live", by, emoji}` to the others on the board. The sender shows its own at once, without waiting for an echo.
- **Fixed set of six** (👍 ❤️ 👏 😂 😮 🎉), drawn from the Twemoji files the app ships. No "more emoji": the issue leaves it for later, and a small set keeps the row one tap away on a phone.
- **Limit.** At most 10 per 10 seconds per connection, sliding window; more are dropped without an error, so a held finger cannot flood the board.
- **Viewers may send**, as they may react to notes (#42).
- **Where.** The button sits in the people island at the top right, before "Share"; the emoji rise along the right edge of the screen, above the board but under dialogs, and never take pointer events. At most 12 are shown at once; the oldest goes first.
- **Name.** Under each emoji a small label with the sender's name in their colour; one's own as "You".
- **Reduced motion.** Fade only, no rising.
- **Screen readers.** Not announced: a stream of emoji would drown what else is said. The button and the row are labelled.

## Risks

- Busy boards could show many emoji at once; the cap of 12 and the limit per person keep the screen usable.
