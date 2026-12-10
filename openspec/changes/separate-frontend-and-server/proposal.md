# Proposal

## Why

Boardcraft ships as one container image in which the server also serves the web app. The owner wants the two parts separated: a frontend container and a server container that are built, published and run on their own. The foundation change considered this and decided against it "for now" because separate origins need CORS and complicate cookie and WebSocket authentication. This change makes the split while keeping what that decision protected: browsers still see a single origin.

Doing it now is cheap. No release has been published, sign-in and the whiteboard do not exist yet, and the only thing the server serves besides the API is a start page.

## What Changes

- **BREAKING** Replace the single image `ghcr.io/marc2016/boardcraft` with two images:
  - `ghcr.io/marc2016/boardcraft-frontend`: a web server that holds the built web app.
  - `ghcr.io/marc2016/boardcraft-server`: the Spring Boot application with the API, the health endpoint and the database migrations.
- The **frontend container is the entry point for browsers**. It serves the web app and forwards `/api/` (and later `/ws`) to the server container, so the web app and the API stay on one origin. No CORS configuration is introduced.
- The frontend container takes over what the server did for the web app: deep links fall back to the entry page, unknown API paths and missing files stay a 404, the entry page is revalidated and content-hashed assets are cached for a year.
- The **server no longer serves the web app**. A request for `/` or a client route on the server answers 404. The static file handling and its tests are removed from the backend.
- The frontend container is configured with the address of the server through an environment variable. It starts and serves the web app even while the server is not reachable; the start page then shows "Server not reachable", as it does today.
- The frontend container reports its own health on a path of its own. The server's health endpoint `/actuator/health` is no longer reachable through the browser's origin; operators ask the server container directly.
- Each part gets its own `Dockerfile` in its own folder (`frontend/`, `backend/`). The root `Dockerfile` and the `docker/` folder go away.
- `docker compose --profile app up --build` keeps working and keeps serving <http://localhost:8080>; behind it now run two application containers instead of one.
- Add a ready-to-use Compose file for operators that starts PostgreSQL, the server and the frontend from the published images.
- CI builds both images on every run, starts them together with a database and checks the composed product from the outside (start page, deep link, proxied API, cache headers, health) before anything is published. Both images are published together, with the same tags, under the rules that exist today (default branch and version tags only, after all checks).
- Update the README and the product website, which both describe Boardcraft as one container.

### Assumptions (proposed defaults, not yet confirmed by the owner)

- "Separate" means **two container images behind one origin**, not a web app hosted on a different domain than the API.
- The web server in the frontend image is **nginx** (the unprivileged variant), the conventional choice for serving a built single-page app and proxying an API.
- The image names are `boardcraft-frontend` and `boardcraft-server`. The old name `boardcraft` is not published any more.
- Both images always carry the same version and are meant to be deployed with the same tag. Detecting a mismatch at runtime is not part of this change.
- Development stays as it is: the Vite dev server proxies to a locally started backend.

### Open points

- **The unfinished foundation change.** `project-foundation` still has three open tasks that verify and release the single image (5.4, 5.5 with the tag `v0.1.0`, and 6.2). The owner decides whether `v0.1.0` is still released as a single image or whether those tasks are closed as superseded and the first release is made after the split. The recommendation is the latter: nobody runs the image yet.
- **Order of archiving.** The capabilities this change modifies (`platform-runtime`, `delivery-pipeline`) are defined by `project-foundation` and are not in `openspec/specs/` yet. `project-foundation` has to be archived before this change can be archived. Implementation does not have to wait for that.
- **Old images in the registry.** `edge` and `sha-…` tags of `ghcr.io/marc2016/boardcraft` exist from earlier pushes to the default branch. Whether to delete that package is the owner's call; this change does not touch it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-runtime`: the requirement that one process serves web app and API is replaced by two separately running parts behind one origin; configuration and health reporting gain the frontend part.
- `delivery-pipeline`: two images are built, verified together and published together instead of one; the image requirements (architectures, non-root, health check, traceability) apply to each of them.

## Impact

- **Backend** (`backend/`): `WebAppConfiguration`, `WebAppTests` and the static test resources are removed; a test asserts that the server does not serve the web app. The `Dockerfile` for the server moves here together with the health check helper.
- **Frontend** (`frontend/`): a `Dockerfile` and the web server configuration are added. The app's source code does not change. The Vite dev proxy stops forwarding `/actuator`, to match production.
- **Repository root**: `Dockerfile`, `docker/` and `.dockerignore` are replaced by per-part files; `compose.yaml` gets two services behind the `app` profile; a Compose file for operators and a smoke-test script are added.
- **CI** (`.github/workflows/ci.yml`): the image job builds two images, runs the smoke test and publishes both.
- **Operators**: three containers instead of two (frontend, server, database) and one new setting, the server address of the frontend container. Whoever pulls `ghcr.io/marc2016/boardcraft` has to switch to the two new images.
- **Documentation**: `README.md` (stack, layout, running a published image, image tags) and `website/` (claims and descriptions that say "one container").
- **Other changes**: the roadmap items `user-auth` and `realtime-whiteboard` build on a single origin for cookies and WebSockets; that stays true. `visual-design-and-app-shell` is not affected.
