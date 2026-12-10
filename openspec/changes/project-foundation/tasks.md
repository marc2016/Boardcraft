# Tasks

## 1. Repository cleanup

- [x] 1.1 Remove the Node.js workspace scaffold (`package.json`, `server/`, `client/`) and verify `git ls-files` lists none of them
- [ ] 1.2 Rewrite `.gitignore` and `.dockerignore` for Maven (`target/`), Node (`node_modules/`, `dist/`) and IDE files, and verify `git status` stays clean after a full local build

## 2. Backend skeleton

- [x] 2.1 Create the Spring Boot 4.1.x / Java 25 Maven project in `backend/` with Maven wrapper, the `${revision}` version property (default `0.0.0-dev`) and the dependencies from design.md, and verify `./mvnw -q verify` succeeds
- [x] 2.2 Add `compose.yaml` with the PostgreSQL service and the development-only Spring Boot Docker Compose support, and verify `./mvnw spring-boot:run` starts against that database without any environment variables set
- [x] 2.3 Add Flyway with `V1__baseline.sql` and a Testcontainers PostgreSQL integration test, and verify the test shows migrations applied on a fresh database and not re-applied on restart
- [x] 2.4 Verify with tests that the datasource and the HTTP port are taken from environment-style properties, and that startup fails with an error naming the database connection when the database is unreachable
- [x] 2.5 Configure Actuator to expose only `health` without details, and verify with tests: 200/`UP` with database, 503/`DOWN` when the database is stopped, no details in the body
- [x] 2.6 Add `GET /api/info` returning name, version and commit from the build information, and verify with tests that it returns 200 with the development version by default and that an unknown `/api/...` path returns 404

## 3. Frontend skeleton

- [x] 3.1 Create the Vite + React + TypeScript app in `frontend/` with Oxlint, Prettier and the scripts `dev`, `build`, `lint`, `typecheck`, `test` and `format:check`, and verify `npm run lint`, `npm run typecheck` and `npm run build` succeed
- [x] 3.2 Add Tailwind CSS and initialize shadcn/ui (with at least `button` and `card`), and verify the build includes the generated styles
- [x] 3.3 Add React Router with a start page titled "Boardcraft" that shows the version from `/api/info` and a "server not reachable" state, plus a catch-all route, and verify both states with Vitest + Testing Library tests
- [x] 3.4 Configure the Vite dev proxy for `/api`, `/actuator` and `/ws` to port 8080, and verify the start page shows the backend version when both run locally

## 4. Single-image packaging

- [ ] 4.1 Add the SPA fallback controller that forwards non-API, non-file GET requests to `index.html`, and verify with tests that `/b/some-id` returns the entry page while `/api/unknown` and `/assets/missing.js` return 404
- [ ] 4.2 Set cache headers (`no-cache` for the entry page, one year `immutable` for `/assets/`), and verify both with tests
- [ ] 4.3 Write the multi-stage `Dockerfile` (Node and JDK stages on `$BUILDPLATFORM`, build arguments `APP_VERSION` and `GIT_COMMIT`, Temurin 25 JRE runtime, layered jar, non-root user, `HEALTHCHECK`), and verify `docker build --build-arg APP_VERSION=1.2.3` succeeds, the container reports healthy, the process does not run as root and `/api/info` reports version `1.2.3`
- [ ] 4.4 Add the `app` service behind the compose profile `app`, and verify `docker compose --profile app up` serves the start page on `http://localhost:8080` while `./mvnw spring-boot:run` still starts only PostgreSQL

## 5. CI/CD

- [ ] 5.1 Ensure `main` exists and is the default branch on GitHub (a repository setting; ask the owner if it cannot be changed from here), and verify with `gh repo view --json defaultBranchRef`
- [ ] 5.2 Add `.github/workflows/ci.yml` with `backend` and `frontend` jobs (caching, tests, lint, typecheck, build), least-privilege permissions and the concurrency group, and verify both jobs pass on a pushed branch
- [ ] 5.3 Add the `image` job: Buildx + QEMU for `linux/amd64,linux/arm64`, `docker/metadata-action` tags and OCI labels, version build arguments, push only on the default branch and `v*` tags, and verify on a pull request and on a non-default branch that the image builds but is not pushed
- [ ] 5.4 Verify after merging to `main` that `ghcr.io/marc2016/boardcraft:edge` and `:sha-<short>` exist for both architectures and that their labels include source, revision and version
- [ ] 5.5 With the owner's go-ahead, push the tag `v0.1.0` and verify that `0.1.0`, `0.1` and `latest` are published and that the running container reports version `0.1.0`

## 6. Documentation and integration check

- [ ] 6.1 Write `README.md` (what Boardcraft is, local development with Vite + backend, running with compose, configuration variables, image tags and versioning, making the GHCR package public), and verify each documented command runs as written
- [ ] 6.2 End-to-end check: start the published image with a fresh PostgreSQL, open the start page, reload a deep link, and confirm `/actuator/health` is `UP`

## Workflow follow-up

- Archive the change after review, then start `user-auth`.
