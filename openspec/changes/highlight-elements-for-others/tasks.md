## 1. Server

- [ ] 1.1 `highlight` message in `BoardRooms`: ids checked against the board (at most 50), limit per connection, passed on to the others with `by`
- [ ] 1.2 Tests for passing on, viewers and guests, unknown ids and the limit

## 2. Web app

- [ ] 2.1 Store (`highlights`, `highlight(ids)`, `highlightArrived`) and sync (`highlight` in and out), skipped while replaying the history
- [ ] 2.2 "Show to everyone" in the selection menu (also for viewers and guests) and Shift+P
- [ ] 2.3 The glow: ring and name tag in the sender's colour, pulse or steady fade with reduced motion
- [ ] 2.4 `HighlightNotice` popup above the bottom islands: text by kind and count, "Jump there", "Dismiss", Escape, 12 s with pause on hover and focus, replaced by a newer one, closes when the elements are gone
- [ ] 2.5 Gliding move of the view to the elements, fitting between the islands, ends following
- [ ] 2.6 Texts in all eight languages; check the popup in German on a phone
- [ ] 2.7 Unit tests (fitting, in-view check, text) and e2e tests with two pages, mocked server passes `highlight` on
