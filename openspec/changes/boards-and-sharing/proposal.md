# Proposal

## Why

Once people have accounts, they need something to open: boards that belong to them, a place where those boards are collected, and a way to let others in. This change adds boards as objects with owners and members, and the overview that becomes the entry page of Boardcraft. It is the third step of the roadmap agreed in `project-foundation`; the board's content itself follows in `realtime-whiteboard`.

This proposal collects what was decided in exploration. It is not complete enough to implement: specs, design and tasks follow once the open points below are answered.

## What Changes

**Boards and access** (roadmap of `project-foundation`)

- **Create and list boards.**
- **Roles** owner, editor and viewer per board.
- **Add members directly**, and through **invite links** that carry a role and can be revoked.
- **Sign-in is required for all access.** A link is an invitation, not open access: whoever opens it signs in and becomes a member with the link's role. Revoking a link stops further joining; people who already joined are removed in the member list.

**Board overview as the entry page** (asked for by the owner)

- After signing in, the user lands on an overview of the boards in their account, shown as **tiles**. A tile shows a **preview of the board on top** and its name and further details below.
- Boards can be collected in **folders**, which hold tiles in turn. Folders are not in the roadmap of `project-foundation` and are additional scope.
- Each tile has a **three-dot menu**. One of its entries opens the board settings.
- The overview replaces the start page at the application root.

**Board settings dialog** (asked for by the owner)

- A modal dialog over the overview that shows, for one board: its **name** (editable), **who has access** and with which role, whether an **invite link** exists and a way to **revoke** it, **when the board was created**, **when it was last worked on** and **who was last on it**.

**Explored design**

The overview and its tiles were drawn in the exploration canvas of `visual-design-and-app-shell`: floating sidebar on the left, folders as flat tiles above the boards, boards as tall tiles with a preview, a path line above them, buttons for a new folder and a new board.

### Assumptions (proposed by the author, not confirmed by the owner)

- **Folders are a personal filing system**: everyone sorts their boards for themselves, shared boards included; roles stay per board.
- **Folders appear only as tiles** in the content area, not as a tree in the sidebar, and are one level deep.
- The sidebar gains the **views** "All boards", "Recent", "Shared with me" and "Trash", and the overview has a **search** field.
- The tile menu offers rename, move to a folder, duplicate, settings and delete.
- **Everyone who is a member may open the settings dialog**, graded by role: all see name, members and details; editors may rename; only the owner changes access, links and deletes the board.
- The **"Share" button on the board** opens the same dialog, so there is one place for access and links.
- **"Who was last on it"** is shown as two facts: last edited by, and last opened by. The second has to be recorded separately.
- Until `realtime-whiteboard` exists, tiles show a **placeholder** instead of a preview.

### Open points

- **Personal or shared folders.** Shared folders would mean a folder belongs to all its members and passes its roles on to its boards, which is considerably more work.
- **Folders in the sidebar**: tiles only, or also a tree for dragging boards into folders.
- **What members who are not the owner see** in the settings dialog.
- **Deleting**: whether a deleted board goes to a trash first and for how long.
- **Where the version display goes** when the overview takes over the application root (see `user-auth`).

## Capabilities

### New Capabilities

- `boards`: creating, listing, renaming, filing and deleting boards, and what the overview shows about each.
- `board-sharing`: roles, members, invite links and what each role may do.

### Modified Capabilities

- `app-shell`: the application root shows the board overview; the sidebar gains the board views.
- `platform-runtime`: the requirement that the application root shows the product name and version is replaced.

## Impact

- **Backend**: tables for boards, memberships, invite links and folders with migrations; endpoints under `/api/`; access checks on every board request.
- **Frontend**: the overview page with tiles and folders, the settings dialog, dialogs for creating and moving; the start page goes away.
- **Tests**: the end-to-end tests of the start page are replaced.
- **README and website**: screenshots and the roadmap table change; `npm run screenshots` retakes the pictures.
- **Depends on**: `user-auth`.
