## 1. Database and backend

- [ ] 1.1 Migration V28 drops the unique index `board_members_owner_key`
- [ ] 1.2 `BoardAccess` names one owner per board: the caller if owner, otherwise the earliest owner
- [ ] 1.3 `BoardMembers`: make owner adds an owner; change role and remove work on owners while another owner remains (`last_owner`); remove syncs the folders of every owner
- [ ] 1.4 `Boards.fileForOwner` uses the owner of the folder
- [ ] 1.5 `AccountRemoval` keeps co-owned boards with the other owners
- [ ] 1.6 Backend tests for several owners, the last owner, leaving, trash and account deletion

## 2. Web app

- [ ] 2.1 Settings dialog: role control with "Owner" for other owners, "Make owner" asks the new question, owners can leave when another owner remains
- [ ] 2.2 Texts in all eight languages
- [ ] 2.3 Component and e2e tests
