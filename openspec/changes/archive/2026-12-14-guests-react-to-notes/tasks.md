## 1. Server

- [x] 1.1 Migration `V31__guest_reactions.sql`: nullable `account_id`, `guest_id`, `guest_name`, unique index instead of the primary key
- [x] 1.2 `ElementReactions` stores and reads reactions of guests
- [x] 1.3 `BoardRooms` lets guests send `react` and sends guest reactors with `guestId`
- [x] 1.4 Integration tests: a guest of a view link and of an edit link reacts, others see it, it stays after the guest is removed

## 2. Web app

- [x] 2.1 Read guest reactors as `guest:<id>`
- [x] 2.2 Offer "React" in the selection bar to guests
- [x] 2.3 Unit and e2e tests for a guest's own reaction
