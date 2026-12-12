## Why

Issue: #58

Avatars show only initials. People want to set a picture of themselves, choosing the
section after uploading, so that others recognise them in the sidebar and on boards.

## What Changes

- Settings → Profile gets the current avatar with "Choose picture" / "Change picture"
  and "Remove picture".
- After choosing a file, a dialog shows it in a square frame with the circle others
  will see: drag or arrow keys to move, slider, wheel or +/− to zoom (1–4×). Saving
  crops it in the browser to a 512 × 512 JPEG (≤ 512 KB).
- Server: `PUT /api/account/picture` (raw image, PNG/JPEG/GIF/WebP, ≤ 512 KB, ≤ 1024 px),
  `DELETE /api/account/picture`, `GET /api/accounts/{id}/picture` for everyone signed in.
  New migration V16 (`account_pictures`, `accounts.picture_updated_at`).
- The picture's address (with a version) comes with the own account, with board
  members and with people present on a board; avatars there show it over the initials.

## Capabilities

### New Capabilities

### Modified Capabilities

- `user-accounts`: profile pictures.

## Impact

- Backend: migration V16, `AccountPictures`, `PictureController`, `Account.picture()`,
  `AccountView`, `BoardMembers.Member`, presence in `BoardRooms`.
- Frontend: `ProfileSection`, `PictureDialog`, `cropping.ts`, `AvatarPicture` in the
  account menu, the members list and the people island.
