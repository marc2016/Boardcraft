# Proposal

## Why

Boardcraft is a collaborative real-time whiteboard. The repository currently holds only an early Node.js/Vite scaffold that no longer matches the chosen stack (React + shadcn/ui, Java/Spring Boot, PostgreSQL, Docker on GHCR, GitHub Actions). Every later feature (authentication, boards, real-time collaboration) needs a runnable, tested, deployable skeleton on that stack first, so this change lays that foundation before any product feature is built.

## What Changes

- **BREAKING**: Remove the existing Node.js workspace scaffold (`package.json` workspaces, `server/`, `client/`).
- Add `backend/`: a Spring Boot application (Java) with PostgreSQL access, Flyway migrations, configuration via environment variables and a health endpoint.
- Add `frontend/`: a React + TypeScript single-page app built with Vite and styled with Tailwind CSS + shadcn/ui, showing a minimal Boardcraft start page.
- The backend serves the built frontend, so the product ships as **one container image**, with client-side routes resolved to the SPA.
- Add a `Dockerfile` (multi-stage) and a `compose.yaml` for local development with PostgreSQL.
- The application reports the version it was built from (API and start page), derived from the Git tag or commit.
- Add a GitHub Actions workflow: build, tests and static checks on every push and pull request; after those pass, the image is published to `ghcr.io/marc2016/boardcraft` from the default branch and from version tags only.
- Add a README describing how to run, develop and deploy Boardcraft.

### Roadmap context (not part of this change)

This is the first of four planned changes. The decisions below were agreed in exploration and are recorded here so they are not lost; each will be specified in its own change.

1. **project-foundation** (this change): stack, build, container, CI/CD.
2. **user-auth**: registration with email + password; passkeys (offered after registration); optional OIDC login (one provider, enabled by configuration, accounts provisioned on first login); password reset by email when SMTP is configured, otherwise via an admin-generated reset link; the first registered user becomes admin; session cookies; brute-force protection. Open: linking an OIDC login to an existing account with the same email.
3. **boards-and-sharing**: create and list boards; roles owner / editor / viewer; add members directly and via revocable invite links carrying a role; login required for all access.
4. **realtime-whiteboard**: infinite canvas with pan and zoom; sticky notes, shapes (rectangle, ellipse, diamond), text, freehand pen, lines and arrows that **bind to elements** and follow them; select, multi-select, move, resize, delete, duplicate, z-order; per-user undo/redo; PNG export. Collaboration syncs per element with versions and last-writer-wins plus tombstones for deletes; live cursors with names and colors, remote selections and a presence list travel over the same WebSocket but are never persisted.

## Capabilities

### New Capabilities
- `platform-runtime`: how the Boardcraft application starts, is configured, connects to and migrates its database, reports health and version, and serves the web app.
- `delivery-pipeline`: how changes are verified in CI and how container images are built and published to the GitHub Container Registry.

### Modified Capabilities
<!-- None: no specs exist yet. -->

## Impact

- **Code**: replaces the Node.js scaffold with `backend/` (Spring Boot) and `frontend/` (React); adds `Dockerfile`, `compose.yaml`, `.github/workflows/`, README.
- **Dependencies**: JDK 25, Spring Boot 4.1.x, PostgreSQL, Flyway; Node.js (build-time only) with React, Vite, Tailwind CSS, shadcn/ui.
- **Systems**: GitHub Actions and GitHub Container Registry (`ghcr.io/marc2016/boardcraft`); operators need a PostgreSQL database.
