# Design

## Context

See proposal.md for the motivation. Today a multi-stage `Dockerfile` at the repository root builds the frontend, copies its `dist/` into the backend's static resources and produces one image. `WebAppConfiguration` in the backend serves those files, sets the cache headers and falls back to the entry page for client routes. CI builds that one image for `linux/amd64` and `linux/arm64` and publishes it from the default branch and from version tags.

Constraints that shape the approach:

- The roadmap items `user-auth` and `realtime-whiteboard` rely on cookies and WebSockets on the origin of the web app. The split must not introduce a second origin.
- The browser-visible behaviour specified for the web app (deep links, 404 for missing files and unknown API paths, cache rules) must stay the same; only the part that provides it changes.
- The image requirements (non-root, health check, two architectures, traceability) now apply to two images.

## Goals / Non-Goals

**Goals:**

- Two images that are built from their own folder with their own `Dockerfile`, with no build step reaching into the other part.
- The frontend container is the only entry point for browsers and keeps web app and API on one origin.
- One command still starts the whole product locally, and CI proves that the two images work together before publishing them.

**Non-Goals:**

- No CORS and no second public origin for the API.
- No TLS in the frontend container. As before, operators terminate TLS in front of Boardcraft.
- No detection of mismatched frontend and server versions at runtime.
- No change to the web app's source code, to the API or to the development workflow with the Vite dev server.
- The server does not evaluate forwarding headers yet. Nothing needs the original scheme or host today; `user-auth` decides how the server trusts them.

## Decisions

### nginx in the frontend image, forwarding to the server

The frontend image is built in two stages: Node builds the web app on the build machine's architecture, and the runtime stage copies `dist/` into `nginxinc/nginx-unprivileged` (Alpine variant, stable line, pinned to a minor version). That image runs as a non-root user, listens on port 8080 and exists for both target architectures, which covers three of the image requirements without extra work.

*Alternative*: Caddy. Its configuration is shorter and it resolves the upstream at request time by itself. nginx was chosen because it is what operators most often already know and what the foundation design named for this option. *Alternative*: host the web app on a static host and let the browser call the API on another origin. Rejected: it is exactly the variant the foundation design warned about (CORS, cookie and WebSocket authentication across origins).

### One configuration template defines the delivery rules

`frontend/nginx/default.conf.template` is rendered at container start by the image's own `envsubst` step. It contains, in this order of precedence:

| Path | Behaviour |
| --- | --- |
| `= /healthz` | `200` from nginx itself, not logged |
| `/api/` | forwarded to the server, path unchanged |
| `/ws` | forwarded to the server with the WebSocket upgrade headers; reserved for `realtime-whiteboard`, the server answers 404 until then |
| `/actuator` | `404`, so the server's health endpoint is neither exposed nor masked by the entry page |
| `/assets/` | the file or `404`; `Cache-Control: public, max-age=31536000, immutable` |
| everything else | the file if it exists; otherwise the entry page if the last path segment contains no dot, else `404`; `Cache-Control: no-cache` |

This is the same rule set `WebAppConfiguration` implements today, including the "looks like a file" test, so the existing requirements for client routes and caching stay satisfied without rewording. Forwarded requests carry `Host`, `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host`; an `X-Forwarded-Proto` set by a reverse proxy in front of the container is passed on instead of being overwritten. The connection to the server times out after 5 seconds instead of nginx's 60, so a server that is down is reported as a gateway error quickly. `server_tokens` is off and text assets are compressed.

### The server address is a required setting, resolved at request time

The frontend container reads `BOARDCRAFT_SERVER_URL`, for example `http://server:8080`. A small script in the image's `/docker-entrypoint.d/` stops the container with an error naming the variable when it is missing; without it nginx would fail with a message about an invalid URL that does not point to the cause. The script also removes a trailing slash and rejects an address with a path or without `http://` or `https://`, because nginx would replace the path of every forwarded request with it.

The address is put into a variable inside the configuration and a `resolver` is declared, taken from the container's own DNS settings through the image's `NGINX_ENTRYPOINT_LOCAL_RESOLVERS` mechanism. With a literal upstream nginx resolves the name once at start and refuses to start when it cannot; with a variable it resolves per request. That is what lets the frontend container start before the server, survive a server restart that changes its address, and answer `502` in the meantime.

*Alternative*: a default of `http://server:8080`. Rejected: a wrong default hides a missing setting behind gateway errors.

### The server stops serving files

`WebAppConfiguration`, `WebAppTests` and the static files under `backend/src/test/resources/static/` are deleted. `spring.web.resources.add-mappings` stays `false`, so the server answers 404 for `/` and for client routes. A small test replaces `WebAppTests` and asserts exactly that, plus that an unknown path under `/api/` is still a 404. The health endpoint, `/api/info` and the health check helper are unchanged.

### One `Dockerfile` per part, each with its own build context

| | Server | Frontend |
| --- | --- | --- |
| `Dockerfile` | `backend/Dockerfile` | `frontend/Dockerfile` |
| Build context | `backend/` | `frontend/` |
| Extra files | `backend/docker/HealthCheck.java` | `frontend/nginx/` |
| Ignore file | `backend/.dockerignore` | `frontend/.dockerignore` |
| Build arguments | `APP_VERSION`, `GIT_COMMIT` (as today) | none |
| Health check | Java helper against `/actuator/health` (as today) | `wget` against `/healthz` |

The server `Dockerfile` is today's file without the frontend stage and without the copy into the static resources. The root `Dockerfile`, `docker/` and the root `.dockerignore` are removed. A context per part means a change in one part does not invalidate the build cache of the other.

### Compose: the same command, two services

In the root `compose.yaml` the `app` service is replaced by `server` and `frontend`, both behind the `app` profile:

- `server` builds `backend/`, gets the database settings and publishes no port.
- `frontend` builds `frontend/`, gets `BOARDCRAFT_SERVER_URL=http://server:8080` and publishes `127.0.0.1:8080`.

`docker compose --profile app up --build` and the address <http://localhost:8080> therefore stay as documented. The backend's development mode keeps starting only `postgres`, because profile services are not started by Spring Boot's Compose support. Both services take their image name from a variable with a local default, so CI can run the same file against images it has already built.

For operators, `deploy/compose.yaml` starts PostgreSQL, the server and the frontend from the published images.

Both Compose files take every setting from a `.env` file next to them, and each has a committed `.env.example` that lists all of them; `.env` itself is not committed. In the root file the `.env` is optional and every setting has the development default it had before, so `./mvnw spring-boot:run`, CI and the smoke test work without one. In `deploy/` the database password has no default and Compose refuses to start without it; the other settings (database name and user, `BOARDCRAFT_VERSION`, `BOARDCRAFT_PORT`) default to the values in `.env.example`.

Both files keep the database in `./data` next to the Compose file instead of a named volume, at the owner's request: the data is visible on disk and moves with the folder. The smoke test replaces that mount with a throwaway volume, so it never writes into a development database.

`deploy/install.sh` sets this up on a server: it downloads `compose.yaml` and `.env.example`, creates `data`, asks for the version, the port and the database password (or generates one), writes them to `.env` and offers to start the containers. It reads its answers from the terminal, so it also works when piped into a shell, keeps an existing `.env` with its password, and suggests the version `edge` as long as the repository has no release tag. The password is written in single quotes so that Compose takes it literally.

### A smoke test proves the composition

`scripts/smoke-test.sh` starts the `app` profile, waits for both containers to be healthy and checks from the outside with `curl`, through the frontend's port only. It runs as a Compose project of its own (`boardcraft-smoke`) with the overlay `scripts/smoke-test.compose.yaml`, which publishes no database port and puts the frontend on port 18080, so the test runs next to a development setup and removing it afterwards does not touch the development database. It checks:

- `/` and a deep link return the entry page with `no-cache`.
- A real file under `/assets/` is immutable for a year; `/assets/missing.js` is a 404 and not the entry page.
- `/api/info` returns the server's JSON; an unknown path under `/api/` is a 404 and not the entry page.
- `/actuator/health` is a 404; `/healthz` is a 200.
- Neither container runs as root.
- After `docker compose stop server`: `/` and `/healthz` still answer 200, `/api/info` answers 502 or 504, and the frontend container stays healthy. After starting the server again, `/api/info` answers 200 without restarting the frontend.
- A frontend container started without `BOARDCRAFT_SERVER_URL` exits with a non-zero status and names the variable.

The script is what CI runs and what a developer runs locally; there is no second implementation of these checks. The Playwright tests keep running against `vite preview` and are not affected.

### CI: build both, test them together, then publish both

The image job, still gated on the backend and frontend jobs, does this:

1. Build both images for the runner's architecture and load them into the local Docker engine.
2. Run the smoke test against those images.
3. Build both images for `linux/amd64` and `linux/arm64` without pushing. Layers come from the cache of step 1 where possible.
4. Only when publishing: push both, from the cache of step 3.

Tags, labels and the version come from `docker/metadata-action` as today, once per image name, so both images get identical tags and the server reports the same version its image carries. Building everything before pushing anything is what makes "neither image is pushed when one cannot be built" true. A registry failure between the two pushes can still leave one image ahead of the other; re-running the job repairs it.

*Alternative*: a build matrix with one job per image. Rejected: the jobs publish independently, and the smoke test needs both images in one place.

### Documentation

The README changes in the sections Stack, Repository layout, Try it, Running the whole application locally, Running a published image (now based on `deploy/compose.yaml`, with a settings table per container) and Image tags. The website changes where it says "one container" or "one image": the meta descriptions, the lead and the first fact under "What you can run right now". The comment in `frontend/vite.config.ts` that describes production is corrected, and the dev proxy stops forwarding `/actuator`.

## Risks / Trade-offs

- [The database folder is owned by the database container's user, and whoever deletes the folder deletes the data] → the README names the folder and says to back it up.
- [Operators run three containers instead of two and can wire them wrongly] → `deploy/compose.yaml` works as delivered; a missing server address stops the frontend with a clear message.
- [Frontend and server of different versions are deployed together] → both are published with the same tags and the Compose file uses one version variable for both. Runtime detection is left open.
- [nginx's resolver ignores DNS search domains, so a short service name that works in Compose may not resolve in Kubernetes] → the README says to use a fully qualified name there.
- [The server is reachable without the frontend if its port is published] → the Compose files publish only the frontend's port, and the README says so. This matters more once the server evaluates forwarding headers.
- [nginx defaults limit request bodies to 1 MB and idle forwarded connections to 60 s] → fine today; changes that add uploads, exports or WebSockets must set these in the template.
- [CI takes longer because both images are built twice and the product is started] → the second build reuses the first one's layers; the frontend image is small.
- [The old image `ghcr.io/marc2016/boardcraft` stays in the registry and goes stale] → the README names the new images; deleting the old package is the owner's decision.

## Migration Plan

There is no data migration; the database and its schema are untouched.

1. Merge the change. From then on the default branch publishes `boardcraft-frontend` and `boardcraft-server` and no longer `boardcraft`.
2. Make the two new packages public in the registry, as described in the README for the old one.
3. Whoever runs the old image switches to `deploy/compose.yaml` or adds a frontend container in front of the server and points browsers to it.

Rollback: revert the merge commit. The single image is built and published again under its old name; nothing else has to be undone.

## Open Questions

- Should the start page warn when the web app and the server report different versions? It needs the web app to know its own version at build time and can be added later without touching this design.
- Should the old registry package be deleted or kept for reference?
