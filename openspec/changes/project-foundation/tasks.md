# Tasks

## 1. Repository cleanup

- [ ] 1.1 Remove the Node.js workspace scaffold (`package.json`, `server/`, `client/`) and verify `git ls-files` lists none of them
- [ ] 1.2 Rewrite `.gitignore` and `.dockerignore` for Maven (`target/`), Node (`node_modules/`, `dist/`) and IDE files, and verify `git status` stays clean after a full local build

## 2. Backend skeleton

- [ ] 2.1 Generate the Spring Boot 4.1.x / Java 25 Maven project in `backend/` with Maven wrapper and the dependencies from design.md, and verify `./mvnw -q verify` succeeds
- [ ] 2.2 Add `BoardcraftProperties` (`BOARDCRAFT_BASE_URL`) and the datasource settings driven by environment variables, and verify with a test that a property set via environment is bound
- [ ] 2.3 Add Flyway with `V1__baseline.sql` and a Testcontainers PostgreSQL integration test, and verify the test shows migrations applied on a fresh database and not re-applied on restart
- [ ] 2.4 Verify with an integration test that startup fails with a clear log message when the database is unreachable
- [ ] 2.5 Configure Actuator to expose only `health` without details, and verify with tests: 200/`UP` with database, 503/`DOWN` when the database is stopped, no details in the body
- [ ] 2.6 Add `GET /api/info` (application name and version) as the first API endpoint, and verify with a test that it returns 200 and an unknown `/api/...` path returns 404

## 3. Frontend skeleton

- [ ] 3.1 Create the Vite + React + TypeScript app in `frontend/` with ESLint and Prettier, and verify `npm run lint` and `npm run build` succeed
- [ ] 3.2 Add Tailwind CSS and initialize shadcn/ui (with at least `button` and `card`), and verify the build includes the generated styles
- [ ] 3.3 Add React Router with a start page titled "Boardcraft" that shows the version from `/api/info`, plus a catch-all route, and verify with a Vitest + Testing Library test that the start page renders
- [ ] 3.4 Configure the Vite dev proxy for `/api`, `/actuator` and `/ws` to port 8080, and verify the start page shows the backend version when both run locally

## 4. Single-image packaging

- [ ] 4.1 Add the SPA fallback controller that forwards non-API, non-file GET requests to `index.html`, and verify with tests that `/b/some-id` returns the entry page and `/api/unknown` returns 404
- [ ] 4.2 Write the multi-stage `Dockerfile` (node and Maven stages on `$BUILDPLATFORM`, Temurin 25 JRE runtime, layered jar, non-root user, `HEALTHCHECK`), and verify `docker build` succeeds and `docker run` reports healthy with the process not running as root
- [ ] 4.3 Add `compose.yaml` with PostgreSQL (and an optional `app` service using the image), and verify `docker compose up` serves the start page on `http://localhost:8080`

## 5. CI/CD

- [ ] 5.1 Add `.github/workflows/ci.yml` with `backend` and `frontend` jobs (caching, tests, lint, typecheck, build), and verify both jobs pass on a pushed branch
- [ ] 5.2 Add the `image` job: Buildx + QEMU for `linux/amd64,linux/arm64`, `docker/metadata-action` tags and OCI labels, push only outside pull requests, and verify on a pull request that the image builds but is not pushed
- [ ] 5.3 Verify after merging to `main` that `ghcr.io/marc2016/boardcraft:edge` and `:sha-<short>` exist for both architectures and that their labels include source, revision and version

## 6. Documentation and integration check

- [ ] 6.1 Write `README.md` (what Boardcraft is, local development with Vite + backend, running with compose, configuration variables, image tags, making the GHCR package public), and verify each documented command runs as written
- [ ] 6.2 End-to-end check: start the published image with a fresh PostgreSQL, open the start page, reload a deep link, and confirm `/actuator/health` is `UP`

## Workflow follow-up

- Make `main` the default branch on GitHub before relying on `edge` images.
- Archive the change after review, then start `user-auth`.
