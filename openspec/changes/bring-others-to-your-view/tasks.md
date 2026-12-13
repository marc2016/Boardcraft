## 1. Server

- [ ] 1.1 `bring` message in `BoardRooms`: owners and editors only (not guests, not viewers), named connections or all, limit 5 in 10 s, sends `brought` with `by`
- [ ] 1.2 Tests: passing on to one and to all, viewers and guests refused, the limit

## 2. Web app

- [ ] 2.1 Store: `bring(ids | 'all')`, `broughtBy(id)` (keep the view, follow, notice), `goBack(key)`, `dismissBring(key)`; sync `bring` out and `brought` in
- [ ] 2.2 People island: menu on the avatars for owners and editors with Follow, "Bring X to me", "Bring everyone to me"; own avatar with "Bring everyone to me"
- [ ] 2.3 `BringNotice` popup above the bottom islands with "Go back" and "OK", Escape, 12 s with pause on hover and focus
- [ ] 2.4 Texts in all eight languages; check in German on a phone
- [ ] 2.5 Unit tests (store, people island) and an e2e test with two pages
